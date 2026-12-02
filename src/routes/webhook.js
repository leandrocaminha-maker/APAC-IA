/**
 * src/routes/webhook.js
 * Recebe webhooks da Evolution API (mensagens recebidas, status, etc.).
 */
import { Router } from 'express';
import { logger } from '../lib/logger.js';
import { config } from '../config.js';
import { supabase } from '../lib/supabase.js';
import { getOrCreateContact, getOrCreateConversation, saveMessage, handoffToHuman } from '../services/contacts.js';
import { aiAgent } from '../services/ai-agent.js';
import { sendText, normalizePhone } from '../services/evolution.js';
import { funil } from '../services/funil.js';
import { evoSync } from '../services/evo-sync.js';
import { campanhas } from '../services/campanhas.js';
import * as ativacaoAcompanhamento from '../services/acompanhamento/ativacao.js';
import * as leiaAcompanhamento from '../services/acompanhamento/leia.js';
import { SENT_BY_LEIA } from '../services/acompanhamento/conversa.js';
import { equipeAcompanhamento } from '../services/acompanhamento/equipe.js';
import * as ponteAcompanhamento from '../services/acompanhamento/ponte.js';
import { SENT_BY_PONTE, idDaCitacao, textoDeEspera } from '../services/acompanhamento/ponte-regras.js';
import { transcreverAudio } from '../services/transcricao.js';
import { ehSegmentacaoDaCarteira, registrarNaCarteira } from '../services/acompanhamento/carteira-treinos.js';
import { numeroAlternativo } from '../services/numero-alternativo.js';
import { pesquisa } from '../services/pesquisa.js';
import { dormir } from '../lib/ritmo.js';
import { gerencia } from '../services/gerencia.js';
import { retornoAula } from '../services/retorno-aula.js';
import { quemResponde, emailDoConsultor } from '../services/consultor-regras.js';
import {
  instanteDaMensagem, atrasoEmMinutos, ehAtrasada, motivoParaSegurar, haQuantoTempo,
} from '../services/resposta-regras.js';
import { lerMensagem, textoDescrito, TIPOS_QUE_ABREM_TURNO } from '../services/mensagem-regras.js';
import { descreverImagem } from '../services/descricao-imagem.js';
import { criarFilaEspacada } from '../lib/fila-espacada.js';
import { conexaoWhatsapp } from '../services/whatsapp-monitor.js';
import { recomeco } from '../services/recomeco.js';

const router = Router();

/**
 * Move o funil sem nunca derrubar o atendimento.
 *
 * O funil é observação, não caminho crítico: se o Supabase engasgar na
 * hora de gravar a etapa, a mensagem do cliente ainda tem que ser
 * respondida. Por isso toda chamada de funil no fluxo do WhatsApp passa
 * por aqui em vez de ir direta.
 */
async function moverFunil(fn) {
  try {
    await fn();
  } catch (err) {
    logger.error('[webhook] Funil falhou (atendimento seguiu normalmente):', err.message);
  }
}

/**
 * POST /webhook/evolution
 * Endpoint chamado pela Evolution API quando eventos ocorrem.
 */
router.post('/evolution', async (req, res) => {
  try {
    const event = req.body;

    // Verifica webhook secret.
    // Se WEBHOOK_SECRET está configurado, a requisição é obrigada a
    // apresentá-lo — omitir o header não pode passar direto.
    if (config.webhookSecret) {
      const headerSecret = req.headers['x-webhook-secret'] || req.query.secret;
      if (headerSecret !== config.webhookSecret) {
        logger.warn('[webhook] Requisição rejeitada: secret ausente ou inválido');
        return res.status(401).json({ error: 'Webhook secret inválido' });
      }
    }

    // Determina o tipo de evento
    const eventType = event.event || event.type || '';

    logger.debug(`[webhook] Evento recebido: ${eventType}`);

    // O número alternativo tem caminho próprio, e ele vem ANTES de tudo.
    //
    // O webhook da Evolution é global: as duas instâncias batem nesta rota.
    // Sem este desvio, a resposta de um aluno à pesquisa entraria no funil
    // como lead e a Leia responderia — pelo número principal, a alguém que
    // escreveu para o outro. E o eco do que sai por lá seria lido como
    // "consultor escrevendo do aparelho", pondo a conversa em modo humano.
    //
    // A resposta à Evolution sai ANTES do tratamento, como em `/evo`: a
    // pesquisa espera 10–20 s para responder a quem escreveu, e a Evolution
    // não pode ficar com a conexão presa esse tempo (nem reentregar por
    // timeout — a reentrega cai no `jaRegistrada`, mas não precisa existir).
    if (numeroAlternativo.ehDaInstancia(event)) {
      res.status(200).json({ received: true });
      pesquisa.tratarEvento(event).catch(err =>
        logger.error('[webhook] Evento do número alternativo falhou:', err.message));
      return;
    }

    switch (eventType) {
      case 'messages.upsert':
      case 'MESSAGES_UPSERT':
        // A mensagem pelo identificador oculto espera a cópia pelo número
        // real — e a Evolution não pode ficar com a conexão presa esse
        // tempo. A resposta sai antes, como no número alternativo.
        if (ehIdentificadorOculto(event)) {
          res.status(200).json({ received: true });
          tratarIdentificadorOculto(event).catch(err =>
            logger.error('[webhook] Mensagem por identificador oculto falhou:', err.message));
          return;
        }
        await tratarSemPrenderAEvolution(event);
        break;

      case 'messages.update':
      case 'MESSAGES_UPDATE':
        await handleMessageStatus(event);
        break;

      case 'connection.update':
      case 'CONNECTION_UPDATE':
        handleConnectionUpdate(event);
        break;

      default:
        logger.debug(`[webhook] Evento ignorado: ${eventType}`);
    }

    res.status(200).json({ received: true });
  } catch (err) {
    logger.error('[webhook] Erro ao processar webhook:', err);
    // Retorna 200 mesmo com erro para não gerar retry infinito
    res.status(200).json({ received: true, error: err.message });
  }
});

/**
 * POST /webhook/evo
 * Webhooks do EVO / W12 — venda, conversão, contrato, matrícula em aula.
 *
 * O EVO manda um envelope enxuto e síncrono:
 *   { IdW12, IdBranch, IdRecord, EventType, ApiCallback }
 *
 * Por isso a resposta é imediata e o processamento fica para depois: o
 * dado de verdade está atrás do `ApiCallback`, que é outra chamada HTTP à
 * API do EVO. Fazer isso dentro da requisição faria o EVO esperar por nós
 * e reentregar por timeout.
 *
 * ⚠️ Autenticação é fail-closed. Sem EVO_WEBHOOK_SECRET configurado o
 * endpoint responde 503 e não aceita nada — ele escreve no funil, e um
 * webhook aberto deixa qualquer um marcar lead como ganho.
 */
