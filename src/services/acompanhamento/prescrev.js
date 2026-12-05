/**
 * src/services/acompanhamento/prescrev.js
 * A busca das fichas e dos modelos no Prescrev.
 *
 * As duas rotas do Prescrev (/api/acompanhamento/fichas e /modelos) não
 * têm login: aceitam só requisição assinada com o segredo que as duas
 * pontas conhecem (`ACOMPANHAMENTO_SECRET`, o mesmo valor no `.env` daqui e
 * no do Prescrev). A assinatura é HMAC-SHA256 de `${timestamp}.${caminho}`,
 * com o caminho exatamente como vai na requisição, e vale 5 minutos — o
 * relógio da VPS precisa estar certo, e está (é a mesma máquina).
 *
 * O formato tem versão. Ficha ou modelo de versão que este código não
 * conhece é recusado: ler um campo que mudou de sentido em silêncio
 * mandaria mensagem errada para aluno.
 */
import { createHmac } from 'node:crypto';
import { config } from '../../config.js';

/** As versões que este código sabe ler (FICHA_VERSION e MODELOS_VERSION do Prescrev). */
export const FICHA_VERSAO_LIDA = 4;
/** 2 (M2 do PLANO_MODELOS): a rotina por degrau traz `degrau` e `fase`, e há situações novas. */
export const MODELOS_VERSAO_LIDA = 3;

