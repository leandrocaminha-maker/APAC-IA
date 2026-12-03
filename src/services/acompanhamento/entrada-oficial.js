/**
 * src/services/acompanhamento/entrada-oficial.js
 * O que CHEGA ao número oficial (11 98222-6548, Cloud API) — 28/11/2026.
 *
 * `/webhook/meta` só escrevia no log. Agora a mensagem recebida é gravada na
 * conversa do contato (`wa_messages`, `metadata.canal = 'oficial'`: é ela que
 * abre a janela de 24 h) e tratada aqui. Este número é do ACOMPANHAMENTO e
 * da EQUIPE: não há funil, Leia de vendas nem campanha — isso segue no
 * número principal.
 *
 *   toque no botão / resposta entrega o que estava retido (`canal.js`)
 *
 *   quem é da casa            as mesmas portas do número principal: o
 *                             retorno da aula, o EQUIPE <código>, o 1/2/3 do
 *                             briefing e a ponte com o aluno (citando)
 *
 *   SAIR                      suprime o número e encerra o acompanhamento
 *   ATIVAR <código>, PAUSAR   as portas de `ativacao.js`, respondendo por aqui
 *   aluno com ponte aberta    a mensagem vai ao professor
 *   texto ou áudio de quem    a Leia do acompanhamento responde, depois de
 *   tem inscrição             esperar os balões seguintes
 *   qualquer outra pessoa     um aviso fixo com o número de atendimento, no
 *                             máximo uma vez por dia
 *
 * Os avisos de STATUS marcam a mensagem que falhou; entrega e leitura seguem
 * só no log, onde também está a categoria que a Meta cobrou.
 */
import { config } from '../../config.js';
import { logger } from '../../lib/logger.js';
import { supabase } from '../../lib/supabase.js';
import { getOrCreateConversation, handoffToHuman, saveMessage } from '../contacts.js';
import { campanhas } from '../campanhas.js';
import { whatsappOficial } from '../whatsapp-oficial.js';
import { transcreverAudio } from '../transcricao.js';
import { SENT_BY_GERENCIA, ehDestinatario } from '../gerencia.js';
import * as retornoAula from '../retorno-aula.js';
import * as ativacao from './ativacao.js';
import * as leia from './leia.js';
import * as equipe from './equipe.js';
import * as ponte from './ponte.js';
import * as trocaTreino from './troca-treino.js';
import { equipeAtivada } from './encaminhamentos.js';
import { lerComandoEquipe, mesmoNumero } from './comandos.js';
import { SENT_BY_LEIA, ehPedidoDePausa } from './conversa.js';
import { SENT_BY_PONTE, textoDeEspera } from './ponte-regras.js';
import { contatoDoNumero, descartarRetidos, recuperarRecusada, responderNoOficial, soltarRetidos } from './canal.js';
import {
  CANAL_OFICIAL, JANELA_DA_AVALIACAO_MS, avaliacaoVaiAConsultora, ehSaudacao, ehToqueDeLiberar, ehToqueQueSoConfirma, grafiasDoNumero, janelaAberta,
} from './canal-regras.js';
import { funil } from '../funil.js';

const ESPERA_DOS_BALOES_MS = 12_000;
const DIA_MS = 86_400_000;

/** O nome com que o número se apresenta no cartão de contato. */
export const NOME_DO_CONTATO = 'AP Academia · Acompanhamento';

export const TEXTOS = {
  saida: 'Prontinho, não te mando mais mensagem por aqui 👍',
  audio: 'Não consegui ouvir esse áudio 🙁 Me manda por texto?',
  vencido: 'Essa mensagem já passou do prazo, mas tá tudo certo: a próxima chega por aqui.',
  falhaDoRetido: 'Não consegui te enviar agora. Tenta de novo daqui a pouco, por favor.',
  /** A quem escreve a este número sem ser do acompanhamento. */
  foraDoAcompanhamento: (numero) => 'Oi! Este é o número dos avisos da AP Academia. ' +
    `Pra falar com a nossa equipe, chama no ${numero}: https://wa.me/${paraLink(numero)}`,
  /** A quem recebeu aviso da avaliação e escreveu: a consultora responde pelo número de atendimento. */
  avaliacaoComAConsultora: (numero) => 'Recebi sua mensagem! Passei para a nossa equipe, ' +
    `que te responde pelo número de atendimento, o ${numero}.`,
  /** O "Oi" do cartão do balcão, de quem não está no acompanhamento. */
  numeroSalvo: 'Oi! Tudo certo por aqui 👍 É por este número que chegam as orientações da sua avaliação física na AP Academia. ' +
    'Fica de olho: elas chegam antes da avaliação.',
};