router.post('/evo', async (req, res) => {
  if (!config.crm.evoWebhookSecret) {
    logger.error('[webhook/evo] EVO_WEBHOOK_SECRET não configurado — endpoint bloqueado');
    return res.status(503).json({ erro: 'Webhook do EVO não configurado' });
  }

  const enviado = req.headers['x-evo-secret'] || req.query.secret;
  if (enviado !== config.crm.evoWebhookSecret) {
    logger.warn('[webhook/evo] Requisição rejeitada: secret ausente ou inválido');
    return res.status(401).json({ erro: 'Secret inválido' });
  }

  // O EVO pode mandar um evento ou um lote.
  //
  // São DOIS sistemas de webhook, com envelopes diferentes, chegando na
  // mesma porta:
  //
  //   API (/api/v1/webhook)  → `EventType` maiúsculo, ids + ApiCallback
  //   Automação do CRM       → `eventType` minúsculo, payload completo
  //
  // Ler só o maiúsculo era o que fazia a automação aparecer no log como
  // "1 evento(s): ?".
  const envelopes = Array.isArray(req.body) ? req.body : [req.body];
  const tipoDe = (e) => e?.EventType || e?.eventType || '?';
  logger.info(`[webhook/evo] ${envelopes.length} evento(s): ${envelopes.map(tipoDe).join(', ')}`);

  res.status(200).json({ recebido: envelopes.length });

  // Depois da resposta: guardar e processar sem segurar o EVO.
  for (const envelope of envelopes) {
    try {
      const evento = await evoSync.guardarEventoWebhook(envelope);
      if (!evento) continue; // duplicado

      // Segmentação do CRM: a coorte da campanha, uma pessoa por POST.
      // Não passa pelo `processarEventoWebhook` — aquele switch é do
      // webhook da API, trabalha com ApiCallback e não tem o que fazer
      // aqui, porque este payload já vem completo.
      // A carteira de treinos (023): a segmentação SEM a descrição da
      // comunicação é a dos alunos ativos com treino de musculação — vai à
      // carteira, e não à campanha (que exige a descrição e a recusaria).
      if (ehSegmentacaoDaCarteira(envelope)) {
        await registrarNaCarteira(envelope);
        continue;
      }
      if (String(tipoDe(envelope)).startsWith('crm.segmentation')) {
        const r = await campanhas.absorverSegmentacao(envelope);
        if (r.ok && r.alvoId) {
          logger.info(`[webhook/evo] Alvo criado na campanha "${r.campanha}"`);
        } else if (!r.ok) {
          logger.warn(`[webhook/evo] Segmentação ignorada: ${r.motivo}`);
        }
        continue;
      }

      await evoSync.processarEventoWebhook(evento);
    } catch (err) {
      logger.error('[webhook/evo] Falha ao processar evento:', err.message);
    }
  }
});

// ──────────────────────────────────────────────
// Identificador oculto do WhatsApp (@lid)
//
// O WhatsApp passou a endereçar algumas pessoas por um identificador que
// não é o número (`124094842454020@lid`). Às vezes a MESMA mensagem chega
// duas vezes — pelo número real e pelo identificador, com o mesmo id —, e
// a segunda virava um contato novo, com conversa e lead próprios: um lead
// fantasma em "em conversa" que ninguém respondia nem fechava. Em
// 29/10/2026 eram 11 leads abertos assim; nos 15 pares encontrados, o
// número real chegou primeiro em 14.
//
// Mas há conversa que só existe pelo identificador (a Camilla trocou 13
// mensagens com a Leia assim, todas respondidas), então descartar o
// endereço inteiro perderia gente. O que se descarta é a CÓPIA: espera-se
// alguns segundos e, se a mensagem com o mesmo id já entrou, esta é
// ignorada. Sem cópia, segue o caminho de sempre.
// ──────────────────────────────────────────────

/** Tempo para a cópia pelo número real chegar. O par mais lento visto levou 8 s. */
const ESPERA_COPIA_MS = 15_000;

function chaveDoEvento(event) {
  const data = event?.data || event || {};
  const messageData = data.message || data;
  return data.key || messageData.key || {};
}

/** Mensagem RECEBIDA pelo identificador oculto? As que saem de nós seguem direto. */
function ehIdentificadorOculto(event) {
  const key = chaveDoEvento(event);
  return String(key.remoteJid || '').endsWith('@lid') && !key.fromMe && !!key.id;
}

async function tratarIdentificadorOculto(event) {
  const key = chaveDoEvento(event);
  await dormir(ESPERA_COPIA_MS);

  const { data: jaEntrou, error } = await supabase
    .from('wa_messages')
    .select('id, contact_id')
    .eq('evolution_msg_id', key.id)
    .eq('direction', 'inbound')
    .limit(1);

  if (!error && jaEntrou?.length) {
    logger.info(
      `[webhook] Cópia pelo identificador oculto (${key.remoteJid}) de mensagem que já entrou ` +
      `pelo contato ${jaEntrou[0].contact_id} — ignorada`
    );
    return;
  }

  await handleIncomingMessage(event);
}

// Quanto o tratamento de uma mensagem pode segurar a resposta à Evolution.
// Ela desiste da chamada em 30 s e REENTREGA o evento (até 10 vezes).
const ESPERA_WEBHOOK_MS = 20_000;

/**
 * Trata a mensagem e responde à Evolution quando acabar — ou em 20 s, o que
 * vier primeiro.
 *
 * As respostas fixas (SAIR, ATIVAR, "não consegui ouvir o áudio") são
 * enviadas dentro do tratamento, e desde 15/11/2026 todo envio espera a vez
 * na pista do número. Num dia normal são segundos; numa rajada, a espera
 * passaria do prazo da Evolution e o evento voltaria, duplicado.
 *
 * O normal continua sendo esperar: é o que mantém as mensagens de uma mesma
 * pessoa em ordem e não cria dois contatos para quem manda dois balões de
 * estreia. Só o que demora segue sozinho.
 */
async function tratarSemPrenderAEvolution(event) {
  let erro = null;
  const fim = handleIncomingMessage(event).then(
    () => 'fim',
    (err) => { erro = err; return 'erro'; },
  );

  let relogio;
  const prazo = new Promise(r => { relogio = setTimeout(() => r('prazo'), ESPERA_WEBHOOK_MS); });
  const quem = await Promise.race([fim, prazo]);
  clearTimeout(relogio);

  if (quem === 'erro') throw erro;
  if (quem === 'prazo') {
    fim.then(resultado => {
      if (resultado === 'erro') logger.error('[webhook] Mensagem falhou depois da resposta à Evolution:', erro);
    });
  }
}

/**
 * Processa mensagem recebida do WhatsApp.
 */