async function buscar(caminho, { metodo = 'GET', timeout = 20_000 } = {}) {
  const { url, segredo } = config.acompanhamento.prescrev;
  if (!url || !segredo) throw new Error('PRESCREV_URL ou ACOMPANHAMENTO_SECRET não definidos');

  const timestamp = String(Date.now());
  const assinatura = createHmac('sha256', segredo).update(`${timestamp}.${caminho}`).digest('hex');
  const r = await fetch(url.replace(/\/$/, '') + caminho, {
    method: metodo,
    headers: { 'x-prescrev-timestamp': timestamp, 'x-prescrev-signature': assinatura },
    signal: AbortSignal.timeout(timeout),
  });
  const corpo = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Prescrev ${caminho}: HTTP ${r.status}${corpo.error ? ` — ${corpo.error}` : ''}`);
  return corpo;
}

/**
 * As fichas completas da unidade, e a rodada de sessões da semana (M5:
 * `sessoes`, da unidade — o ciclo, se ele teve rodada bem-sucedida, a última
 * tentativa). @returns {Promise<{fichas: object[], sem_ficha: number, sessoes: object|null}>}
 */
export async function buscarFichas() {
  const r = await buscar('/api/acompanhamento/fichas');
  const nova = (r.fichas ?? []).find(f => f.versao > FICHA_VERSAO_LIDA);
  if (nova) {
    throw new Error(`Ficha na versão ${nova.versao}, e este código lê até a ${FICHA_VERSAO_LIDA}: atualize o APAC.`);
  }
  return { fichas: r.fichas ?? [], sem_ficha: r.sem_ficha ?? 0, sessoes: r.sessoes ?? null };
}

/** Só a rodada de sessões da semana, sem as fichas: o aviso de falha confere a cada ciclo do worker. */
export async function buscarSituacaoDasSessoes() {
  const r = await buscar('/api/acompanhamento/fichas?so=sessoes');
  return r.sessoes ?? null;
}

/** A versão da lista de relatórios em PDF que este código sabe ler (RELATORIOS_VERSION do Prescrev). */
export const RELATORIOS_VERSAO_LIDA = 1;

/**
 * Os relatórios em PDF publicados no Prescrev (migration 054 de lá), só de
 * quem mantém o aceite, com a frase que vai junto de cada um.
 * @returns {Promise<{relatorios: object[], mensagens: Record<string, string>, migracao: boolean}>}
 */
export async function buscarRelatorios() {
  const r = await buscar('/api/acompanhamento/relatorios');
  if (r.versao > RELATORIOS_VERSAO_LIDA) {
    throw new Error(`Relatórios na versão ${r.versao}, e este código lê até a ${RELATORIOS_VERSAO_LIDA}: atualize o APAC.`);
  }
  return { relatorios: r.relatorios ?? [], mensagens: r.mensagens ?? {}, migracao: r.migracao !== false };
}

/** O PDF de um relatório publicado. @returns {Promise<{id: string, nome_arquivo: string, mimetype: string, base64: string}>} */
export async function baixarRelatorio(id) {
  return buscar(`/api/acompanhamento/relatorios?id=${encodeURIComponent(id)}`);
}

/** A versão da agenda dos testes que este código sabe ler (AGENDA_TESTES_VERSION do Prescrev). */
export const AGENDA_TESTES_VERSAO_LIDA = 1;

/**
 * As sessões de aplicação dos testes do dia, canceladas inclusive (Prescrev
 * 060), para o aviso a cada professor. `dia` "AAAA-MM-DD"; sem ele, hoje.
 * @returns {Promise<{dia: string, marcacoes: object[], mensagens: {vespera?: string}, migracao: boolean}>}
 */
export async function buscarAgendaDeTestes(dia = null) {
  const r = await buscar(`/api/acompanhamento/agenda-testes${dia ? `?dia=${encodeURIComponent(dia)}` : ''}`);
  if (r.versao > AGENDA_TESTES_VERSAO_LIDA) {
    throw new Error(`Agenda dos testes na versão ${r.versao}, e este código lê até a ${AGENDA_TESTES_VERSAO_LIDA}: atualize o APAC.`);
  }
  return { dia: r.dia, marcacoes: r.marcacoes ?? [], mensagens: r.mensagens ?? {}, migracao: r.migracao !== false };
}

/* --- o protocolo da PA alta (Prescrev 070) ------------------------------ */

/** A versão dos protocolos de PA que este código sabe ler (PA_VERSION do Prescrev). */
export const PA_VERSAO_LIDA = 1;

/**
 * Os protocolos de PA em curso, sem quem já foi aferido hoje: quem lembrar no
 * dia da sessão (`pa.js`).
 * @returns {Promise<{dia: string, total: number, protocolos: object[], migracao: boolean}>}
 */
export async function buscarProtocolosDePa() {
  const r = await buscar('/api/acompanhamento/pa');
  if (r.versao > PA_VERSAO_LIDA) {
    throw new Error(`Protocolos de PA na versão ${r.versao}, e este código lê até a ${PA_VERSAO_LIDA}: atualize o APAC.`);
  }
  return { dia: r.dia, total: r.total ?? 3, protocolos: r.protocolos ?? [], migracao: r.migracao !== false };
}

/* --- os encontros de meta (Prescrev 063) -------------------------------- */

/** A versão dos encontros que este código sabe ler (ENCONTROS_VERSION do Prescrev). */
export const ENCONTROS_VERSAO_LIDA = 1;

function conferirVersaoDosEncontros(r) {
  if (r.versao > ENCONTROS_VERSAO_LIDA) {
    throw new Error(`Encontros na versão ${r.versao}, e este código lê até a ${ENCONTROS_VERSAO_LIDA}: atualize o APAC.`);
  }
  return r;
}

/**
 * Quem recebe o convite do encontro de meta hoje: a semana do encontro começa
 * em 3 dias ou menos e não há marcação. Com as sugestões e o texto preenchido.
 * @returns {Promise<{dia: string, convites: object[], sem_vaga: object[], mensagens: object}>}
 */
export async function buscarConvitesDeEncontro(dia = null) {
  // Lê as fichas da unidade e a grade do EVO (pelo APAC): mais demorada que as outras.
  return conferirVersaoDosEncontros(await buscar(`/api/acompanhamento/encontros-aluno?tipo=convites${dia ? `&dia=${encodeURIComponent(dia)}` : ''}`, { timeout: 120_000 }));
}

/** Os horários que a Leia oferece ao aluno, com o marcado, se houver. */
export async function buscarVagasDeEncontro(clienteId) {
  return conferirVersaoDosEncontros(await buscar(`/api/acompanhamento/encontros-aluno?tipo=vagas&cliente=${encodeURIComponent(clienteId)}`, { timeout: 60_000 }));
}

/** Os encontros do dia, cancelados inclusive, e as frases (a da véspera). */
export async function buscarAgendaDeEncontros(dia = null) {
  const r = conferirVersaoDosEncontros(await buscar(`/api/acompanhamento/encontros-aluno?tipo=dia${dia ? `&dia=${encodeURIComponent(dia)}` : ''}`));
  return { dia: r.dia, marcacoes: r.marcacoes ?? [], mensagens: r.mensagens ?? {} };
}

/** Marca o encontro (o Prescrev confere a vaga). @returns {Promise<{marcacao: object, anteriores: object[]}>} */
export async function marcarEncontroNoPrescrev({ cliente, dia, hora, modalidade }) {
  const q = new URLSearchParams({ acao: 'marcar', cliente, dia, hora, modalidade });
  return buscar(`/api/acompanhamento/encontros-aluno?${q}`, { metodo: 'POST', timeout: 60_000 });
}

/** Desmarca os encontros do aluno que ainda não passaram. @returns {Promise<{canceladas: object[]}>} */
export async function desmarcarEncontroNoPrescrev(cliente) {
  const q = new URLSearchParams({ acao: 'desmarcar', cliente });
  return buscar(`/api/acompanhamento/encontros-aluno?${q}`, { metodo: 'POST' });
}

/** Registra no Prescrev a sessão do EVO de um encontro: reservada (com o idConfiguration) ou cancelada. */
export async function registrarSessaoDoEncontro({ id, reservada = null, cancelada = false }) {
  const q = new URLSearchParams({ acao: 'evo', id });
  if (reservada) q.set('reservada', String(reservada));
  if (cancelada) q.set('cancelada', '1');
  return buscar(`/api/acompanhamento/encontros-aluno?${q}`, { metodo: 'POST' });
}

/** A versão dos avisos da avaliação que este código sabe ler (AVISOS_AVALIACAO_VERSION do Prescrev). */
export const AVISOS_AVALIACAO_VERSAO_LIDA = 1;

/**
 * Os avisos da avaliação à equipe (Prescrev 061): os testes finalizados por
 * outra pessoa, ao avaliador, e o relatório completo gerado, ao profissional
 * designado como responsável. Cada um com quem recebe e a chave.
 * @returns {Promise<{finalizados: object[], relatorios: object[], migracao: boolean}>}
 */
export async function buscarAvisosDaAvaliacao() {
  const r = await buscar('/api/acompanhamento/avisos-avaliacao');
  if (r.versao > AVISOS_AVALIACAO_VERSAO_LIDA) {
    throw new Error(`Avisos da avaliação na versão ${r.versao}, e este código lê até a ${AVISOS_AVALIACAO_VERSAO_LIDA}: atualize o APAC.`);
  }
  return { finalizados: r.finalizados ?? [], relatorios: r.relatorios_finais ?? [], migracao: r.migracao !== false };
}

/** A versão do fechamento dos ciclos que este código sabe ler (CICLOS_FECHAR_VERSION do Prescrev). */
export const CICLOS_VERSAO_LIDA = 1;

/**
 * Fecha os ciclos do acompanhamento que terminaram (Prescrev 069): o Prescrev
 * fotografa o ciclo de quem passou de um encontro ou de uma reavaliação. Uma
 * vez por dia, com a rodada da régua; chamar de novo é inofensivo. Só banco de
 * lá, e o histórico daqui (`/acompanhamento/historico`): nada vai a ninguém.
 * @returns {Promise<{fotografados: object[], pendentes: number, erros: object[], migracao: boolean}>}
 */
export async function fecharCiclosNoPrescrev() {
  // Lê as fichas da unidade e, para cada ciclo que fechou, o histórico daqui.
  const r = await buscar('/api/acompanhamento/ciclos-fechar', { metodo: 'POST', timeout: 120_000 });
  if (r.versao > CICLOS_VERSAO_LIDA) {
    throw new Error(`Ciclos na versão ${r.versao}, e este código lê até a ${CICLOS_VERSAO_LIDA}: atualize o APAC.`);
  }
  return { fotografados: r.fotografados ?? [], pendentes: r.pendentes ?? 0, erros: r.erros ?? [], migracao: r.migracao !== false };
}

/** Os modelos publicados. @returns {Promise<{versao: number, marcadores: object[], modelos: object[]}>} */
export async function buscarModelos() {
  const r = await buscar('/api/acompanhamento/modelos');
  if (r.versao > MODELOS_VERSAO_LIDA) {
    throw new Error(`Modelos na versão ${r.versao}, e este código lê até a ${MODELOS_VERSAO_LIDA}: atualize o APAC.`);
  }
  return r;
}

/**
 * O questionário de quem tem avaliação marcada já chegou ao Prescrev?
 * (`/api/acompanhamento/questionario`, 03/11/2026). Conta pelo cadastro
 * vinculado ao EVO e, sem vínculo, pelo e-mail; só o que chegou desde `desde`.
 * @returns {Promise<{recebido: boolean, em: string|null, por: 'cadastro'|'email'|null}>}
 */
export async function questionarioRecebido({ evo, email, desde }) {
  const q = new URLSearchParams();
  if (evo) q.set('evo', String(evo));
  if (email) q.set('email', String(email));
  if (desde) q.set('desde', desde);
  return buscar(`/api/acompanhamento/questionario?${q}`);
}

/* --- a entrada pela troca de treino (Prescrev, 03/12/2026) ---------------- */

/** A versão da troca de treino que este código sabe ler (TROCA_VERSION do Prescrev). */
export const TROCA_VERSAO_LIDA = 1;

function conferirVersaoDaTroca(r) {
  if (r.versao > TROCA_VERSAO_LIDA) {
    throw new Error(`Troca de treino na versão ${r.versao}, e este código lê até a ${TROCA_VERSAO_LIDA}: atualize o APAC.`);
  }
  return r;
}

/**
 * O aluno da carteira recebe o convite com o link do questionário? Quem já
 * está no Prescrev (avaliado, já entrado pela troca, ou com anamnese recente)
 * não recebe. Vem com as frases.
 * @returns {Promise<{convidar: boolean, motivo: string|null, cliente_id: string|null, mensagens: object, avisos: object}>}
 */
export async function situacaoNaTroca({ evo, email, professorEvo = null }) {
  const q = new URLSearchParams();
  if (evo) q.set('evo', String(evo));
  if (email) q.set('email', String(email));
  // Com o professor do treino no EVO, volta `professor_do_treino`: o nome de
  // quem responde por ele no Prescrev (os treinos do Rogério são da Vanessa).
  if (professorEvo) q.set('professor_evo', String(professorEvo));
  return conferirVersaoDaTroca(await buscar(`/api/acompanhamento/troca-de-treino?${q}`));
}

/**
 * O formulário do convidado chegou depois de `desde`? Chegou: o Prescrev
 * grava a marca de troca de treino e o professor do treino no EVO (dos não
 * críticos) e devolve o crítico, o professor, a frase ao aluno com o horário
 * sugerido e o aviso à equipe. Repetir não grava de novo.
 */
export async function entradaPelaTrocaNoPrescrev({ evo, email, professorEvo, desde }) {
  const q = new URLSearchParams({ acao: 'entrada', desde: new Date(desde).toISOString() });
  if (evo) q.set('evo', String(evo));
  if (email) q.set('email', String(email));
  if (professorEvo) q.set('professor_evo', String(professorEvo));
  return conferirVersaoDaTroca(await buscar(`/api/acompanhamento/troca-de-treino?${q}`, { metodo: 'POST', timeout: 60_000 }));
}

const EQUIPE_CACHE_MS = 5 * 60_000;
let cacheEquipe = { em: 0, equipe: null };

/**
 * A equipe da unidade: quem pode receber encaminhamentos, com o código
 * EQUIPE de cada um (que vale como senha), o papel, o e-mail e o horário
 * de trabalho. Guardada 5 minutos — a porta do webhook e o worker a leem a
 * toda hora; `fresca` busca de novo (código recém-gerado).
 * @returns {Promise<object[]>}
 */
export async function buscarEquipe({ fresca = false } = {}) {
  if (!fresca && cacheEquipe.equipe && Date.now() - cacheEquipe.em < EQUIPE_CACHE_MS) return cacheEquipe.equipe;
  const r = await buscar('/api/acompanhamento/equipe');
  cacheEquipe = { em: Date.now(), equipe: r.equipe ?? [] };
  return cacheEquipe.equipe;
}