/** O aviso da avaliação mais recente enviado a este número, nos últimos dias, ou null. */
async function avisoDaAvaliacaoRecente(phone, agora = new Date()) {
  const desde = new Date(agora.getTime() - JANELA_DA_AVALIACAO_MS).toISOString();
  const { data, error } = await supabase.from('aval_avisos')
    .select('id_member, nome, etapa, sessao_em, professor')
    .in('phone', grafiasDoNumero(phone)).eq('status', 'enviado').gte('enviado_em', desde)
    .order('enviado_em', { ascending: false }).limit(1).maybeSingle();
  if (error) { logger.warn('[oficial] Aviso da avaliação não lido:', error.message); return null; }
  return data ?? null;
}

const ETAPA_DA_AVALIACAO = { venda: 'pós-venda', vespera: 'véspera' };

/** A mensagem vira atendimento da consultora: handoff, etapa do funil e um aviso curto ao aluno. */
async function levarAvaliacaoAConsultora({ contato, conversa, texto, aviso, responder }) {
  const quando = aviso.sessao_em
    ? `, avaliação em ${new Date(aviso.sessao_em).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })}` +
      (aviso.professor ? ` com ${aviso.professor}` : '')
    : '';
  const motivo = `[avaliação] ${aviso.nome ?? contato.name ?? ''} (membro ${aviso.id_member}) respondeu no número oficial ` +
    `ao aviso de ${ETAPA_DA_AVALIACAO[aviso.etapa] ?? aviso.etapa}${quando}: "${texto.slice(0, 300)}". ` +
    'Responder pelo número de atendimento.';
  await handoffToHuman(conversa.id, contato.id, motivo);
  await funil.aoAbrirHandoff(contato, motivo).catch(err => logger.warn('[oficial] Funil do handoff:', err.message));
  logger.info(`[oficial] Resposta à avaliação levada à consultora: membro ${aviso.id_member}`);
  await responder(TEXTOS.avaliacaoComAConsultora(config.whatsapp.numeroPrincipal), 'bot', { handoff: true, motivo_handoff: motivo });
}

function paraLink(numero) {
  const d = String(numero ?? '').replace(/\D/g, '');
  return d.length === 10 || d.length === 11 ? `55${d}` : d;
}

async function ehDaCasa(contato, phone) {
  if (contato.tipo_contato === 'equipe') return true;
  if (await ehDestinatario(phone).catch(() => false)) return true;
  return (await equipeAtivada()).some(m => mesmoNumero(m.phone, phone));
}

const avisados = new Map(); // phone -> instante do último aviso fixo
function podeAvisar(phone) {
  const ultimo = avisados.get(phone) ?? 0;
  if (Date.now() - ultimo < DIA_MS) return false;
  avisados.set(phone, Date.now());
  return true;
}

// ── a vez da Leia: espera os balões seguintes, como no número principal ────

const esperando = new Map(); // phone -> { contato, conversa, textos, ids, relogio }

function agendarLeia({ phone, contato, conversa, texto, id }) {
  const atual = esperando.get(phone) ?? { contato, conversa, textos: [], ids: [] };
  clearTimeout(atual.relogio);
  atual.textos.push(texto);
  if (id) atual.ids.push(id);
  atual.relogio = setTimeout(() => {
    esperando.delete(phone);
    responderComALeia({ phone, ...atual }).catch(err =>
      logger.error(`[oficial] A Leia do acompanhamento falhou com ${phone}: ${err.message}`));
  }, ESPERA_DOS_BALOES_MS);
  esperando.set(phone, atual);
}

async function responderComALeia({ phone, contato, conversa, textos, ids }) {
  const rota = await leia.caminhoDoContato({ phone, contactId: contato.id });
  if (!rota?.ficha) return;
  const r = await leia.responderNoAcompanhamento({
    phone, contact: contato, conversation: conversa, content: textos.join('\n'), savedIds: ids, rota,
  });
  if (r.handoff) await handoffToHuman(conversa.id, contato.id, `[acompanhamento] ${r.handoff.motivo ?? ''}`);
  if (r.text) {
    await responderNoOficial({
      phone, texto: r.text, sentBy: SENT_BY_LEIA,
      metadata: { acompanhamento: r.detalhes, ...(r.handoff ? { handoff: true, motivo_handoff: r.handoff.motivo } : {}) },
    });
  }
}

// ── a mensagem recebida ────────────────────────────────────────────────────