async function handleIncomingMessage(event) {
  const data = event.data || event;

  // Extrai dados da mensagem
  const messageData = data.message || data;
  const key = data.key || messageData.key || {};

  // A hora em que a pessoa MANDOU, que não é a hora em que chegou aqui: na
  // volta de uma falha o WhatsApp entrega de uma vez o que ficou represado.
  // Ver `resposta-regras.js`.
  const enviadaEm = instanteDaMensagem(data.messageTimestamp ?? messageData.messageTimestamp);
  const atrasoMin = atrasoEmMinutos(enviadaEm);
  const atrasada = ehAtrasada(atrasoMin, config.agente.atrasoMin);

  // Ignora mensagens de grupo (por enquanto)
  if (key.remoteJid?.includes('@g.us')) {
    logger.debug('[webhook] Ignorando mensagem de grupo');
    return;
  }

  // Extrai número do remetente
  const remoteJid = key.remoteJid || '';
  const phone = remoteJid.replace('@s.whatsapp.net', '').replace('@c.us', '');

  if (!phone) {
    logger.warn('[webhook] Mensagem sem remetente identificável');
    return;
  }

  // O que é a mensagem: texto, mídia, reação, figurinha… Ver
  // `mensagem-regras.js`. `null` é o que não é mensagem (edição que não dá
  // para ler, fixar, voto de enquete, reação retirada): não grava nem responde.
  const lida = lerMensagem(messageData.message || messageData);

  if (!lida || !lida.content) {
    logger.debug('[webhook] Evento sem mensagem para gravar');
    return;
  }

  let { content, contentType } = lida;

  // A ponte do acompanhamento (A5d) precisa de duas coisas que o resto não
  // usa: o tipo como chegou — o áudio vira texto na transcrição abaixo, e a
  // ponte repassa o áudio como áudio — e a mensagem citada, que é o endereço
  // de quem responde pela ponte. O GIF é um vídeo, e a ponte o repassa assim.
  const tipoRecebido = contentType === 'gif' ? 'video' : contentType;
  const citada = idDaCitacao(data);

  // Extrai nome do contato (push name do WhatsApp)
  const pushName = data.pushName || messageData.pushName || null;

  // Mensagem saindo do NOSSO número: ou é o eco do que a Leia acabou de mandar,
  // ou é o consultor humano digitando direto no WhatsApp. O segundo caso precisa
  // ser gravado; o primeiro já está no banco.
  if (key.fromMe) {
    await registrarMensagemDeSaida({ phone, content, contentType, evolutionMsgId: key.id });
    return;
  }

  logger.info(
    `[webhook] 📩 ${phone} (${pushName || '?'})` +
    `${atrasada ? ` [atrasada: escrita ${haQuantoTempo(atrasoMin)}]` : ''}: ${content.slice(0, 100)}`
  );

  // Busca ou cria contato e conversa
  const contact = await getOrCreateContact(phone, pushName);
  const conversation = await getOrCreateConversation(contact.id);

  // Salva mensagem recebida
  const savedMessage = await saveMessage({
    conversationId: conversation.id,
    contactId: contact.id,
    direction: 'inbound',
    content,
    contentType,
    sentBy: 'client',
    evolutionMsgId: key.id || null,
    // `enviada_em` é a hora do WhatsApp; `created_at` é a hora em que chegou
    // aqui. Diferem quando a entrega atrasou, e só assim dá para saber.
    metadata: {
      pushName,
      remoteJid,
      ...(citada ? { citada } : {}),
      ...(enviadaEm ? { enviada_em: enviadaEm.toISOString() } : {}),
    },
    status: 'delivered',
  });

  // Imagem e figurinha: a descrição entra no histórico, por fora. Ninguém
  // espera por ela — imagem não abre turno da Leia, e a Evolution não pode
  // ficar presa enquanto o modelo olha a foto.
  if (lida.descritivel && savedMessage?.id) {
    descreverEGravar({ savedMessage, contentType, legenda: lida.legenda, conversationId: conversation.id, phone });
  }

  // Áudio: transcreve e segue como se fosse texto.
  //
  // O Claude não aceita áudio, então a transcrição acontece fora dele
  // (ver `transcricao.js`). Dando certo, a mensagem entra no MESMO caminho
  // do texto — agrupamento, funil, agente, base de conhecimento. Não há
  // fluxo separado para quem prefere falar.
  //
  // A mensagem gravada é atualizada com o texto: o histórico que o agente
  // lê precisa do conteúdo, não de "[áudio]". A marca fica no começo para
  // que ele saiba que a pessoa falou em vez de escrever — muda o registro
  // da resposta — e para que o consultor entenda o histórico no painel.
  if (contentType === 'audio') {
    const texto = await transcreverAudio(savedMessage?.evolution_msg_id || key.id);

    // Sem transcrição, o áudio da ponte segue mesmo assim: ele vai ao outro
    // lado como áudio, e quem ouve é uma pessoa. Pedir "manda por texto" ao
    // professor, ou ao aluno que conversa com ele, seria falar à toa.
    const daPonte = !texto && (contact.tipo_contato === 'equipe'
      || !!(await ponteAcompanhamento.ponteAbertaDo(phone).catch(() => null)));

    if (!texto && !daPonte) {
      await sendAndSave(
        phone,
        'Desculpe, não consegui ouvir esse áudio 🙁 Poderia me mandar por texto?',
        conversation.id,
        contact.id,
      );
      return;
    }

    if (texto) {
      content = `[áudio] ${texto}`;
      contentType = 'text';

      if (savedMessage?.id) {
        await supabase
          .from('wa_messages')
          .update({ content, metadata: { ...(savedMessage.metadata || {}), transcrito: true } })
          .eq('id', savedMessage.id);
      }

      logger.info(`[webhook] 🎙 ${phone}: ${texto.slice(0, 100)}`);
    }
  }

  // "SAIR" encerra tudo, e encerra ANTES de qualquer outra coisa.
  //
  // Vem antes do funil, do agente e até da checagem de modo humano: quem
  // pediu para parar de receber mensagem não pode ter o pedido processado
  // como se fosse conversa. A supressão também apaga o que já estava
  // agendado na fila — receber mais uma mensagem depois de pedir para sair
  // é o que transforma um pedido em denúncia, e denúncia em bloqueio do
  // número.
  if (campanhas.ehPedidoDeSaida(content)) {
    const { canceladas } = await campanhas.suprimir(phone, {
      motivo: 'pediu_para_sair',
      origem: 'whatsapp',
      detalhe: content,
    });

    logger.info(`[webhook] ${phone} pediu para sair (${canceladas} agendada(s) cancelada(s))`);

    // SAIR encerra também o acompanhamento (§6.1 do plano do Prescrev).
    await ativacaoAcompanhamento.encerrarPorSaida(phone).catch(err =>
      logger.warn('[webhook] SAIR não encerrou o acompanhamento:', err.message));

    await sendAndSave(
      phone,
      'Prontinho, não te mando mais mensagem por aqui 👍\n\n' +
      'Se um dia quiser falar com a gente, é só chamar neste mesmo número.',
      conversation.id,
      contact.id,
      { opt_out: true },
    );
    return;
  }

  // O retorno da coordenação sobre a aula experimental (16/11/2026): quem
  // veio e como saiu da aula. A Leia registra no atendimento, avisa o
  // consultor e confirma a quem escreveu. Vem ANTES da porta da equipe
  // porque a coordenação costuma ser também da equipe do acompanhamento, e lá
  // toda mensagem de quem é da equipe para. O que não é retorno (o comando
  // EQUIPE, o 1/2/3, a citação da ponte, um assunto qualquer) devolve false
  // e segue o caminho de sempre.
  try {
    if (await retornoAula.tratarMensagemDaEquipe({
      phone, contact, conversation, content, citada, mensagemId: savedMessage?.id ?? null,
      responder: (texto) => sendAndSave(
        phone, texto, conversation.id, contact.id, { gerencia: true, retorno_aula: true }, gerencia.SENT_BY_GERENCIA),
    })) return;
  } catch (err) {
    logger.error('[webhook] Retorno da aula falhou — a mensagem segue o caminho normal:', err.message);
  }

  // Equipe do acompanhamento (PLANO_ACOMPANHAMENTO.md do Prescrev, §7.2): o
  // "EQUIPE <código>" de qualquer número, e toda mensagem de quem já é da
  // equipe, não são conversa de venda — não entram no funil nem na Leia. A
  // resposta é a mensagem recebida, e não conta no teto do número.
  //
  // Citando o briefing, a mensagem do professor vai ao aluno pela ponte (A5d).
  try {
    if (await equipeAcompanhamento.tratarMensagemDaEquipe({
      phone, contact, content, tipo: tipoRecebido, key, citada,
      responder: (texto) => sendAndSave(phone, texto, conversation.id, contact.id, { acompanhamento: 'equipe' }),
    })) return;
  } catch (err) {
    logger.error('[webhook] Porta da equipe falhou — a mensagem segue o caminho normal:', err.message);
  }

  // Quem recebe os avisos do painel gerencial (gerente, coordenação) não é
  // lead. A mensagem fica gravada na conversa daquele número, e mais nada:
  // sem funil, sem Leia.
  if (await gerencia.ehDestinatario(phone).catch(() => false)) {
    logger.info(`[webhook] Mensagem de ${phone} (avisos do painel gerencial) registrada, fora do funil`);
    return;
  }

  // Aluno do acompanhamento (§5.1 e §6.1): "ATIVAR <código>" e "PAUSAR
  // ACOMPANHAMENTO" não passam pelo funil nem pela Leia. O aceite vai como
  // bot:acompanhamento, para a resposta do aluno ir à Leia do acompanhamento.
  try {
    const responder = (texto, sentBy = 'bot') =>
      sendAndSave(phone, texto, conversation.id, contact.id, { acompanhamento: 'ativacao' }, sentBy);
    if (await ativacaoAcompanhamento.tratarAtivacao({ phone, contact, content, responder })) return;
    if (await ativacaoAcompanhamento.tratarPausa({ phone, content, responder })) return;
  } catch (err) {
    logger.error('[webhook] Porta da ativação falhou — a mensagem segue o caminho normal:', err.message);
  }

  // A ponte (A5d): com um professor conversando com este aluno pelo número
  // da academia, a mensagem vai a ele — e não ao funil nem à Leia. Fora do
  // turno do professor ela espera, e alguém responde ao aluno: a Leia do
  // acompanhamento (com a ponte no contexto, segue abaixo) ou, sem ela, o
  // aviso fixo — uma vez por espera.
  try {
    const r = await ponteAcompanhamento.doAluno({ phone, contact, content, tipo: tipoRecebido, key, citada, savedMessage });
    if (r.tratada) {
      if (!r.espera) return;
      const rota = r.espera.teste
        ? null
        : await leiaAcompanhamento.caminhoDoContato({ phone, contactId: contact.id }).catch(() => null);
      if (rota?.caminho !== 'acompanhamento') {
        if (r.espera.primeira) {
          await sendAndSave(phone, textoDeEspera(r.espera.professor, r.espera.situacao), conversation.id, contact.id,
            { ponte: 'espera' }, SENT_BY_PONTE);
        }
        return;
      }
    }
  } catch (err) {
    logger.error('[webhook] Ponte falhou — a mensagem segue o caminho normal:', err.message);
  }

  // Respondeu a uma campanha: ela para para essa pessoa, e a conversa segue
  // pelo caminho normal do agente. Falar campanha por cima de conversa em
  // andamento seria falar duas vezes ao mesmo tempo.
  await campanhas.registrarResposta(phone).catch(err =>
    logger.warn('[webhook] Não consegui encerrar o alvo de campanha:', err.message));

  // Porta de consentimento da campanha.
  //
  // A abertura só pede licença ("temos uma condição especial, tem interesse
  // de saber?"). Interpretar esse "sim" com o prompt de vendas inteiro
  // custaria ~48.000 tokens para ler três letras — por isso o sim e o não
  // são resolvidos aqui, e só quem vai além disso chega ao agente completo.
  //
  // Falha para o lado seguro: qualquer coisa que não seja um sim ou um não
  // curto e claro cai no agente, que sabe lidar com o resto.
  if (await tratarConsentimentoDeCampanha({ phone, contact, conversation, content })) return;

  // O lead entra no funil na primeira mensagem, e volta para "em conversa"
  // a cada resposta — sem retroceder quem já avançou.
  await moverFunil(() => funil.aoReceberMensagem(contact));

  // Quem respondeu não está em silêncio: as sondagens e as cutucadas de
  // silêncio pendentes perdem o motivo de existir. O lembrete da aula e a
  // conversa pós-aula NÃO são canceladas — elas dependem da aula, não do
  // silêncio.
  //
  // Cancelar (e não apagar) é o que devolve a rodada: a varredura só é
  // bloqueada por `pendente` e `enviado`, então esta pessoa volta a ser
  // elegível se sumir de novo — mas partindo da rodada em que parou.
  await moverFunil(async () => {
    const lead = await funil.leadAbertoPorContato(contact.id);
    if (lead) {
      const { followup } = await import('../services/followup.js');
      await followup.cancelar(
        lead.id,
        ['sondagem_1', 'sondagem_2', ...followup.TIPOS_SILENCIO],
        'o cliente respondeu',
      );
    }
  });

  // Se conversa está em modo humano, não processa com IA
  if (conversation.status === 'human') {
    logger.info(`[webhook] Conversa em modo humano — mensagem registrada sem resposta IA`);
    return;
  }

  // Reação (❤️, 👍) não pede resposta de ninguém: fica gravada e acabou. Sem
  // isto ela passava pela regra abaixo como se fosse uma fala, e um joinha
  // para o consultor devolvia a conversa ao cartão "aguardando resposta".
  if (contentType === 'reaction') return;

  // Devolvida à Leia, mas o cliente está respondendo ao consultor: a vez é
  // dele. Vem antes do filtro de mídia porque o comprovante que o cliente
  // manda logo depois do consultor é para o consultor ver.
  if (await vezDoConsultor({ phone, conversation, content })) return;

  // Imagem, documento, vídeo, reação, figurinha: registra e não responde. Só
  // o áudio tem caminho de volta (já virou texto lá em cima), porque só ele
  // carrega o que a pessoa quis dizer.
  if (!TIPOS_QUE_ABREM_TURNO.includes(contentType)) return;

  // Não responde agora: enfileira e espera os próximos balões. Ver
  // `agendarResposta`.
  agendarResposta({ phone, contact, conversation, savedMessage, content, atrasada, enviadaEm });
}

