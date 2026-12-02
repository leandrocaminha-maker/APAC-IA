/**
 * src/workers/followup-worker.js
 * Envia os follow-ups de venda que venceram.
 *
 * O agente só roda quando chega mensagem — é um `messages.create` por
 * mensagem recebida. Consequência: **quem some, some em silêncio**, e
 * nenhuma regra de prompt recupera essa conversa, porque não existe turno
 * em que o modelo possa agir. Este worker é o turno que faltava.
 *
 * Cada envio segue três passos que não podem trocar de ordem:
 *
 *   1. **Reconferir o mundo.** O lead pode ter convertido, sido perdido ou
 *      respondido desde que o follow-up foi agendado. Mandar assim mesmo é
 *      o erro mais visível que um follow-up automático comete.
 *   2. **Ler o fato que o EVO avisou** quando o assunto depende dele —
 *      hoje, se a pessoa compareceu à aula. Sem consulta: o aviso chega
 *      de madrugada pela automação do CRM e já está no razão do lead.
 *   3. **Gerar o texto na hora**, com esse contexto, em vez de disparar
 *      uma frase guardada.
 */
import { config } from '../config.js';
import { logger } from '../lib/logger.js';
import { supabase, lerTodas } from '../lib/supabase.js';
import { followup } from '../services/followup.js';
import { controle } from '../services/controle.js';
import { aiAgent } from '../services/ai-agent.js';
import { funil } from '../services/funil.js';
import { saveMessage } from '../services/contacts.js';
import { sendText, telefoneValido, numeroExiste } from '../services/evolution.js';
import { limiteEnvio } from '../services/limite-envio.js';
import { conexaoWhatsapp } from '../services/whatsapp-monitor.js';
import { evoSync } from '../services/evo-sync.js';
import { temAulaPorVir } from '../services/aula-regras.js';
import {
  retornoDaAula, presencaDoRetorno, trechoParaFollowup, notaParaConsultor,
} from '../services/retorno-aula-regras.js';
import { esperar } from '../lib/ritmo.js';

let rodando = false;

/** Etapas em que um follow-up de venda deixou de fazer sentido. */
const ETAPAS_MORTAS = new Set(['ganho', 'perdido', 'finalizado']);

/**
 * A pessoa foi à aula? Responde pelo que já foi gravado no lead.
 *
 *  - `presente`: o evento `experimental_realizada` — do aviso da automação
 *    do CRM do EVO, de madrugada, ou da presença lançada na aula finalizada
 *    (`registrarPresencaVista`, em evo-sync.js).
 *  - `falta`: `experimental_status = 'faltou'` — falta vista na aula
 *    finalizada antes das 22h, ou falta justificada.
 *  - `desconhecida`: o resto. Falta vista depois das 22h é a da finalização
 *    automática da virada do dia, que o EVO dá a toda oportunidade (ela não
 *    passa pela catraca) — regra do responsável em 10/11/2026. "Você não
 *    veio" para quem veio não tem conserto, e a mensagem de `desconhecida`
 *    funciona nos dois casos.
 *
 * A margem de 6h antes da aula cobre aviso de aula que começou mais cedo do
 * que o horário anotado.
 */
async function presencaAvisada(lead, aula) {
  // A coordenação estava na aula: o que ela contou vale mais que a chamada
  // do EVO, nos dois sentidos (retorno-aula.js).
  const daCoordenacao = presencaDoRetorno(retornoDaAula(lead));
  if (daCoordenacao) {
    return { resultado: daCoordenacao, motivo: `${daCoordenacao === 'presente' ? 'presença' : 'falta'} confirmada pela coordenação` };
  }

  // Sem data da aula, só vale aviso dos últimos dois dias.
  const inicio = Number.isFinite(new Date(aula).getTime())
    ? new Date(aula).getTime() - 6 * 60 * 60 * 1000
    : Date.now() - 2 * 24 * 60 * 60 * 1000;
  const desde = new Date(inicio).toISOString();
  const { data, error } = await supabase
    .from('crm_lead_events')
    .select('id, occurred_at')
    .eq('lead_id', lead.id)
    .eq('type', 'experimental_realizada')
    .gte('occurred_at', desde)
    .limit(1);
  if (error) logger.warn(`[followup] Lead ${lead.id}: não deu para ler o aviso de presença: ${error.message}`);
  if (data?.length) return { resultado: 'presente', motivo: `presença registrada em ${data[0].occurred_at}` };
  if (lead.experimental_status === 'faltou') {
    return { resultado: 'falta', motivo: 'falta lançada na aula finalizada antes das 22h' };
  }
  return { resultado: 'desconhecida', motivo: 'aula não finalizada por ninguém até as 22h' };
}

/**
 * Trilhas que recebem follow-up de venda. Só uma.
 *
 * A varredura já não escolhe ninguém de fora dela, mas o worker confere de
 * novo na hora de enviar: entre o agendamento e o envio passam horas, e é
 * nesse intervalo que a Leia descobre que o "lead" é o fornecedor de
 * toalha. Segurar aqui é o que impede a linha já agendada de sair mesmo
 * assim.
 */
const TRILHA_DE_VENDA = 'lead';

// ──────────────────────────────────────────────
// A instrução que vai para a Leia
// ──────────────────────────────────────────────

/**
 * Monta a instrução interna que orienta a mensagem.
 *
 * Vai como turno de usuário marcado — e **não é gravada no histórico**.
 * Só a resposta gerada é salva. Assim a instrução orienta este turno sem
 * virar uma fala falsa do cliente nas conversas seguintes.
 */