/** As portas da equipe, as mesmas do número principal (`webhook.js`). */
async function tratarDaCasa({ phone, contato, conversa, texto, tipo, key, citada, salva, responder }) {
  if (ehToqueDeLiberar(texto) || ehToqueQueSoConfirma(texto) || /^recebi\b/i.test(texto.trim())) return;
  try {
    if (await retornoAula.tratarMensagemDaEquipe({
      phone, contact: contato, conversation: conversa, content: texto, citada, mensagemId: salva?.id ?? null,
      responder: (t) => responder(t, SENT_BY_GERENCIA, { gerencia: true, retorno_aula: true }),
    })) return;
  } catch (err) {
    logger.error('[oficial] Retorno da aula falhou — segue a porta da equipe:', err.message);
  }
  try {
    await equipe.tratarMensagemDaEquipe({
      phone, contact: contato, content: texto, tipo, key, citada,
      responder: (t) => responder(t, 'bot', { acompanhamento: 'equipe' }),
    });
  } catch (err) {
    logger.error('[oficial] Porta da equipe falhou:', err.message);
  }
}

/** Trata uma mensagem lida por `lerAviso`. Nunca lança. */
export async function tratarMensagem(item) {
  try {
    const { data: repetida } = await supabase.from('wa_messages').select('id').eq('evolution_msg_id', item.id).limit(1).maybeSingle();
    if (repetida) return; // a Meta reentrega o que demorou a receber 200

    const contato = await contatoDoNumero(item.de, item.nome);
    const phone = contato.phone ?? item.de;
    const conversa = await getOrCreateConversation(contato.id);
    const toque = item.formato === 'button' || item.formato === 'interactive';
    // O tipo como chegou: a ponte repassa o áudio como áudio.
    const tipo = toque ? 'text' : item.formato;
    let texto = item.conteudo || `[${item.formato}]`;
    const salva = await saveMessage({
      conversationId: conversa.id, contactId: contato.id, direction: 'inbound', content: texto, contentType: tipo,
      sentBy: 'client', evolutionMsgId: item.id, status: 'delivered',
      metadata: {
        canal: CANAL_OFICIAL, pushName: item.nome,
        ...(item.midiaId ? { midia_id: item.midiaId } : {}),
        ...(item.respondeA ? { citada: item.respondeA } : {}),
        ...(item.em ? { enviada_em: item.em } : {}),
      },
    });
    const responder = (t, sentBy = 'bot', metadata = {}) => responderNoOficial({ phone, texto: t, sentBy, metadata });
    const key = { remoteJid: `${phone}@s.whatsapp.net`, id: item.id };
    const daCasa = await ehDaCasa(contato, phone) || lerComandoEquipe(texto) !== null;

    // Áudio: transcreve e segue como texto, como no número principal.
    let semTranscricao = false;
    if (tipo === 'audio') {
      const transcrito = await transcreverAudio(item.id).catch(() => null);
      if (transcrito) {
        texto = `[áudio] ${transcrito}`;
        if (salva?.id) await supabase.from('wa_messages').update({ content: texto, metadata: { ...(salva.metadata ?? {}), transcrito: true } }).eq('id', salva.id);
      } else {
        semTranscricao = true;
      }
    }

    if (!daCasa && campanhas.ehPedidoDeSaida(texto)) {
      await campanhas.suprimir(phone, { motivo: 'pediu_para_sair', origem: 'whatsapp', detalhe: texto });
      await ativacao.encerrarPorSaida(phone);
      await descartarRetidos(phone); // o que esperava não sai mais
      await responder(TEXTOS.saida, 'bot', { opt_out: true });
      return;
    }

    // O que esperava o toque sai agora — o toque no botão ou qualquer
    // resposta. Quem pede pausa não recebe o que esperava.
    let liberado = null;
    if (!daCasa && ehPedidoDePausa(texto)) {
      await descartarRetidos(phone);
    } else if (tipo !== 'reaction' && janelaAberta(item.em ?? new Date())) {
      // Toque que a Meta entregou com mais de 24 h não abre a janela: soltar seria perder.
      try {
        liberado = await soltarRetidos(phone);
      } catch (err) {
        logger.error(`[oficial] Retidos de ${phone} não saíram: ${err.message}`);
        await responder(TEXTOS.falhaDoRetido).catch(() => {});
        return;
      }
    }

    if (daCasa) {
      await tratarDaCasa({ phone, contato, conversa, texto, tipo, key, citada: item.respondeA ?? null, salva, responder });
      return;
    }

    const porta = (t, sentBy = 'bot') => responder(t, sentBy, { acompanhamento: 'ativacao' });
    if (await ativacao.tratarAtivacao({
      phone, contact: contato, content: texto, responder: porta, peloOficial: true,
      // O cartão do número, para salvar com um toque (pedido do responsável em 28/11/2026).
      aoAtivar: () => whatsappOficial.enviarContato(phone, { nome: NOME_DO_CONTATO, numero: config.whatsapp.numeroAcompanhamento })
        .catch(err => logger.warn('[oficial] Cartão de contato não saiu:', err.message)),
    })) return;
    if (await ativacao.tratarPausa({ phone, content: texto, responder: porta })) return;

    // A troca de treino (024): quem recebeu a oferta do encontro e respondeu.
    // "Sim" marca; outra coisa vai ao professor. Antes dos toques que só
    // confirmam: "Combinado" digitado aqui é um sim. O toque que só pede o
    // conteúdo retido não é resposta.
    if (['text', 'audio'].includes(tipo) && !semTranscricao && !ehToqueDeLiberar(texto)) {
      try {
        if (await trocaTreino.tratarResposta({ phone, texto: texto.replace(/^\[áudio\]\s*/, ''), responder })) return;
      } catch (err) {
        logger.error(`[oficial] Troca de treino falhou com ${phone}: ${err.message}`);
      }
    }

    if (liberado && !liberado.entregues && liberado.vencidos && ehToqueDeLiberar(texto)) { await responder(TEXTOS.vencido); return; }
    if (ehToqueDeLiberar(texto) || ehToqueQueSoConfirma(texto)) return;

    const inscricao = await ativacao.inscricaoDoNumero(phone);
    if (!inscricao || inscricao.status === 'pendente') {
      // Quem recebeu aviso da avaliação e escreveu algo além de "pode mandar"
      // fala com a consultora (01/12/2026), não com o aviso fixo.
      const aviso = await avisoDaAvaliacaoRecente(phone);
      if (aviso && avaliacaoVaiAConsultora({
        texto, liberouAgora: !!liberado?.entregues, avisoRecente: true, conversaHumana: conversa.status === 'human',
      })) {
        await levarAvaliacaoAConsultora({ contato, conversa, texto, aviso, responder });
        return;
      }
      // Já com a consultora: fica gravado na conversa, sem o aviso fixo.
      if (aviso && conversa.status === 'human') return;
      // O "Oi" do cartão do balcão: o número foi salvo, e a resposta diz para que ele serve.
      if (ehSaudacao(texto)) {
        if (!liberado?.entregues && podeAvisar(phone)) await responder(TEXTOS.numeroSalvo, 'bot', { cartao_balcao: true });
        return;
      }
      // Quem só recebeu o que esperava (o link da avaliação) não precisa do aviso fixo.
      if (!liberado?.entregues && podeAvisar(phone)) await responder(TEXTOS.foraDoAcompanhamento(config.whatsapp.numeroPrincipal));
      return;
    }

    // A ponte: com um professor conversando com este aluno, a mensagem vai a ele.
    let pontePedeLeia = false;
    try {
      const r = await ponte.doAluno({ phone, contact: contato, content: texto, tipo, key, citada: item.respondeA ?? null, savedMessage: salva });
      if (r.tratada) {
        if (!r.espera) return;
        const rota = r.espera.teste ? null : await leia.caminhoDoContato({ phone, contactId: contato.id }).catch(() => null);
        if (rota?.caminho !== 'acompanhamento') {
          if (r.espera.primeira) await responder(textoDeEspera(r.espera.professor, r.espera.situacao), SENT_BY_PONTE, { ponte: 'espera' });
          return;
        }
        pontePedeLeia = true;
      }
    } catch (err) {
      logger.error('[oficial] Ponte falhou — a mensagem segue para a Leia:', err.message);
    }

    if (semTranscricao) { if (!pontePedeLeia) await responder(TEXTOS.audio); return; }
    if (!['text', 'audio'].includes(tipo)) return; // imagem, figurinha, reação: fica gravado
    if (conversa.status === 'human') return; // um consultor está na conversa

    agendarLeia({ phone, contato, conversa, texto, id: salva?.id ?? null });
  } catch (err) {
    logger.error(`[oficial] Mensagem de ${item.de} não tratada: ${err.message}`);
  }
}

/** O envio que a Meta recusou depois de aceitar: a mensagem gravada passa a `failed`. Nunca lança. */
export async function tratarStatus(item) {
  if (item.status !== 'failed' || !item.id) return;
  try {
    let msg = null;
    // A falha pode chegar antes de quem enviou gravar a mensagem.
    for (let i = 0; i < 4 && !msg; i++) {
      if (i) await new Promise(r => setTimeout(r, 2000));
      const { data } = await supabase.from('wa_messages').select('id, metadata, content, content_type, sent_by, evolution_msg_id')
        .eq('evolution_msg_id', item.id).eq('direction', 'outbound').limit(1).maybeSingle();
      msg = data;
    }
    if (!msg) return;
    if (Number(item.erro?.codigo) === 131047) {
      try {
        if (await recuperarRecusada(msg, item.para)) return;
      } catch (err) {
        logger.error(`[oficial] Recusada não recuperada (${item.para}): ${err.message}`);
      }
    }
    await supabase.from('wa_messages').update({
      status: 'failed', metadata: { ...(msg.metadata ?? {}), falha_meta: item.erro ?? null },
    }).eq('id', msg.id);
  } catch (err) {
    logger.warn('[oficial] Falha de envio não gravada:', err.message);
  }
}