/**
 * Descreve a imagem (ou figurinha) e grava o texto na própria mensagem.
 *
 * Sem `await` de quem chama, e sem derrubar nada: se a descrição não vier,
 * a mensagem fica `[imagem]`, que é o que sempre foi. O `content_type` não
 * muda — é o que diz ao painel e à ponte que aquilo é uma imagem.
 */
function descreverEGravar({ savedMessage, contentType, legenda, conversationId, phone }) {
  descreverImagem(savedMessage.evolution_msg_id, { tipo: contentType, conversationId })
    .then(async (descricao) => {
      if (!descricao) return;

      const { error } = await supabase
        .from('wa_messages')
        .update({
          content: textoDescrito({ contentType, descricao, legenda }),
          metadata: { ...(savedMessage.metadata || {}), descrita: true },
        })
        .eq('id', savedMessage.id);

      if (error) logger.warn('[webhook] Descrição da imagem não foi gravada:', error.message);
      else logger.info(`[webhook] 🖼 ${phone}: ${descricao.slice(0, 100)}`);
    })
    .catch(err => logger.warn('[webhook] Descrição da imagem falhou:', err.message));
}

const VEZ_DO_CONSULTOR_HORAS = config.agente.vezDoConsultorHoras;

/**
 * A conversa foi devolvida à Leia, mas o cliente está respondendo ao
 * consultor que acabou de falar?
 *
 * O "Devolver para a Leia" é clicado logo depois da última resposta — é o
 * jeito de tirar a conversa do cartão "aguardando resposta". Sem esta
 * checagem, o "obrigada" do cliente para a consultora era respondido pela
 * Leia (Tais, 30/10/2026; 176 casos em 60 dias). A regra está em
 * `consultor-regras.js`; aqui só se lê o banco e se age:
 *
 *   ninguem   → só registra. A conversa segue devolvida para a próxima vez.
 *   consultor → volta para modo humano, com o nome de quem atendia, e cai
 *               no cartão "aguardando resposta".
 *
 * Falha ABERTA: sem conseguir ler a última fala nossa, a Leia responde —
 * que é o que acontecia antes.
 *
 * @returns {Promise<boolean>} true se a Leia não deve responder.
 */