function instrucao(tipo, { lead, presenca, contexto, retorno = null }) {
  const atividade = contexto?.atividade || lead.experimental_activity || 'a aula';
  const quando = contexto?.aula
    ? new Date(contexto.aula).toLocaleString('pt-BR', {
        timeZone: 'America/Sao_Paulo', weekday: 'long', day: '2-digit',
        month: '2-digit', hour: '2-digit', minute: '2-digit',
      })
    : null;

  // Contexto da régua do silêncio, gravado pela varredura no agendamento.
  const autoria = String(contexto?.ultima_fala_de || '').startsWith('human:')
    ? 'de um consultor da academia (o histórico acima mostra qual foi)'
    : 'sua';

  const cabeca =
    '[INSTRUÇÃO INTERNA DO SISTEMA — isto NÃO é mensagem do cliente. ' +
    'Escreva a próxima mensagem que VOCÊ vai enviar, começando a conversa. ' +
    'Não cumprimente como se fosse o primeiro contato: vocês já se falaram, ' +
    'e o histórico acima é a conversa de vocês.]\n\n';

  const roteiros = {
    ae_lembrete_24h:
      `Lembre a pessoa da aula experimental de ${atividade}${quando ? `, ${quando}` : ''}. ` +
      'Objetivo: confirmar que ela vem, e reforçar em uma linha o que ela ganha indo. ' +
      'Peça uma confirmação simples. Diga o que levar. Curto — duas ou três linhas.',

    ae_pos_aula_presente:
      `Ela FOI à aula de ${atividade}${quando ? ` (${quando})` : ''}. Pergunte como foi, de forma genuína e específica ` +
      '— não "o que achou?" genérico. Puxe o que ela te contou antes sobre o objetivo dela ' +
      'e conecte com a experiência. Objetivo desta mensagem: colher a impressão, não fechar venda. ' +
      'Uma pergunta só.',

    ae_pos_aula_falta:
      `Ela NÃO compareceu à aula de ${atividade}${quando ? ` (${quando})` : ''}. ` +
      'NÃO cobre e NÃO faça a pessoa se justificar. Trate como algo normal que acontece. ' +
      'Ofereça remarcar, sem pressão, e pergunte que horário seria melhor para ela. ' +
      'Curto e leve.',

    ae_pos_aula_desconhecida:
      `A aula de ${atividade}${quando ? ` (${quando})` : ''} já passou, mas o sistema não registrou a presença — ` +
      'você NÃO sabe se ela foi. **Não afirme nem sugira que ela faltou.** ' +
      'Pergunte de forma aberta se ela conseguiu vir, de um jeito que funcione nas duas respostas.',

    sondagem_1:
      'Retomada de venda. A pessoa passou pela experiência e ainda não fechou. ' +
      'NÃO reapresente planos e NÃO repita valores que ela já ouviu. ' +
      'A pergunta é outra: **o que falta para ela decidir?** Se ficou algo combinado com o ' +
      'consultor, retome esse ponto pelo nome. Ofereça-se para resolver a dúvida concreta ' +
      'que estiver no caminho. Uma pergunta, tom de quem quer ajudar a decidir, não de quem cobra.',

    // A régua do silêncio. Diferença essencial para a sondagem: aqui a
    // pessoa pode NUNCA ter pisado na academia, e o roteiro não pode supor
    // experiência nenhuma. O que ela tem é o histórico — e é de lá que sai
    // o assunto a retomar.
    //
    // É a retomada única, e sai em menos de 24 h da última mensagem dela
    // (16/11/2026). Os roteiros de segunda tentativa, que se despediam
    // ("tudo bem se não for o momento"), saíram: quem não responde a esta
    // vai para o consultor, e a mensagem não pode soar como despedida.
    silencio_1:
      `A conversa parou há menos de um dia. A última mensagem foi ${autoria}, ` +
      'e a pessoa não respondeu. **Não comente o silêncio** — nada de "vi que você sumiu", ' +
      '"ainda está aí?" ou "não tive retorno". Isso cobra, e quem sumiu não deve nada a você.\n' +
      'Retome o ASSUNTO onde ele parou, pelo nome: o que ela disse que queria, a dúvida que ' +
      'ficou aberta, o que ficou de ser confirmado. O histórico acima tem isso — use o que ' +
      'está lá e não invente o que não está.\n' +
      'Uma pergunta só, fácil de responder, sobre o próximo passo concreto. Duas ou três linhas. ' +
      'Não se despeça nem diga que é a última mensagem.',
  };

  const chave = tipo === 'ae_pos_aula'
    ? (presenca === 'presente' ? 'ae_pos_aula_presente'
      : presenca === 'falta' ? 'ae_pos_aula_falta'
      : presenca === 'falta_justificada' ? 'ae_pos_aula_falta'
      : 'ae_pos_aula_desconhecida')
    : tipo;

  // O que a coordenação contou da aula entra na conversa de depois dela e
  // na sondagem — é o que diz se a Leia comemora, sonda a ressalva ou pisa
  // devagar. O lembrete é de antes da aula, e a régua de silêncio é de quem
  // pode nem ter vindo.
  const comRetorno = tipo === 'ae_pos_aula' || tipo.startsWith('sondagem');
  return cabeca + (roteiros[chave] || roteiros.sondagem_1) + (comRetorno ? trechoParaFollowup(retorno) : '');
}

/**
 * Resumo para o consultor, com sugestão do que fazer.
 *
 * Não abre handoff nem pausa a Leia de propósito: o lead segue em conversa
 * automática, e o consultor entra se quiser. Um handoff aqui encheria a
 * fila de casos que ainda não pedem gente.
 */