async function vezDoConsultor({ phone, conversation, content }) {
  if (!(VEZ_DO_CONSULTOR_HORAS > 0)) return false;

  const { data, error } = await supabase
    .from('wa_messages')
    .select('sent_by, content, created_at')
    .eq('conversation_id', conversation.id)
    .eq('direction', 'outbound')
    .order('created_at', { ascending: false })
    .limit(1);

  if (error) {
    logger.warn('[webhook] Última fala nossa não lida — a Leia segue respondendo:', error.message);
    return false;
  }

  const ultimaNossa = data?.[0] || null;
  const vez = quemResponde({ ultimaNossa, conteudo: content, janelaHoras: VEZ_DO_CONSULTOR_HORAS });
  if (vez === 'leia') return false;

  const consultor = ultimaNossa.sent_by.replace(/^human:/, '');

  if (vez === 'ninguem') {
    logger.info(
      `[webhook] ${phone} encerrou com o consultor (${consultor}): "${content.slice(0, 60)}" — ` +
      'a Leia não responde, e a conversa segue com ela para a próxima vez'
    );
    return true;
  }

  // O painel grava `assigned_to` com o NOME de quem respondeu; a mensagem
  // guarda o e-mail. Pelo aparelho não se sabe quem foi, e o dono que já
  // estava na conversa fica.
  let nome = null;
  const email = emailDoConsultor(ultimaNossa.sent_by);
  if (email) {
    const { data: usuario } = await supabase.from('crm_users').select('name').eq('email', email).maybeSingle();
    nome = usuario?.name || null;
  }

  const { error: falha } = await supabase
    .from('wa_conversations')
    .update({ status: 'human', ai_enabled: false, ...(nome ? { assigned_to: nome } : {}) })
    .eq('id', conversation.id);

  if (falha) {
    logger.warn(`[webhook] Conversa ${conversation.id} não voltou para o consultor: ${falha.message}`);
  } else {
    logger.info(
      `[webhook] ${phone} respondeu ao consultor (${nome || consultor}) — conversa ${conversation.id} ` +
      'voltou para modo humano, a Leia não responde'
    );
  }
  return true;
}

// ──────────────────────────────────────────────
// Agrupamento de mensagens picotadas
//
// No WhatsApp a pergunta chega em pedaços: "oi", "queria saber de natação",
// "é pro meu filho". Até 24/08/2026 cada pedaço disparava um turno completo
// do agente — três chamadas à API, cada uma reenviando o prefixo inteiro, e
// a primeira resposta saindo antes de a pessoa terminar de perguntar. O
// agente respondia "natação para quem?" enquanto a resposta já estava
// chegando.
//
// Agora cada mensagem reinicia um cronômetro curto e só o silêncio dispara a
// resposta. As mensagens acumuladas viram um único turno, separadas por
// quebra de linha.
//
// **O teto existe para quem não para de digitar.** Sem ele, um cliente
// ansioso mandando um balão a cada 10 segundos adiaria a resposta para
// sempre. Passado `debounceTetoSegundos` desde o PRIMEIRO balão, responde-se
// com o que houver.
//
// **O que continua imediato:** gravar a mensagem, mover o funil e cancelar
// as sondagens pendentes. Só a resposta espera — o resto do sistema enxerga
// a mensagem no instante em que ela chega.
//
// **Limite conhecido:** os buffers vivem em memória. Um restart do container
// com mensagens pendentes perde a resposta daquele turno (a mensagem do
// cliente já está gravada). Aceito enquanto for um processo só; virou fila
// no banco no dia em que houver mais de uma réplica.
// ──────────────────────────────────────────────

const buffers = new Map(); // conversationId -> { timer, mensagens, ... }

// Conversas com um turno do agente em voo. Ver `responderBuffer`.
const emAtendimento = new Set();

const DEBOUNCE_MS = Math.max(0, config.agente.debounceSegundos) * 1000;
const DEBOUNCE_TETO_MS = Math.max(0, config.agente.debounceTetoSegundos) * 1000;

// De quanto em quanto tempo reconferir se o turno em voo já terminou.
const REARME_MS = 2_000;

/**
 * Acumula a mensagem e (re)arma o cronômetro da resposta.
 */
function agendarResposta({ phone, contact, conversation, savedMessage, content, atrasada = false, enviadaEm = null }) {
  const chave = conversation.id;
  const agora = Date.now();

  let buf = buffers.get(chave);
  if (!buf) {
    buf = { mensagens: [], primeiroEm: agora, timer: null, atrasada: true, enviadaEm: null };
    buffers.set(chave, buf);
  }

  // O turno só é "atrasado" se TODOS os balões chegaram atrasados. Um balão
  // escrito agora basta: a pessoa está ali, e a resposta é para já.
  buf.atrasada = buf.atrasada && atrasada;
  if (atrasada && enviadaEm && (!buf.enviadaEm || enviadaEm < buf.enviadaEm)) buf.enviadaEm = enviadaEm;

  // Sempre os dados mais recentes: o `pushName` pode ter chegado só agora.
  buf.phone = phone;
  buf.contact = contact;
  buf.conversation = conversation;
  buf.mensagens.push({ id: savedMessage?.id ?? null, content });

  const restanteDoTeto = DEBOUNCE_TETO_MS - (agora - buf.primeiroEm);
  const espera = Math.max(0, Math.min(DEBOUNCE_MS, restanteDoTeto));

  if (buf.mensagens.length > 1) {
    logger.debug(`[webhook] Agrupando (${buf.mensagens.length} msgs), respondendo em ${espera}ms`);
  }

  armarCronometro(chave, buf, espera);
}

/**
 * (Re)arma o cronômetro do buffer. `buf.timer` fica nulo depois de disparar:
 * é assim que a fila espaçada sabe se o agrupamento ainda está correndo.
 */
function armarCronometro(chave, buf, ms) {
  if (buf.timer) clearTimeout(buf.timer);

  buf.timer = setTimeout(() => {
    buf.timer = null;
    responderBuffer(chave).catch(err =>
      logger.error('[webhook] Falha ao responder o buffer:', err));
  }, ms);

  // Não segura o processo no shutdown.
  buf.timer.unref?.();
}

// ──────────────────────────────────────────────
// A fila espaçada: turnos que não saem na hora
//
// Resposta a mensagem que chegou atrasada, e o excedente de uma rajada. As
// regras e o porquê estão em `resposta-regras.js`; a mecânica, em
// `lib/fila-espacada.js`. Aqui só a ligação com os buffers.
// ──────────────────────────────────────────────

// Quando os últimos turnos da Leia começaram (ms). É o que mede a rajada.
let iniciosDeTurno = [];

// O estado que a própria Evolution avisou por `connection.update`. O monitor
// sonda de 2 em 2 minutos; este chega no segundo em que a sessão cai.
let conexaoAvisada = null;

const FORA_DO_AR = ['close', 'connecting'];

const filaEspacada = criarFilaEspacada({
  espacamentoSeg: () => config.agente.retomadaEspacamentoSeg,
  // Com a sessão fora do ar o envio falharia e o turno viraria handoff por
  // falha de envio. A fila espera a sessão voltar.
  podeRodar: () => !FORA_DO_AR.includes(conexaoAvisada) && !FORA_DO_AR.includes(conexaoWhatsapp().estado),
  aoFalhar: (chave, err) =>
    logger.error(`[webhook] Turno da fila espaçada falhou (conversa ${chave}):`, err),
});

/**
 * Dispara o turno do agente com tudo o que se acumulou — agora, ou pela
 * fila espaçada.
 */
async function responderBuffer(chave) {
  const buf = buffers.get(chave);
  if (!buf) return;

  // Já existe um turno em voo para esta conversa.
  //
  // Acontece quando a pessoa escreve de novo enquanto o agente ainda está
  // pensando. Deixar os dois correrem juntos custaria duas chamadas cheias
  // e produziria duas respostas — a segunda sem enxergar a primeira, porque
  // a resposta do agente só é gravada no fim. Melhor esperar: quando o
  // turno atual terminar, a mensagem nova entra num turno próprio, já com a
  // resposta anterior no histórico.
  if (emAtendimento.has(chave)) {
    armarCronometro(chave, buf, REARME_MS);
    return;
  }

  const motivo = motivoParaSegurar({
    atrasada: buf.atrasada,
    iniciosRecentes: iniciosDeTurno,
    agora: Date.now(),
    rajadaMax: config.agente.rajadaMax,
  });

  if (motivo) {
    if (filaEspacada.entrar(chave, () => rodarTurno(chave, { daFila: true }))) {
      const porque = motivo === 'atrasada'
        ? `mensagem escrita ${haQuantoTempo(atrasoEmMinutos(buf.enviadaEm))}`
        : `mais de ${config.agente.rajadaMax} turnos num minuto`;
      logger.info(
        `[webhook] Resposta a ${buf.phone} vai pela fila espaçada (${porque}) — ` +
        `${filaEspacada.tamanho()} na fila, ~${config.agente.retomadaEspacamentoSeg}s entre uma e outra`
      );
    }
    return;
  }

  // Estava na fila e a pessoa escreveu de novo agora: não espera mais.
  filaEspacada.sair(chave);
  await rodarTurno(chave);
}

/**
 * Roda o turno de uma conversa com o que o buffer juntou.
 *
 * @returns {Promise<boolean>} true se o turno foi ao agente (e, portanto,
 *   pode ter saído mensagem). É o que a fila espaçada usa para cobrar o
 *   intervalo antes do próximo.
 */
async function rodarTurno(chave, { daFila = false } = {}) {
  const buf = buffers.get(chave);
  if (!buf) return false;

  // Chegou a vez na fila, mas o agrupamento ainda está correndo (a pessoa
  // está escrevendo agora) ou há um turno em voo: quem decide é o cronômetro.
  if (daFila && (buf.timer || emAtendimento.has(chave))) {
    if (!buf.timer) armarCronometro(chave, buf, REARME_MS);
    return false;
  }

  buffers.delete(chave);
  emAtendimento.add(chave);

  try {
    const { phone, contact, conversation, mensagens } = buf;

    // Um consultor pode ter assumido a conversa durante a espera. O status
    // lido lá em cima está velho — vale o de agora.
    const { data: atual } = await supabase
      .from('wa_conversations')
      .select('status')
      .eq('id', conversation.id)
      .single();

    if (atual?.status === 'human') {
      logger.info(
        `[webhook] Conversa passou a modo humano durante ${daFila ? 'a espera na fila' : 'o agrupamento'} — sem resposta IA`
      );
      return false;
    }

    const agora = Date.now();
    iniciosDeTurno = [...iniciosDeTurno.filter(t => agora - t < 60_000), agora];

    // Um turno só, na ordem em que a pessoa escreveu.
    const content = mensagens.map(m => m.content).join('\n');
    const savedIds = mensagens.map(m => m.id).filter(Boolean);

    // A Leia fica sabendo quando está respondendo tarde.
    const atraso = buf.atrasada && buf.enviadaEm ? { enviadaEm: buf.enviadaEm } : null;

    await responderTurno({ phone, contact, conversation, content, savedIds, atraso });
    return true;
  } finally {
    emAtendimento.delete(chave);
  }
}

/**
 * Um turno do agente: chama a IA, trata handoff e envia a resposta.
 */
async function responderTurno({ phone, contact, conversation, content, savedIds, atraso = null }) {
  try {
    // Aluno do acompanhamento (§6.1 do plano do Prescrev): a conversa do
    // acompanhamento vai à Leia dele; fora dela, a de vendas fica sabendo que
    // é aluno. Se a leitura falhar, segue vendas — que é o que era antes.
    let rotaAcomp = null;
    try {
      rotaAcomp = await leiaAcompanhamento.caminhoDoContato({ phone, contactId: contact.id });
    } catch (err) {
      logger.warn('[webhook] Caminho do acompanhamento não lido — segue a Leia de vendas:', err.message);
    }
    if (rotaAcomp?.caminho === 'acompanhamento') {
      const r = await leiaAcompanhamento.responderNoAcompanhamento({
        phone, contact, conversation, content, savedIds, rota: rotaAcomp,
      });
      if (r.handoff) {
        await handoffToHuman(conversation.id, contact.id, `[acompanhamento] ${r.handoff.motivo ?? ''}`);
        await moverFunil(() => funil.aoAbrirHandoff(contact, r.handoff.motivo));
      }
      if (r.text) {
        await sendAndSave(phone, r.text, conversation.id, contact.id, {
          acompanhamento: r.detalhes,
          ...(r.handoff ? { handoff: true, motivo_handoff: r.handoff.motivo } : {}),
        }, SENT_BY_LEIA);
      }
      return;
    }

    // A campanha que trouxe esta pessoa, se houver. É o que impede o agente
    // de oferecer plano da tabela comum a quem recebeu condição especial.
    const campanha = await campanhas.campanhaDoContato(phone);

    const aiResponse = await aiAgent.processMessage({
      message: content,
      conversationId: conversation.id,
      excludeMessageId: savedIds,
      contactInfo: {
        id: contact.id,
        name: contact.name,
        phone: contact.phone,
        is_prospect: contact.is_prospect,
        tipo_contato: contact.tipo_contato,
        tags: contact.tags,
      },
      origem: 'webhook',
      campanha,
      alunoAcompanhamento: rotaAcomp?.aluno ?? null,
      atraso,
    });

    // Se IA solicitou handoff
    if (aiResponse.action === 'handoff') {
      await handoffToHuman(
        conversation.id,
        contact.id,
        aiResponse.handoffReason
      );
      // O handoff deixa de ser uma linha numa fila que ninguém olha: vira
      // etapa do funil, visível na tabela do painel com o tempo parado.
      await moverFunil(() => funil.aoAbrirHandoff(contact, aiResponse.handoffReason));
    }

    // Envia resposta. Quando houve handoff, a mensagem leva junto a marca e
    // o motivo — é o que faz o briefing aparecer no ponto certo da conversa,
    // no painel e na transcrição.
    if (aiResponse.text) {
      await sendAndSave(
        phone,
        aiResponse.text,
        conversation.id,
        contact.id,
        aiResponse.action === 'handoff'
          ? { handoff: true, motivo_handoff: aiResponse.handoffReason }
          : {}
      );
    }
  } catch (err) {
    // A resposta existia e foi o ENVIO que falhou (sessão caída, Evolution
    // fora do ar). Vira handoff, e mais nada: a frase de desculpas lá embaixo
    // seria um segundo envio logo depois de um que falhou, pela mesma sessão
    // e para a mesma pessoa. Em 14/11/2026, com a sessão caindo, foi isso que
    // dobrou as tentativas: 38 em um minuto.
    if (err?.falhaDeEnvio) {
      logger.error(`[webhook] A resposta a ${phone} não saiu:`, err.message);
      const motivo = `A resposta da Leia não saiu pelo WhatsApp (${err?.message?.slice(0, 120) || 'erro desconhecido'}). ` +
        'O cliente escreveu e ficou sem resposta — retomar a conversa do ponto em que parou.';
      try {
        await handoffToHuman(conversation.id, contact.id, motivo);
        await moverFunil(() => funil.aoAbrirHandoff(contact, motivo));
      } catch (e2) {
        logger.error('[webhook] Falha ao registrar o handoff de emergência:', e2.message);
      }
      return;
    }

    logger.error(`[webhook] Erro no processamento IA para ${phone}:`, err);

    // Falha da IA vira HANDOFF, não só uma frase de espera.
    //
    // Antes o cliente lia "já vou te atender" e a conversa morria ali:
    // nenhum handoff era registrado, o funil não andava e ninguém ficava
    // sabendo. A promessa era pior do que o silêncio.
    //
    // Isso deixou de ser hipótese em 23/08/2026, quando o saldo da API da
    // Anthropic acabou: toda mensagem recebida caía aqui, e cada pessoa
    // recebia a promessa de um atendimento que não estava a caminho.
    const motivo = `Falha técnica no atendimento automático (${err?.message?.slice(0, 120) || 'erro desconhecido'}). ` +
      'O cliente escreveu e a IA não respondeu — retomar a conversa do ponto em que parou.';

    try {
      await handoffToHuman(conversation.id, contact.id, motivo);
      await moverFunil(() => funil.aoAbrirHandoff(contact, motivo));
    } catch (e2) {
      logger.error('[webhook] Falha ao registrar o handoff de emergência:', e2.message);
    }

    await sendAndSave(
      phone,
      'Opa, tive um probleminha técnico aqui 😅 Já passei sua mensagem para um consultor — ' +
      'ele te responde por aqui mesmo. Desculpa a demora!',
      conversation.id,
      contact.id
    );
  }
}