async function sugerirAoConsultor(lead, { presenca, conversa, retorno = null }) {
  // Com o retorno da coordenação, o consultor já recebeu a temperatura e o
  // empurrão (retorno-aula.js): a nota só acrescenta que a Leia abriu a conversa.
  const dica = retorno
    ? `${notaParaConsultor(retorno)} A Leia já abriu a conversa de depois da aula.`
    : presenca === 'presente'
    ? 'A pessoa compareceu (presença registrada no EVO) — ' +
      'é o melhor momento para entrar com proposta fechada.'
    : presenca === 'falta'
      ? 'A pessoa faltou (falta lançada na aula finalizada antes das 22h). ' +
        'Antes de vender, entender o motivo (horário, insegurança, desistência) e oferecer remarcar.'
      : 'Presença indeterminada: ninguém finalizou a aula no EVO até as 22h, e na virada do dia o EVO ' +
        'dá falta a toda oportunidade. A Leia perguntou se ela conseguiu vir; confirme com o professor ' +
        'antes de abordar, e peça para finalizar a chamada no dia.';

  await funil.registrarEvento(lead.id, {
    type: 'sugestao_consultor',
    actor: 'leia',
    summary: `Pós-experimental (${presenca}). ${dica}`,
    payload: { presenca, conversa, ...(retorno ? { temperatura: retorno.temperatura || null } : {}) },
  });

  // Com retorno, a próxima ação já é a dele, para AGORA — empurrá-la para
  // amanhã esfriaria justamente o lead que a coordenação deu como quente.
  if (retorno) return;

  await supabase
    .from('crm_leads')
    .update({
      next_action_at: followup.dentroDaJanela(new Date(Date.now() + 24 * 60 * 60 * 1000)).toISOString(),
      next_action_note: `Pós-experimental (${presenca}) — ${dica}`,
    })
    .eq('id', lead.id);
}

// ──────────────────────────────────────────────
// Envio
// ──────────────────────────────────────────────