/**
 * Resolve a resposta à abertura da campanha, sem acordar o agente completo.
 *
 * A abertura pergunta se a pessoa quer conhecer a condição. Só isso. Ler
 * "sim" com o prompt de vendas inteiro custaria ~48.000 tokens de prefixo
 * para interpretar três letras — e a campanha é justamente onde o volume
 * multiplica esse custo.
 *
 * Três saídas:
 *   sim   → manda a oferta (com o link de checkout da pessoa) e encerra o turno
 *   não   → agradece, encerra, marca no funil. SEM handoff: 47 recusas
 *           virariam 47 pendências numa fila que já tem gente esperando.
 *   outro → devolve false e o agente completo assume, como sempre
 *
 * @returns {Promise<boolean>} true se o turno já foi resolvido aqui.
 */
async function tratarConsentimentoDeCampanha({ phone, contact, conversation, content }) {
  let alvo;
  try {
    alvo = await campanhas.alvoAguardandoConsentimento(phone);
  } catch (err) {
    logger.warn('[webhook] Não consegui ler o alvo de campanha:', err.message);
    return false;
  }
  if (!alvo) return false;

  const decisao = campanhas.lerConsentimento(content);
  logger.info(`[webhook] Campanha "${alvo.campanha?.slug}": ${phone} respondeu "${decisao}"`);

  if (decisao === 'outro') {
    // Foi além do sim/não. A partir daqui é conversa, e conversa é do
    // agente completo — inclusive as perguntas sobre a própria oferta.
    await campanhas.marcarEtapaConversa(alvo.id, 'conversando');
    return false;
  }

  if (decisao === 'nao') {
    await campanhas.marcarEtapaConversa(alvo.id, 'recusou');
    await sendAndSave(
      phone,
      'Sem problema, obrigada por responder 🙂\n\n' +
      'Qualquer dia que quiser saber como está a academia, é só me chamar por aqui.',
      conversation.id,
      contact.id,
      { campanha: alvo.campanha?.slug, decisao: 'recusou' },
    );
    await moverFunil(() => funil.aoReceberMensagem(contact));
    return true;
  }

  // Disse que sim: a oferta vai agora, no mesmo turno.
  try {
    const { text } = await aiAgent.gerarMensagemCampanha({
      alvo,
      oferta: alvo.campanha?.oferta,
      roteiro: alvo.campanha?.roteiro,
      etapa: 'oferta',
      // O que a academia decidiu que a pessoa precisa saber, e que o
      // gerador confere depois de escrever. Ver `pontosFaltando`.
      pontosObrigatorios: alvo.campanha?.metadata?.pontos_obrigatorios ?? [],
      conversationId: conversation.id,
    });

    if (!text) throw new Error('o gerador não produziu texto');

    await campanhas.marcarEtapaConversa(alvo.id, 'aceitou');
    await sendAndSave(phone, text, conversation.id, contact.id, {
      campanha: alvo.campanha?.slug, decisao: 'aceitou',
    });
    return true;
  } catch (err) {
    // Se a oferta não pôde ser gerada, NÃO se responde qualquer coisa: a
    // pessoa acabou de dizer que quer ouvir. Deixa o agente completo
    // assumir, que é quem sabe conduzir sem o texto pronto.
    logger.error('[webhook] Falha ao gerar a oferta da campanha:', err.message);
    await campanhas.marcarEtapaConversa(alvo.id, 'conversando');
    return false;
  }
}

/**
 * Registra uma mensagem que saiu do NOSSO número.
 *
 * A Evolution devolve pelo webhook tudo o que sai da instância, inclusive o que
 * a própria Leia acabou de enviar. O caso que interessa aqui é o outro: o
 * **consultor humano respondendo direto do WhatsApp**, no aparelho. Até
 * 20/08/2026 essas mensagens eram descartadas, e o histórico ficava com o
 * cliente falando e ninguém respondendo — o que falseava a análise das conversas
 * e impediria o agente de retomar uma conversa que passou por um humano sem
 * repetir o que já foi combinado.
 *
 * Não roda a IA: mensagem nossa não pede resposta nossa. Mas áudio é
 * transcrito, no fim da função — o consultor fecha preço e horário por
 * áudio, e sem o texto a Leia retoma a conversa sem saber o que ele
 * prometeu.
 *
 * **Como distinguir do eco.** Duas checagens, porque uma só não basta:
 *
 * 1. `evolution_msg_id` — o envio da Leia grava esse id na hora. Se já existe,
 *    este webhook é o eco do nosso próprio disparo.
 * 2. Mesmo conteúdo, mesmo contato, nos últimos 30 segundos. Cobre dois casos
 *    que a primeira não pega: a corrida entre o webhook chegar e o `sendAndSave`
 *    terminar de gravar, e o envio em que a Evolution não devolveu `key.id`
 *    (aí a mensagem da Leia foi gravada com `evolution_msg_id` nulo).
 */
async function registrarMensagemDeSaida({ phone, content, contentType, evolutionMsgId }) {
  // Para quem recebe os avisos do painel gerencial, o que sai do número é
  // o próprio aviso (gravado por `gerencia.js`) — e lido aqui como
  // "consultor escrevendo do aparelho", abriria um lead para o gerente.
  if (await gerencia.ehDestinatario(phone).catch(() => false)) return;

  const contact = await getOrCreateContact(phone);
  const conversation = await getOrCreateConversation(contact.id);

  if (evolutionMsgId) {
    const { data: mesmoId } = await supabase
      .from('wa_messages')
      .select('id')
      .eq('evolution_msg_id', evolutionMsgId)
      .limit(1);

    if (mesmoId?.length) {
      logger.debug('[webhook] Eco do nosso próprio envio (id já registrado)');
      return;
    }
  }

  // A ponte do acompanhamento grava antes de enviar, e o eco pode chegar
  // antes de a linha ganhar o id — áudio e mídia não passam pela checagem
  // por texto abaixo. Sem isto, o repasse do professor viraria "consultor
  // escrevendo do aparelho" e calaria a Leia daquele aluno.
  if (await ponteAcompanhamento.ehEcoDaPonte(contact.id).catch(() => false)) {
    logger.debug('[webhook] Eco de envio da ponte do acompanhamento');
    return;
  }

  // 3ª checagem: a fila mandou isto?
  //
  // As duas de cima só enxergam o que JÁ foi gravado, e o
  // `queue-processor` grava DEPOIS de enviar — são três idas ao banco entre
  // o envio e o registro. O eco da Evolution é local e chega no meio desse
  // intervalo com frequência.
  //
  // Antes isso só movia o funil para `com_consultor` indevidamente. Agora
  // que escrever do aparelho CALA a Leia, o mesmo erro silenciaria o
  // atendimento justamente para quem acabou de receber a campanha — e a
  // pessoa responderia "sim" para o vazio.
  //
  // A fila é a fonte certa aqui: ela tem a linha desde antes do envio.
  const desdeFila = new Date(Date.now() - 5 * 60_000).toISOString();
  const { data: daFila } = await supabase
    .from('wa_message_queue')
    .select('id, source_app')
    .eq('phone', normalizePhone(phone))
    .eq('content', content)
    .in('status', ['processing', 'sent'])
    .gte('scheduled_for', desdeFila)
    .limit(1);

  if (daFila?.length) {
    logger.debug(`[webhook] Eco de envio da fila (${daFila[0].source_app}) — ignorado`);
    return;
  }

  // A comparação por texto não vale para áudio: o conteúdo é sempre a mesma
  // string `[áudio]`, então ela não distingue um recado do outro — dois
  // áudios do consultor em menos de 30 segundos viravam um só no histórico.
  // E não protege de nada aqui: a Leia só manda texto (`sendText`), e o
  // áudio que sai pela fila é pego pelo `evolution_msg_id`.
  if (contentType !== 'audio') {
    const desde = new Date(Date.now() - 30_000).toISOString();
    const { data: mesmoTexto } = await supabase
      .from('wa_messages')
      .select('id')
      .eq('contact_id', contact.id)
      .eq('direction', 'outbound')
      .eq('content', content)
      .gte('created_at', desde)
      .limit(1);

    if (mesmoTexto?.length) {
      logger.debug('[webhook] Eco do nosso próprio envio (mesmo texto agora há pouco)');
      return;
    }
  }

  const salva = await saveMessage({
    conversationId: conversation.id,
    contactId: contact.id,
    direction: 'outbound',
    content,
    contentType,
    sentBy: 'human:whatsapp',
    evolutionMsgId: evolutionMsgId || null,
    status: 'sent',
  });

  // Consultor digitando no aparelho é o sinal mais confiável de que ele
  // assumiu o atendimento — mais do que qualquer botão no painel, que ele
  // pode nunca clicar.
  //
  // E por isso a Leia CALA. Até 25/08/2026 isto movia só a etapa do funil e
  // deixava `wa_conversations.status` como estava, então a conversa
  // continuava valendo como automática: o consultor escrevia do aparelho, o
  // cliente respondia, e a Leia respondia junto.
  //
  // Aconteceu com a Gisleide nesse dia. A consultora abriu a conversa às
  // 12h19 pelo aparelho, o cliente respondeu às 12h39, e a Leia entrou no
  // mesmo minuto se apresentando do zero — no meio de um assunto que já
  // estava em andamento e sobre o qual ela não sabia nada. Só parou às
  // 12h42, quando a consultora usou o painel.
  //
  // Vale para conversa que o consultor INICIA, que é o caso que o handoff
  // não cobre: não existe handoff, porque nunca houve atendimento
  // automático ali. Para voltar a automática, o caminho é o mesmo de sempre
  // — o botão de reativar, no painel.
  if (conversation.status !== 'human') {
    await supabase
      .from('wa_conversations')
      .update({ status: 'human', ai_enabled: false })
      .eq('id', conversation.id);

    logger.info(
      `[webhook] Consultor escreveu do aparelho para ${phone} — conversa ${conversation.id} ` +
      'passou para modo humano, a IA não responde até alguém reativar'
    );
  }

  await moverFunil(() => funil.aoConsultorAssumir(contact, { via: 'whatsapp' }));

  logger.info(`[webhook] 👤 consultor → ${phone}: ${content.slice(0, 80)}`);

  // Áudio do consultor: transcreve DEPOIS de tudo, e nunca antes.
  //
  // O que o consultor grava é metade do combinado — preço fechado, horário,
  // promessa de retorno. Sem transcrever, o histórico guarda `[áudio]`, e a
  // Leia retoma a conversa sem saber o que foi prometido. É o mesmo motivo
  // que faz o áudio do cliente ser transcrito lá em cima.
  //
  // Fica por último porque calar a Leia é urgente e a transcrição não é: a
  // Groq pode levar até `TRANSCRICAO_TIMEOUT_MS` (25s), e segurar o modo
  // humano por esse tempo é exatamente o buraco em que o cliente responde e
  // a Leia fala por cima do consultor. Gravar primeiro também deixa a
  // mensagem aparecer na hora no painel; o texto entra segundos depois.
  if (contentType === 'audio' && salva?.id) {
    const texto = await transcreverAudio(salva.evolution_msg_id || evolutionMsgId);
    if (!texto) return; // Falhou: fica `[áudio]`, como era antes. Ninguém a avisar — a mensagem é nossa.

    await supabase
      .from('wa_messages')
      .update({
        content: `[áudio] ${texto}`,
        metadata: { ...(salva.metadata || {}), transcrito: true },
      })
      .eq('id', salva.id);

    logger.info(`[webhook] 🎙 consultor → ${phone}: ${texto.slice(0, 100)}`);
  }
}

/**
 * Envia texto e salva no histórico.
 *
 * `metadata` existe para a mensagem de despedida do handoff poder carregar
 * a marca `handoff` e o motivo. Sem isso o WhatsApp ficava sem o rastro que
 * a página de teste sempre teve, e a diferença aparecia em dois lugares: o
 * painel não mostrava o briefing na conversa, e a transcrição do
 * `exportar-conversas.js` contava o handoff no cabeçalho sem marcar em que
 * ponto da conversa ele aconteceu.
 */
async function sendAndSave(phone, text, conversationId, contactId, metadata = {}, sentBy = 'bot') {
  let result;
  try {
    result = await sendText(phone, text);
  } catch (err) {
    // Quem chamou precisa distinguir "não consegui enviar" de qualquer
    // outra falha do turno. Ver o `catch` de `responderTurno`.
    err.falhaDeEnvio = true;
    throw err;
  }

  await saveMessage({
    conversationId,
    contactId,
    direction: 'outbound',
    content: text,
    contentType: 'text',
    sentBy,
    evolutionMsgId: result?.key?.id || null,
    status: 'sent',
    metadata,
  });
}

/**
 * Processa atualização de status de mensagem (delivered, read).
 */
async function handleMessageStatus(event) {
  const data = event.data || event;
  const key = data.key || {};
  const status = data.status || data.update?.status;
  const evolutionMsgId = key.id;

  if (!evolutionMsgId || !status) return;

  // Mapeia status da Evolution para nosso enum
  const statusMap = {
    SERVER_ACK: 'sent',
    DELIVERY_ACK: 'delivered',
    READ: 'read',
    PLAYED: 'read',
  };

  const ourStatus = statusMap[status];
  if (!ourStatus) return;

  await supabase
    .from('wa_messages')
    .update({ status: ourStatus })
    .eq('evolution_msg_id', evolutionMsgId);
}

/**
 * Processa atualização de status da conexão.
 */
function handleConnectionUpdate(event) {
  const data = event.data || event;
  const state = data.state || data.status;
  logger.info(`[webhook] 📡 Status da conexão: ${state}`);
  if (state) conexaoAvisada = state;

  // Queda sem volta (401 `device_removed`: a Meta restringindo) abre o
  // recomeço; a reconexão dá a partida na rampa. Ver `recomeco.js`.
  recomeco.aoMudarConexao({ estado: state, codigo: data.statusReason }).catch(err =>
    logger.warn(`[webhook] Registro do recomeço falhou: ${err.message}`));
}

export default router;