async function enviarUm(item) {
  const lead = item.lead;

  if (!lead) {
    await followup.registrarEnvio(item.id, { erro: 'lead inexistente' });
    return;
  }

  // 1. O mundo mudou desde o agendamento?
  if (ETAPAS_MORTAS.has(lead.stage)) {
    await followup.cancelar(lead.id, [item.tipo], `lead já está em "${lead.stage}"`);
    return;
  }

  if ((lead.trilha || 'lead') !== TRILHA_DE_VENDA) {
    await followup.cancelar(
      lead.id, [item.tipo],
      `atendimento deixou de ser venda (trilha "${lead.trilha}")`,
    );
    return;
  }

  // A retomada tem prazo: 24 h da última mensagem do cliente. A agendada
  // pela régua antiga, a segunda tentativa e a que o teto do número segurou
  // além do prazo não saem — `expirarRetomadas` já as tira da fila a cada
  // ciclo, e isto é a mesma conferência na última porta. O silêncio delas
  // segue para o consultor na varredura.
  const foraDoPrazo = followup.motivoParaNaoRetomar(item);
  if (foraDoPrazo) {
    await followup.cancelar(lead.id, [item.tipo], foraDoPrazo);
    return;
  }

  // A cutucada de silêncio foi agendada, e depois a aula chegou — pelo
  // webhook do EVO, ou pela busca da reserva. Quem tem aula marcada não
  // está sumido, e a régua da aula já cuida da próxima conversa.
  if (followup.TIPOS_SILENCIO.includes(item.tipo)
    && (temAulaPorVir(lead) || lead.metadata?.aula_vendida)) {
    await followup.cancelar(lead.id, [item.tipo], 'lead tem aula experimental marcada');
    return;
  }

  // Telefone utilizável — conferido AQUI, e não só na varredura, porque
  // esta é a última porta antes de gastar uma chamada ao modelo.
  //
  // Foi o que faltou em 28/08/2026: o primeiro envio da régua de silêncio
  // saiu para `136030220984483`, lixo de cadastro que passava por
  // `startsWith('teste')`. A mensagem foi gerada e paga, e só então a
  // Evolution respondeu `exists: false`. O gate de formato recusa antes do
  // `gerarFollowup`, então o lixo de cadastro deixa de custar dinheiro — e
  // isso vale também para o que já está agendado, que a varredura não
  // alcança mais.
  if (!lead.phone || String(lead.phone).startsWith('teste') || !telefoneValido(lead.phone)) {
    await followup.registrarEnvio(item.id, { erro: `telefone inutilizável (${lead.phone ?? 'ausente'})` });
    logger.warn(`[followup] Lead ${lead.id}: telefone inutilizável (${lead.phone ?? 'ausente'}) — nada enviado`);
    return;
  }

  // A conversa precisa existir e não estar com um humano — se o consultor
  // assumiu, quem fala é ele.
  const { data: conversa } = await supabase
    .from('wa_conversations')
    .select('id, status')
    .eq('contact_id', lead.contact_id)
    .in('status', ['active', 'human'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!conversa) {
    await followup.registrarEnvio(item.id, { erro: 'sem conversa aberta' });
    return;
  }

  if (conversa.status === 'human') {
    await followup.cancelar(lead.id, [item.tipo], 'conversa está com o consultor');
    return;
  }

  // A aula ainda está de pé? Remarcar no balcão não tem webhook, então o
  // EVO é perguntado aqui, antes de falar da aula. Remarcada, a régua da
  // aula nova já foi armada e esta mensagem sai do caminho; cancelada, a
  // régua inteira sai. EVO fora: segue, como era antes.
  let aula = null;
  if (['ae_lembrete_24h', 'ae_pos_aula'].includes(item.tipo)) {
    aula = await evoSync.conferirAulaMarcada(lead, { actor: 'sistema', momento: item.tipo })
      .catch(err => {
        logger.warn(`[followup] Lead ${lead.id}: aula no EVO não conferida (${err.message})`);
        return { situacao: 'indefinido' };
      });
    if (aula.situacao === 'remarcada' || aula.situacao === 'cancelada') {
      // `conferirAulaMarcada` já cancelou o pendente; isto só garante.
      await followup.cancelar(lead.id, [item.tipo], `aula ${aula.situacao} no EVO`);
      logger.info(`[followup] Lead ${lead.id}: ${item.tipo} não enviado — aula ${aula.situacao} no EVO`);
      return;
    }
  }

  // 2. O fato que só o EVO sabe — e que ele já avisou.
  let presenca = null;
  let leitura = null;

  // O retorno da coordenação é lido AGORA, não da fila: ela pode ter
  // respondido depois de a fila ter sido lida, e antes desta mensagem.
  const leadDeAgora = { ...lead, ...(aula?.lead || {}) };
  if (!aula?.lead && (item.tipo === 'ae_pos_aula' || item.tipo.startsWith('sondagem'))) {
    const { data: fresco } = await supabase.from('crm_leads')
      .select('experimental_at, experimental_status, metadata').eq('id', lead.id).maybeSingle();
    if (fresco) Object.assign(leadDeAgora, fresco);
  }
  const retorno = retornoDaAula(leadDeAgora);

  if (item.tipo === 'ae_pos_aula') {
    // A conferência acima já gravou o que a sessão finalizada disse.
    leitura = await presencaAvisada(leadDeAgora, item.contexto?.aula || lead.experimental_at);
    presenca = leitura.resultado;
    logger.info(`[followup] Lead ${lead.id}: presença "${presenca}" — ${leitura.motivo}`);
  }

  // 3. Gerar e enviar.
  //
  // `gerarFollowup`, e não `processMessage`: a retomada é uma mensagem de
  // duas ou três linhas que faz uma pergunta, e não precisa da base de
  // conhecimento nem das tools de cadastro para isso. Pelo caminho completo
  // ela custava os ~61.700 tokens de prefixo do atendimento inteiro — o
  // trabalho mais simples do sistema pelo caminho mais caro.
  //
  // A contrapartida: sem a base carregada, o agente é proibido de afirmar
  // preço, horário ou regra (está escrito em `prompts/followup.md`). Os
  // roteiros em `instrucao()` perguntam, não afirmam — mas um roteiro novo
  // que precise de um dado da academia tem que voltar para `processMessage`.
  // Última porta antes de gastar o modelo, e a única que pergunta ao
  // WhatsApp em vez de ao formato: o número existe?
  //
  // `telefoneValido`, acima, confere o formato de celular.
  // Isso recusa fixo e lixo de cadastro, e não sabe nada sobre número
  // desligado — que é o caso comum numa base de lead de meses atrás.
  // Enviar para número morto é sinal pesado no detector de spam da Meta,
  // além de gerar a mensagem e pagar por ela à toa.
  if (config.envio.conferirExistencia && !(await numeroExiste(lead.phone))) {
    await followup.registrarEnvio(item.id, { erro: `número não existe no WhatsApp (${lead.phone})` });
    logger.warn(`[followup] Lead ${lead.id}: ${lead.phone} não existe no WhatsApp — nada enviado`);
    return;
  }

  const resposta = await aiAgent.gerarFollowup({
    instrucao: instrucao(item.tipo, { lead, presenca, contexto: item.contexto, retorno }),
    conversationId: conversa.id,
    contactInfo: {
      id: lead.contact_id,
      name: lead.full_name,
      phone: lead.phone,
      is_prospect: !lead.evo_id_member,
      tipo_contato: lead.tipo_contato,
      tags: [],
    },
  });

  const texto = resposta?.text?.trim();
  if (!texto) {
    await followup.registrarEnvio(item.id, { presenca, erro: 'agente não gerou texto' });
    return;
  }

  await sendText(lead.phone, texto, { abertura: true });

  await saveMessage({
    conversationId: conversa.id,
    contactId: lead.contact_id,
    direction: 'outbound',
    content: texto,
    sentBy: 'bot:followup',
    metadata: { followup: item.tipo, presenca },
    status: 'sent',
  });

  await followup.registrarEnvio(item.id, { mensagem: texto, presenca });
  await followup.registrarNoFunil(
    lead.id, item.tipo,
    `Follow-up "${item.tipo}" enviado${presenca ? ` (presença: ${presenca})` : ''}`,
    { texto: texto.slice(0, 400), leitura }
  );
  await funil.tocarAtividade(lead.id);

  logger.info(`[followup] Lead ${lead.id}: ${item.tipo} enviado`);

  // 4. O que vem depois.
  //
  // Nada é agendado atrás desta mensagem (16/11/2026). Até aqui a conversa
  // de depois da aula armava duas sondagens, 2 e 4 dias depois. Agora, sem
  // resposta no dia, a varredura passa a conversa ao consultor; e quem
  // responder e parar depois recebe a retomada única, em menos de 24 h.
  if (item.tipo === 'ae_pos_aula') {
    await sugerirAoConsultor(lead, { presenca, conversa: conversa.id, retorno });
  }

  // `true` significa "uma mensagem saiu" — é o que faz o ciclo esperar
  // antes do próximo. Toda saída antecipada devolve `undefined`, que é
  // falso: cancelamento e recusa não consomem intervalo nenhum.
  return true;
}

/**
 * Encerra leads que não responderam depois das duas rodadas.
 *
 * ⚠️ Régua ANTIGA. Desde 16/11/2026 não há segunda rodada: esta função só
 * fecha quem já tinha recebido as duas antes disso, e fica sem trabalho
 * quando essas linhas acabarem. O fim de linha da régua atual é
 * `encerrarRepassadosSemResposta`, mais abaixo.
 *
 * "Perdido" explícito vale mais para o funil do que um lead eternamente
 * "em conversa" que ninguém vai atender — e é o que faz a taxa de
 * conversão significar alguma coisa.
 *
 * Vale para as duas réguas: `sondagem_2` fecha quem sumiu depois da aula,
 * `silencio_2` fecha quem sumiu antes dela. Chegar ao fim das duas rodadas
 * significa a mesma coisa nos dois casos — pedimos duas vezes e não houve
 * resposta —, e um lead precisa poder ser encerrado pelo caminho por onde
 * ele efetivamente andou.
 *
 * A espera é `FOLLOWUP_DIAS_ATE_PERDIDO` (padrão 5) contada do envio da
 * segunda rodada: é o tempo de a pessoa responder à última mensagem, não
 * um tempo de silêncio novo. Encerrar no mesmo dia do envio dá o lead por
 * perdido antes de ele ter tido chance de ler.
 */
/**
 * A última mensagem RECEBIDA de cada contato desde `desde`, numa leitura só
 * (em lotes de contatos, paginada — o Supabase corta em 1000 linhas).
 *
 * @returns {Promise<Map<number,string>|null>} `null` quando a leitura falhou
 */
async function ultimaRespostaPorContato(contatos, desde) {
  const ultima = new Map();
  const unicos = [...new Set(contatos)];
  for (let i = 0; i < unicos.length; i += 100) {
    const { data, error } = await lerTodas(() => supabase
      .from('wa_messages')
      .select('id, contact_id, created_at')
      .in('contact_id', unicos.slice(i, i + 100))
      .eq('direction', 'inbound')
      .gt('created_at', desde));
    if (error) {
      logger.error('[followup] Encerramento: falha ao ler as respostas:', error.message);
      return null;
    }
    for (const m of data || []) {
      const atual = ultima.get(m.contact_id);
      if (!atual || new Date(m.created_at) > new Date(atual)) ultima.set(m.contact_id, m.created_at);
    }
  }
  return ultima;
}

async function encerrarSemResposta() {
  const dias = config.followup.diasAtePerdido;
  if (!dias || dias <= 0) return;

  const limite = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();

  // O filtro de etapa vai no SQL, e a ordem é do mais antigo para o mais
  // novo. Os dois detalhes são a diferença entre a função funcionar e ela
  // parecer que funciona.
  //
  // Sem eles, a consulta casa com TODA segunda rodada já enviada — as
  // linhas de lead fechado inclusive, que são a maioria, porque o lead
  // fechado é justamente o que esta função produz e ela nunca apaga nada.
  // O `.limit(50)` então enche de trabalho já feito e o `continue` do laço
  // descarta tudo. Sem `order by` o Postgres ainda devolve praticamente as
  // mesmas linhas a cada ciclo, então quem entra na fila atrás delas nunca
  // é alcançado.
  //
  // Medido em 12/09/2026: 78 linhas casavam o filtro, 45 das 50 lidas eram
  // de lead já encerrado — 5 vagas úteis por ciclo —, e 22 leads que já
  // deviam estar `perdido` continuavam abertos, contando como pipeline
  // parado no painel.
  //
  // `!inner` é obrigatório para o filtro na tabela embutida valer como
  // filtro; com o join externo o PostgREST devolve a linha com `lead: null`
  // em vez de omiti-la, e o entupimento volta com outra cara.
  //
  // ## E a leitura é da fila INTEIRA, não das 50 primeiras (29/10/2026)
  //
  // O entupimento voltou por outro caminho. Quem respondeu à segunda rodada
  // continua casando o filtro para sempre — o lead segue aberto, a linha
  // segue `enviado` —, e o laço só o pula. Com a ordem do mais antigo, as 50
  // vagas ficaram todas com esses: em 29/10/2026 eram 94 linhas, as 50
  // primeiras de quem tinha respondido, e os 41 leads que deviam virar
  // `perdido` estavam nas posições 51 a 94, onde a leitura nunca chegava.
  // Agora se lê tudo, e "respondeu depois?" é UMA consulta para todos.
  const { data, error } = await lerTodas(() => supabase
    .from('crm_followups')
    .select(
      'id, lead_id, tipo, sent_at, lead:crm_leads!inner ( id, stage, trilha, contact_id, phone, ' +
      'evo_id_member, evo_id_prospect, experimental_at, experimental_status, metadata )'
    )
    .in('tipo', ['sondagem_2', 'silencio_2'])
    .eq('status', 'enviado')
    .lte('sent_at', limite)
    .not('lead.stage', 'in', funil.FILTRO_ETAPAS_FECHADAS));

  if (error) {
    logger.error('[followup] Encerramento: falha ao ler a fila:', error.message);
    return;
  }

  // Vale a rodada MAIS RECENTE de cada lead: quem respondeu a um
  // encerramento antigo e recebeu outro depois é julgado pelo último.
  const porLead = new Map();
  for (const f of data || []) {
    const atual = porLead.get(f.lead_id);
    if (!atual || new Date(f.sent_at) > new Date(atual.sent_at)) porLead.set(f.lead_id, f);
  }

  // "Perdido" é veredito de venda. Quem saiu da trilha de venda depois
  // de a rodada ter sido enviada não é venda perdida — é atendimento que
  // acabou, e quem o encerra é o consultor, com `finalizado`.
  const fila = [...porLead.values()].filter(f => f.lead
    && !ETAPAS_MORTAS.has(f.lead.stage)
    && (f.lead.trilha || 'lead') === TRILHA_DE_VENDA
    && f.lead.contact_id);
  if (!fila.length) return;

  // Respondeu depois da última rodada? Então não está perdido.
  //
  // A pergunta é sobre uma MENSAGEM DELE, e por isso é feita em
  // `wa_messages`. Até 31/08/2026 ela era feita em
  // `crm_leads.last_activity_at`, que não significa isso: a coluna é
  // encostada por mudança de etapa, por classificação de contato e por
  // envio nosso — inclusive pelo próprio follow-up. Qualquer uma dessas
  // deixava `last_activity_at` na frente do `sent_at` e o lead passava a
  // ser eternamente "alguém que respondeu", sem nunca ter respondido.
  //
  // Foi o que a classificação retroativa expôs: ela encostou a coluna de
  // 43 leads num dia, e teria isentado todos eles do encerramento.
  const ultimaResposta = await ultimaRespostaPorContato(
    fila.map(f => f.lead.contact_id),
    fila.reduce((min, f) => (f.sent_at < min ? f.sent_at : min), fila[0].sent_at),
  );
  if (!ultimaResposta) return;   // a leitura falhou: sem saber, ninguém é encerrado

  for (const f of fila) {
    const lead = f.lead;

    const respondeu = ultimaResposta.get(lead.contact_id);
    if (respondeu && new Date(respondeu) > new Date(f.sent_at)) continue;

    // EVO fora (`null`): tenta no próximo ciclo.
    if (await temAulaDepois(lead, new Date(f.sent_at)) !== false) continue;

    await funil.mudarEtapa(lead.id, 'perdido', {
      actor: 'sistema',
      motivo: `Sem resposta ${dias} dia(s) depois da segunda rodada de follow-up`,
      campos: { lost_reason: 'Sem resposta após duas rodadas de follow-up' },
    });
    logger.info(`[followup] Lead ${lead.id} marcado como perdido (sem resposta)`);
  }
}

/**
 * Não respondeu, mas tem aula depois de `desde`? Então não é perda.
 *
 * A Amanda recebeu o encerramento em 28/10/2026 com a aula da Emily
 * marcada para 31/10, e seria dada como perdida em 02/11 sem ninguém
 * perguntar como foi a aula. Os dois primeiros sinais são de graça. O
 * EVO é perguntado uma vez por lead: achando a aula, ela é registrada
 * (e o primeiro sinal resolve dali em diante); não achando, o lead
 * fecha e sai da consulta.
 *
 * @returns {Promise<boolean|null>} `null` quando o EVO não respondeu.
 */
async function temAulaDepois(lead, desde) {
  if (lead.experimental_status !== 'cancelada' && Date.parse(lead.experimental_at || '') > desde.getTime()) return true;
  if (lead.metadata?.aula_vendida) return true;

  const aula = await evoSync.conferirAulaNoEvo(lead, { desde, actor: 'sistema' })
    .catch(err => {
      logger.warn(`[followup] Lead ${lead.id}: aula no EVO não conferida (${err.message})`);
      return { indefinido: true };
    });
  if (aula?.indefinido) return null;
  // Aluno com contrato ativo não é venda perdida: a conferência já o passou
  // para o relacionamento, e ele sai desta lista na próxima leitura.
  if (aula?.aluno) return true;
  if (aula && (aula.futura || aula.nova)) {
    logger.info(`[followup] Lead ${lead.id} não encerrado: aula no EVO para ${aula.dataHora}`);
    return true;
  }
  return false;
}

/**
 * Encerra o lead que o consultor já teve e que continua sem responder.
 *
 * É o fim de linha da régua de 16/11/2026, no lugar de "duas rodadas e
 * cinco dias". O caminho inteiro: a pessoa para de responder → a Leia
 * retoma uma vez, em menos de 24 h → sem resposta no dia, o consultor
 * recebe a conversa → se ela voltar para a Leia (o consultor devolveu, ou
 * o handoff emudeceu e foi devolvido) e a nossa última fala completar
 * `FOLLOWUP_DIAS_ATE_PERDIDO` sem resposta, o lead é dado como perdido.
 *
 * Três coisas seguram o encerramento:
 *
 *  - A conversa ainda está com o consultor (`human`): quem decide é ele.
 *  - O lead está em "aguardando consultor": ninguém pegou. É fila atrasada
 *    da academia, e dar por perdido esconderia isso.
 *  - A pessoa escreveu depois da marca: é outro silêncio, e a varredura
 *    cuida dele do começo.
 *
 * Roda junto com a varredura, e por isso não roda com o WhatsApp fora do
 * ar: sem a sessão, o banco não sabe quem respondeu.
 */
async function encerrarRepassadosSemResposta() {
  const dias = config.followup.diasAtePerdido;
  if (!dias || dias <= 0) return;

  const { data: leads, error } = await lerTodas(() => supabase
    .from('crm_leads')
    .select('id, stage, trilha, contact_id, phone, evo_id_member, evo_id_prospect, experimental_at, experimental_status, metadata')
    .eq('trilha', TRILHA_DE_VENDA)
    .not('stage', 'in', '(ganho,perdido,finalizado,aguardando_consultor)')
    .not('contact_id', 'is', null));

  if (error) {
    logger.error('[followup] Encerramento dos repassados: falha ao ler os leads:', error.message);
    return;
  }

  const marcados = (leads || []).filter(l => l.metadata?.[followup.MARCA_DO_CONSULTOR]);
  if (!marcados.length) return;

  const { data: conversas, error: erroConversas } = await supabase
    .from('wa_conversations')
    .select('contact_id')
    .in('contact_id', marcados.map(l => l.contact_id))
    .eq('status', 'active');
  if (erroConversas) {
    logger.error('[followup] Encerramento dos repassados: falha ao ler as conversas:', erroConversas.message);
    return;
  }

  const comALeia = new Set((conversas || []).map(c => c.contact_id));
  const limite = Date.now() - dias * 24 * 60 * 60 * 1000;

  for (const lead of marcados) {
    if (!comALeia.has(lead.contact_id)) continue;

    const marca = Date.parse(lead.metadata[followup.MARCA_DO_CONSULTOR]);
    const silencio = await followup.estadoDoSilencio(lead.contact_id);
    if (!silencio) continue;                                  // a última palavra é dela
    if (silencio.respondeuEm && silencio.respondeuEm.getTime() > marca) continue;
    if (silencio.desde.getTime() > limite) continue;          // a nossa última fala ainda é recente

    if (await temAulaDepois(lead, silencio.desde) !== false) continue;

    await funil.mudarEtapa(lead.id, 'perdido', {
      actor: 'sistema',
      motivo: `Sem resposta ${dias} dia(s) depois da última fala nossa, com a conversa já passada pelo consultor`,
      campos: { lost_reason: 'Sem resposta após a retomada e o consultor' },
    });
    logger.info(`[followup] Lead ${lead.id} marcado como perdido (sem resposta depois do consultor)`);
  }
}

/** Chave do marcador da varredura em `crm_controle`. */
const MARCADOR_VARREDURA = 'followup:ultima_varredura_silencio';

/**
 * Roda a varredura de silêncio no ritmo dela, não no do ciclo.
 *
 * O ciclo lê uma FILA indexada e é barato, por isso roda de 10 em 10 min:
 * o que ele compra é pontualidade no lembrete de 24h. A varredura é outra
 * coisa — percorre os leads vivos da semana e consulta as últimas mensagens
 * de cada um. De hora em hora basta: a retomada é agendada com horas de
 * antecedência (`agendarAposHoras` contra `minimoHoras`), e o repasse
 * espera a abertura do dia seguinte.
 *
 * O relógio fica DENTRO do ciclo, e não num `setInterval` próprio: dois
 * intervalos independentes disparariam a varredura no meio de um ciclo de
 * envio, e as duas mexem nas mesmas linhas.
 *
 * ## Por que o marcador é persistido
 *
 * Ele era `let ultimaVarredura = 0` em memória, e memória zera no boot.
 * Em 28/08/2026 isso foi medido: três deploys no mesmo dia dispararam três
 * varreduras, e o teto de "15 por hora" virou "15 por deploy" — 45
 * mensagens onde a régua promete 15. Com o marcador em `crm_controle`, o
 * relógio sobrevive ao restart e o teto volta a significar o que diz.
 *
 * O carimbo vem ANTES da varredura, não depois. Se ela falhar no meio, o
 * certo é esperar o próximo intervalo em vez de tentar de novo a cada 10
 * min — uma varredura que falha costuma falhar de novo, e insistir a cada
 * ciclo só multiplica o efeito de um EVO fora do ar.
 */
async function talvezVarrer() {
  const cfg = config.followup.silencio;
  if (!cfg.habilitado || cfg.minutos <= 0) return;

  // A retomada que não pode mais sair deixa a fila a cada ciclo, e não só
  // de hora em hora: enquanto ela está `pendente`, a varredura não mexe no
  // lead — nem para passar ao consultor.
  const vencidas = await followup.expirarRetomadas().catch(err => {
    logger.warn('[followup] Limpeza das retomadas vencidas falhou:', err.message);
    return 0;
  });
  if (vencidas) logger.info(`[followup] ${vencidas} retomada(s) fora do prazo saíram da fila`);

  // Com a sessão fora do ar o banco não sabe quem respondeu: todo lead
  // parece calado. Varrer assim passaria ao consultor (e daria por perdido)
  // gente que está respondendo num WhatsApp que não chega aqui. Sem
  // carimbar o marcador: ela roda no primeiro ciclo depois da volta.
  const conexao = conexaoWhatsapp();
  if (!conexao.conectado) return;

  if (!(await controle.passouDe(MARCADOR_VARREDURA, cfg.minutos))) return;

  await controle.carimbarMarcador(MARCADOR_VARREDURA, { iniciada_em: new Date().toISOString() });

  // A devolução vem ANTES da varredura, e no mesmo carimbo: as duas custam
  // o mesmo tipo de scan e medem a mesma coisa — silêncio, que não muda de
  // minuto em minuto. O lead devolvido sai marcado, e a varredura não o
  // manda de volta ao consultor (`MARCA_DO_CONSULTOR`).
  if (config.followup.handoff.habilitado) {
    await followup.retomarHandoffsMudos().catch(err =>
      logger.error('[followup] Devolução de handoff falhou:', err.message));
  }

  // Retomada só se agenda até onde o teto do número ainda deixa sair hoje —
  // zero com o teto batido, e zero em recomeço (`recomeco.js`). O que não
  // coube não vira o monte de amanhã, como virava: passadas as 24 h, o
  // silêncio vai para o consultor. Sem conseguir contar o teto, zero.
  const cota = await limiteEnvio.cota();
  const lote = Math.max(0, Math.min(cfg.lote, cota.restante ?? 0));

  // O repasse espera a sessão estar de pé há um tempo: logo depois da
  // reconexão ainda chegam as mensagens que ficaram represadas.
  const conectadoHaMin = conexao.desde ? (Date.now() - new Date(conexao.desde).getTime()) / 60_000 : 0;
  const repassar = cfg.repasse.habilitado && conectadoHaMin >= cfg.repasse.esperaConexaoMin;

  await followup.varrerSilenciosos({ lote, repassar }).catch(err =>
    logger.error('[followup] Varredura de silêncio falhou:', err.message));

  await encerrarRepassadosSemResposta().catch(err =>
    logger.error('[followup] Encerramento dos repassados falhou:', err.message));
}

async function ciclo() {
  if (rodando) return;
  rodando = true;

  try {
    // A aula que está começando ainda está na agenda do EVO? Fora da janela
    // de contato também — é leitura, não mensagem, e há aula às 6h10.
    const naHora = await evoSync.conferirAulasNaHora().catch(err => {
      logger.warn('[followup] Conferência das aulas desta hora falhou:', err.message);
      return null;
    });
    if (naHora?.remarcadas || naHora?.canceladas) {
      logger.info(`[followup] Aulas desta hora: ${naHora.remarcadas} remarcada(s), ${naHora.canceladas} cancelada(s) no EVO`);
    }

    // A chamada do professor nas aulas de hoje, até as 22h: depois disso a
    // falta pode ser a da finalização automática.
    const presencas = await evoSync.observarPresencas().catch(err => {
      logger.warn('[followup] Observação de presença falhou:', err.message);
      return null;
    });
    if (presencas?.presentes || presencas?.faltas) {
      logger.info(`[followup] Presença das aulas de hoje: ${presencas.presentes} presente(s), ${presencas.faltas} falta(s)`);
    }

    // Ordem importa: varrer ANTES de ler a fila faz a cutucada recém-agendada
    // que já caiu na janela sair neste mesmo ciclo, em vez de esperar o
    // próximo. Como `agendar` é idempotente e a varredura só olha o que já
    // está gravado, não há risco de agendar e enviar em duplicidade.
    await talvezVarrer();

    // Lote pequeno e espaçado, não os 20 de antes num laço apertado.
    //
    // O problema não era o número: era que `dentroDaJanela` prende no
    // minuto EXATO da abertura tudo que venceu fora da janela — noite,
    // domingo, sábado à tarde. Às 9h00 o monte inteiro estava vencido de
    // uma vez, e este laço mandava tudo sem intervalo nenhum. Até 20
    // aberturas de conversa no mesmo minuto, todo dia, no mesmo horário.
    // Foi o que a Meta viu em 31/08/2026.
    //
    // E fora da janela de contato nada sai, nem o que já venceu. Agendar
    // dentro da janela não bastava: quando o teto do número estoura (toda
    // segunda), o que sobra fica vencido, o teto zera à meia-noite e o
    // ciclo mandava tudo entre 0h e 0h20 — 149 mensagens fora do horário
    // entre 15/09 e 28/10/2026. Agora a sobra espera a abertura do dia.
    const fila = followup.estaNaJanela(new Date())
      ? await followup.vencidos(config.followup.loteCiclo)
      : [];

    for (let i = 0; i < fila.length; i++) {
      const item = fila[i];

      // O lote é espaçado e pode atravessar o fim da janela (20h30, ou 13h
      // no sábado). O resto fica pendente para a abertura seguinte.
      if (!followup.estaNaJanela(new Date())) {
        logger.info(`[followup] Janela de contato fechou com ${fila.length - i} follow-up(s) no lote — ficam para a abertura`);
        break;
      }

      // O teto do número inteiro, conferido a cada envio: campanha e
      // régua de silêncio consomem a mesma cota, e nenhuma das duas sabe
      // da outra. `break`, e não `continue` — se não cabe uma, não cabe
      // nenhuma, e o resto fica pendente para amanhã.
      const { ok, motivo } = await limiteEnvio.podeIniciarConversa();
      if (!ok) {
        logger.warn(`[followup] Ciclo interrompido: ${motivo}`);
        break;
      }

      let saiuMensagem = false;
      try {
        saiuMensagem = (await enviarUm(item)) === true;
      } catch (err) {
        logger.error(`[followup] Falha no follow-up ${item.id}:`, err.message);
        await followup.registrarTentativa(item.id, item.tentativas || 0, err.message);
        // Espaça mesmo assim: a falha pode ter sido DEPOIS de a mensagem
        // sair, e um intervalo desperdiçado custa menos que uma rajada.
        saiuMensagem = true;
      }

      if (saiuMensagem && i < fila.length - 1) {
        await esperar(config.envio.espacamentoSeg);
      }
    }

    await encerrarSemResposta();

    // O fim de linha da outra trilha. Fica no mesmo ciclo porque é a mesma
    // pergunta feita do outro lado — "isto ainda está acontecendo?" —, e
    // porque é uma consulta indexada, sem chamada externa nenhuma.
    await funil.encerrarRelacionamentosParados().catch(err =>
      logger.error('[followup] Falha ao encerrar relacionamentos parados:', err.message));
  } catch (err) {
    logger.error('[followup] Ciclo falhou:', err.message);
  } finally {
    rodando = false;
  }
}

export async function startFollowupWorker() {
  const minutos = config.followup.minutos;

  if (!config.crm.habilitado || minutos <= 0) {
    logger.info('[followup] Worker desligado (FOLLOWUP_MINUTOS=0 ou CRM desabilitado)');
    return;
  }

  const { error } = await supabase.from('crm_followups').select('id').limit(1);
  if (error) {
    logger.warn('[followup] Não iniciado: crm_followups ainda não responde. ' +
      'Rode a migration 003 e reinicie o serviço.');
    return;
  }

  const silencio = config.followup.silencio;
  if (silencio.habilitado && silencio.minutos > 0) {
    logger.info(`[followup] Régua de silêncio ligada: uma retomada por silêncio, a ~${silencio.alvoHoras} h ` +
      `da última mensagem do cliente (nunca depois de ${silencio.envioLimiteHoras} h); sem resposta no dia, ` +
      (silencio.repasse.habilitado
        ? `consultor (até ${silencio.repasse.lote} por varredura, ${silencio.repasse.tetoDia} por dia). `
        : 'o repasse ao consultor está DESLIGADO (FOLLOWUP_REPASSE_HABILITADO=false). ') +
      `Varredura a cada ${silencio.minutos} min, janela de ${silencio.janelaDias} dia(s)`);
  } else {
    logger.info('[followup] Régua de silêncio desligada (FOLLOWUP_SILENCIO_HABILITADO=false ' +
      'ou FOLLOWUP_SILENCIO_MINUTOS=0)');
  }

  logger.info(
    `[followup] Worker iniciado (ciclo a cada ${minutos} min, ` +
    `${config.followup.loteCiclo} por ciclo, ~${config.envio.espacamentoSeg}s entre envios, ` +
    `teto do número ${config.envio.tetoDiario || 'DESLIGADO'}/dia)`
  );
  setTimeout(ciclo, 90_000);
  setInterval(ciclo, minutos * 60_000);
}

// Exportada só para ser exercitada sem subir o worker (simulação com banco
// falso): é a função que dá lead por perdido.
export { encerrarRepassadosSemResposta };
