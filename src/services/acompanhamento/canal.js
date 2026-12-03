/**
 * src/services/acompanhamento/canal.js
 * Por qual número cada mensagem sai, e o envio pelo número oficial.
 *
 * Decisão do responsável em 28/11/2026, depois da terceira restrição do
 * número principal: o que a máquina manda ao ALUNO e à EQUIPE sai pelo
 * segundo número (11 98222-6548), na API oficial da Meta.
 *
 * Duas portas:
 *
 *   enviarAoAluno   as frentes que falam com o aluno (régua, relatório,
 *                   encontros, testes, ativação, avisos da avaliação) chamam
 *                   esta: escolhe o número, manda e GRAVA a mensagem.
 *   enviarRoteado   chamada de dentro do `evolution.js`. Tudo o que o resto
 *                   do sistema manda com `sendText`, `sendMediaBase64` e
 *                   `sendAudio` passa por ela, e o que é para alguém DA
 *                   EQUIPE (briefing, ponte, agendas, PA, gerência, retorno
 *                   da aula) — ou para um aluno do acompanhamento que não
 *                   está conversando pelo principal (a ponte do professor) —
 *                   desvia para o número oficial. Quem chamou grava a
 *                   mensagem como sempre: a resposta tem o formato da
 *                   Evolution (`{ key: { id } }`).
 *
 * ## A janela de 24 h e os retidos
 *
 * Fora da janela só sai modelo aprovado (`canal-regras.js`). O que não é
 * modelo completo sai como AVISO com botão, e o conteúdo fica RETIDO em
 * `crm_controle` (`oficial:retidos`), por número, numa lista:
 *
 *   - o item com a mesma `chave` substitui o anterior (a mensagem da régua:
 *     o toque não despeja uma fila de mensagens velhas);
 *   - os da equipe acumulam, cada um com a sua chave: briefing não se perde;
 *   - o aviso não se repete enquanto o anterior espera o toque (8 h).
 *
 * `soltarRetidos` entrega tudo na ordem quando a pessoa toca ou responde —
 * quem chama é a entrada do número oficial. O item roteado foi gravado por
 * quem chamou com um id provisório (`retido:…`); na entrega o id vira o da
 * Meta, para a citação daquela mensagem (o 1/2/3 do briefing, a ponte)
 * achar a linha.
 *
 * O que sai pelo oficial e é gravado AQUI leva `metadata.canal = 'oficial'`,
 * e o teto do número principal não o conta (`limite-envio.js`).
 */
import { randomUUID } from 'node:crypto';
import { config } from '../../config.js';
import { logger } from '../../lib/logger.js';
import { supabase } from '../../lib/supabase.js';
import { sendMediaBase64, sendText } from '../evolution.js';
import { getOrCreateContact, getOrCreateConversation, saveMessage } from '../contacts.js';
import { controle } from '../controle.js';
import { whatsappOficial } from '../whatsapp-oficial.js';
import { papelDoNumero } from '../gerencia.js';
import { baixarRelatorio } from './prescrev.js';
import { primeiroNome } from './render.js';
import {
  CANAL_EVOLUTION, CANAL_OFICIAL, aprovadosDaConta, estadoDoGatilho, IDIOMA, MODELOS, camposDaEquipe, formaDoEnvio, grafiasDoNumero, horaDaUltimaEntrada, janelaAberta, pedidoDaAtualizacao,
  retidoVale, textoDoModelo,
} from './canal-regras.js';

export const MARCA_RETIDOS = 'oficial:retidos';
/** O aviso que abre a conversa não é a mensagem: não abre rodada da Leia nem conta como régua enviada. */
export const SENT_BY_AVISO = 'bot:acompanhamento:aviso';
const REPETIR_AVISO_MS = 8 * 60 * 60_000;
const DIA_MS = 86_400_000;

const oficialLigado = (canal) => canal === CANAL_OFICIAL && whatsappOficial.configurado();

// O GATILHO (`ACOMPANHAMENTO_GATILHO_MODELO`): enquanto o modelo não estiver
// aprovado na Meta, o aluno segue como estava — número principal e envio
// pausado. `conferirGatilho` roda na subida e a cada ciclo do worker; as
// funções abaixo só leem o que ele deixou em memória. Sem gatilho no `.env`,
// vale como disparado.
export const MARCA_GATILHO = 'oficial:gatilho_alunos';
let gatilho = { disparado: !config.acompanhamento.gatilhoModelo, em: null };
export const gatilhoDisparado = () => gatilho.disparado;
/** Quando o gatilho disparou (ISO), ou null: sem gatilho, ou ainda esperando. */
export const gatilhoEm = () => gatilho.em;

/** Por qual número o acompanhamento fala com o aluno agora. */
export function canalDoAluno() {
  return gatilho.disparado && oficialLigado(config.acompanhamento.canal) ? CANAL_OFICIAL : CANAL_EVOLUTION;
}
export const peloOficial = () => canalDoAluno() === CANAL_OFICIAL;
/** Os avisos da avaliação saem pelo oficial? `AVALIACAO_CANAL`, ou o canal do aluno (com o gatilho dele) quando vazia. */
export const avaliacaoPeloOficial = () => (config.avaliacao.canal ? oficialLigado(config.avaliacao.canal) : peloOficial());
/** O que vai à equipe sai pelo oficial? */
export const equipePeloOficial = () => oficialLigado(config.acompanhamento.canalEquipe);

/** A pausa do que a máquina manda ao aluno por iniciativa própria (ACOMPANHAMENTO_ENVIO_ALUNOS=false). */
export const envioAosAlunosPausado = () => !config.acompanhamento.envioAlunos || !gatilho.disparado;

/**
 * O contato deste número. O WhatsApp conhece o celular do Brasil com ou sem
 * o nono dígito, e a inscrição guarda como chegou da primeira vez: procura
 * pelas duas grafias antes de criar outro contato para a mesma pessoa.
 */
export async function contatoDoNumero(phone, nome = null) {
  const { data } = await supabase.from('wa_contacts').select('*').in('phone', grafiasDoNumero(phone)).limit(1);
  return data?.[0] ?? getOrCreateContact(phone, nome);
}

// ── os modelos aprovados na conta ──────────────────────────────────────────

let aprovados = { em: 0, nomes: new Set(), utilidade: new Set() };
const VALIDADE_DOS_APROVADOS_MS = 10 * 60_000;

/** Os nomes dos modelos APROVADOS em pt_BR. Guardado por 10 min; sem resposta da Meta, vale o último lido. */
export async function modelosAprovados({ forcar = false } = {}) {
  if (!forcar && Date.now() - aprovados.em < VALIDADE_DOS_APROVADOS_MS) return aprovados.nomes;
  try {
    const lista = await whatsappOficial.listarModelos();
    aprovados = { em: Date.now(), ...aprovadosDaConta(lista, IDIOMA) };
  } catch (err) {
    logger.warn('[oficial] Modelos da conta não lidos:', err.message);
  }
  return aprovados.nomes;
}

/**
 * Os aprovados e, entre eles, os que a Meta mantém como UTILIDADE — para o
 * envio que só sai nessa categoria (`estadoSoUtilidade`). A mesma leitura e
 * a mesma guarda de 10 min de `modelosAprovados`.
 */
export async function modelosPorCategoria(opcoes) {
  await modelosAprovados(opcoes);
  return { nomes: aprovados.nomes, utilidade: aprovados.utilidade };
}

/**
 * Confere o gatilho: disparado antes (a marca), ou o modelo aparece aprovado
 * agora. Devolve se está disparado. Falha fechada: sem conseguir ler a marca
 * ou a Meta, segue esperando. Nunca lança.
 */
export async function conferirGatilho() {
  const modelo = config.acompanhamento.gatilhoModelo;
  if (gatilho.disparado) return true;
  try {
    const marca = (await controle.lerMarcador(MARCA_GATILHO))?.valor ?? null;
    let estado = estadoDoGatilho({ modelo, marca, aprovados: null });
    if (estado === 'esperando' && oficialLigado(config.acompanhamento.canal)) {
      estado = estadoDoGatilho({ modelo, marca, aprovados: await modelosAprovados({ forcar: true }) });
    }
    if (estado === 'dispara') {
      const em = new Date().toISOString();
      if (!(await controle.carimbarMarcador(MARCA_GATILHO, { modelo, em }))) return false;
      gatilho = { disparado: true, em };
      logger.warn(`[oficial] 🔔 GATILHO DISPARADO: a Meta aprovou "${modelo}". O acompanhamento do aluno passa ao número oficial` +
        `${config.acompanhamento.envioAlunos ? ', e o envio sai da pausa' : ' (o envio segue pausado pela chave)'}.`);
    } else if (estado === 'disparado') {
      gatilho = { disparado: true, em: marca.em };
      logger.info(`[oficial] Gatilho do aluno já disparado em ${marca.em} ("${modelo}")`);
    }
  } catch (err) {
    logger.warn('[oficial] Gatilho não conferido:', err.message);
  }
  return gatilho.disparado;
}

// ── a janela de 24 h ───────────────────────────────────────────────────────

async function ultimaEntrada(contactId, { noOficial }) {
  if (!contactId) return null;
  let q = supabase.from('wa_messages').select('created_at, content_type, metadata').eq('contact_id', contactId).eq('direction', 'inbound');
  q = noOficial
    ? q.eq('metadata->>canal', CANAL_OFICIAL)
    : q.or('metadata->>canal.is.null,metadata->>canal.neq.oficial');
  const { data, error } = await q.order('created_at', { ascending: false }).limit(30);
  if (error) { logger.warn('[oficial] Última entrada não lida:', error.message); return null; }
  return horaDaUltimaEntrada(data);
}

/** Quando a pessoa escreveu pela última vez AO NÚMERO OFICIAL. */
export const ultimaEntradaNoOficial = (contactId) => ultimaEntrada(contactId, { noOficial: true });

// ── os retidos ─────────────────────────────────────────────────────────────

// Um de cada vez: ler, mudar e gravar o marcador não pode se cruzar.
let fila = Promise.resolve();
function comOsRetidos(fn) {
  const vez = fila.then(async () => {
    const todos = { ...((await controle.lerMarcador(MARCA_RETIDOS))?.valor?.porNumero ?? {}) };
    const r = await fn(todos);
    if (r?.gravar) await controle.carimbarMarcador(MARCA_RETIDOS, { porNumero: todos });
    return r?.valor;
  });
  fila = vez.catch(() => {});
  return vez;
}

const chaveDoNumero = (todos, phone) => grafiasDoNumero(phone).find(n => todos[n]) ?? String(phone);

/**
 * Guarda um item para o número. Devolve se é preciso mandar o AVISO: não,
 * enquanto o aviso anterior ainda espera o toque.
 */
function reter(phone, item, { avisar = true } = {}) {
  return comOsRetidos((todos) => {
    // Faxina: o que venceu há muito sai, para o marcador não crescer para sempre.
    for (const [n, r] of Object.entries(todos)) {
      r.itens = (r.itens ?? []).filter(i => Date.now() - Date.parse(i.em) < 15 * DIA_MS);
      if (!r.itens.length) delete todos[n];
    }
    const k = chaveDoNumero(todos, phone);
    const atual = todos[k] ?? { avisoEm: null, itens: [] };
    const esperando = atual.itens.length > 0 && atual.avisoEm && Date.now() - Date.parse(atual.avisoEm) < REPETIR_AVISO_MS;
    atual.itens = [...atual.itens.filter(i => i.chave !== item.chave), { em: new Date().toISOString(), ...item }].slice(-40);
    if (avisar && !esperando) atual.avisoEm = new Date().toISOString();
    todos[k] = atual;
    return { gravar: true, valor: avisar && !esperando };
  });
}

function tirarRetidos(phone) {
  return comOsRetidos((todos) => {
    const k = chaveDoNumero(todos, phone);
    if (!todos[k]) return { gravar: false, valor: [] };
    const itens = todos[k].itens ?? [];
    delete todos[k];
    return { gravar: true, valor: itens };
  });
}

function devolverRetidos(phone, itens) {
  if (!itens.length) return Promise.resolve();
  return comOsRetidos((todos) => {
    const k = chaveDoNumero(todos, phone);
    const atual = todos[k] ?? { avisoEm: new Date().toISOString(), itens: [] };
    atual.itens = [...itens, ...atual.itens];
    todos[k] = atual;
    return { gravar: true };
  });
}

/** O que espera o toque, por número — para o status. */
export async function retidosPendentes() {
  const todos = (await controle.lerMarcador(MARCA_RETIDOS))?.valor?.porNumero ?? {};
  return Object.entries(todos).map(([phone, r]) => ({ phone, avisoEm: r.avisoEm, itens: (r.itens ?? []).map(i => ({ chave: i.chave, em: i.em, tipo: i.tipo })) }));
}

// ── o envio pelo oficial ───────────────────────────────────────────────────

async function gravar({ phone, nome, conteudo, contentType, sentBy, id, metadata }) {
  const contato = await contatoDoNumero(phone, nome ?? null);
  const conversa = await getOrCreateConversation(contato.id);
  return saveMessage({
    conversationId: conversa.id, contactId: contato.id, direction: 'outbound', content: conteudo, contentType,
    sentBy, evolutionMsgId: id || null, status: 'sent', metadata,
  });
}

/** O conteúdo livre de um item: texto, PDF do Prescrev, mídia ou áudio. Só dentro da janela. */
async function enviarLivre(phone, item) {
  if (item.documento) {
    const arquivo = await baixarRelatorio(item.documento.relatorioId);
    return whatsappOficial.enviarDocumento(phone, {
      base64: arquivo.base64, mimetype: arquivo.mimetype ?? 'application/pdf',
      nome: arquivo.nome_arquivo ?? item.documento.nome, legenda: item.texto,
    });
  }
  if (item.midia) return whatsappOficial.enviarMidia(phone, item.midia.tipo, { ...item.midia, legenda: item.texto ?? '' });
  return whatsappOficial.enviarTexto(phone, item.texto);
}

/**
 * Manda ao aluno e grava a mensagem.
 *
 * @param {object} p
 * @param {string} p.phone
 * @param {string} p.texto - A mensagem (ou a legenda do documento).
 * @param {string} p.sentBy
 * @param {object} [p.metadata]
 * @param {string|null} [p.nome] - Primeiro nome: vai no aviso.
 * @param {{modelo: object, campos: string[]}|null} [p.pedido] - O modelo que serve a este envio fora da janela.
 * @param {{relatorioId: string, nome: string}|null} [p.documento] - PDF publicado no Prescrev.
 * @param {boolean} [p.abertura] - A máquina está iniciando a conversa (portão das aberturas, na Evolution).
 * @param {string} [p.chave] - O que este envio substitui entre os retidos. Padrão: a mensagem da vez.
 * @returns {Promise<{id: string|null, canal: string, forma: 'livre'|'modelo'|'aviso'}>}
 */
export async function enviarAoAluno({ phone, texto, sentBy, metadata = {}, nome = null, pedido = null, documento = null, abertura = false, chave = null, oficial = peloOficial() }) {
  const contentType = documento ? 'document' : 'text';
  const meta = documento ? { ...metadata, arquivo: documento.nome } : metadata;

  if (!oficial) {
    let r;
    if (documento) {
      const arquivo = await baixarRelatorio(documento.relatorioId);
      r = await sendMediaBase64(phone, {
        base64: arquivo.base64, mimetype: arquivo.mimetype ?? 'application/pdf',
        fileName: arquivo.nome_arquivo ?? documento.nome, caption: texto, mediatype: 'document',
      }, { abertura });
    } else {
      r = await sendText(phone, texto, { abertura });
    }
    const id = r?.key?.id || null;
    await gravar({ phone, conteudo: texto, contentType, sentBy, id, metadata: meta });
    return { id, canal: CANAL_EVOLUTION, forma: 'livre' };
  }

  const contato = await contatoDoNumero(phone, null);
  let aberta = janelaAberta(await ultimaEntradaNoOficial(contato.id));
  const noOficial = { ...meta, canal: CANAL_OFICIAL };

  if (aberta) {
    try {
      const r = await enviarLivre(phone, { texto, documento });
      await gravar({ phone, conteudo: texto, contentType, sentBy, id: r.id, metadata: noOficial });
      return { id: r.id, canal: CANAL_OFICIAL, forma: 'livre' };
    } catch (err) {
      // 131047: a janela fechou entre a leitura e o envio. Segue pelo modelo.
      if (err.codigo !== 131047) throw err;
      aberta = false;
    }
  }

  const f = formaDoEnvio({ aberta, pedido, aprovados: await modelosAprovados(), nome });
  if (!f.forma) {
    const erro = new Error('Sem modelo aprovado na Meta para abrir a conversa: o envio espera a aprovação.');
    erro.semModelo = true;
    throw erro;
  }

  const corpo = textoDoModelo(f.modelo, f.campos);
  if (f.forma === 'modelo') {
    const r = await whatsappOficial.enviarModelo(phone, f.modelo.nome, IDIOMA, f.campos, f.modelo.nomeados);
    await gravar({ phone, conteudo: corpo, contentType: 'text', sentBy, id: r.id, metadata: { ...noOficial, modelo: f.modelo.nome } });
    return { id: r.id, canal: CANAL_OFICIAL, forma: 'modelo' };
  }

  // Aviso: o conteúdo espera o toque. Retém ANTES de mandar — se o resto
  // falhar, a pessoa que tocar ainda recebe.
  const item = {
    chave: chave ?? (documento ? `relatorio:${documento.relatorioId}` : 'mensagem'),
    tipo: documento ? 'documento' : 'texto', texto, documento,
    gravar: { sentBy, metadata: noOficial, contentType },
  };
  await reter(contato.phone ?? phone, item, { avisar: false });
  // Cada frente do aluno tem o seu aviso (o do relatório diz que é o relatório): sai sempre.
  const r = await whatsappOficial.enviarModelo(phone, f.modelo.nome, IDIOMA, f.campos, f.modelo.nomeados);
  await gravar({
    phone, conteudo: corpo, contentType: 'text', sentBy: SENT_BY_AVISO, id: r.id,
    metadata: { canal: CANAL_OFICIAL, modelo: f.modelo.nome, retido: metadata.acompanhamento ?? metadata.avaliacao ?? true },
  });
  return { id: r.id, canal: CANAL_OFICIAL, forma: 'aviso' };
}

/**
 * A pessoa tocou no botão ou respondeu: o que estava retido para ela sai
 * agora, na ordem. Devolve `{ entregues, vencidos }`, ou null se não havia
 * nada. Se um envio falha, ele e os seguintes voltam a esperar, e o erro sobe.
 */
export async function soltarRetidos(phone) {
  const itens = await tirarRetidos(phone);
  if (!itens.length) return null;
  let entregues = 0, vencidos = 0;
  for (let i = 0; i < itens.length; i++) {
    const item = itens[i];
    if (!retidoVale(item)) { vencidos++; continue; }
    try {
      const r = await enviarLivre(phone, item);
      if (item.gravar) {
        await gravar({
          phone, conteudo: item.texto, contentType: item.gravar.contentType ?? 'text', sentBy: item.gravar.sentBy, id: r.id,
          metadata: { ...(item.gravar.metadata ?? {}), liberado: true },
        });
      } else if (item.provisorio) {
        // Quem chamou já gravou, com o id provisório: agora ele vira o da Meta.
        const { data: linha } = await supabase.from('wa_messages').update({ evolution_msg_id: r.id })
          .eq('evolution_msg_id', item.provisorio).select('id, metadata').maybeSingle();
        // O prazo do encaminhamento conta daqui.
        if (linha) await supabase.from('wa_messages').update({ metadata: { ...(linha.metadata ?? {}), entregue_em: new Date().toISOString() } }).eq('id', linha.id);
      }
      entregues++;
    } catch (err) {
      await devolverRetidos(phone, itens.slice(i).filter(x => retidoVale(x))).catch(() => {});
      throw err;
    }
  }
  if (entregues) logger.info(`[oficial] ${entregues} retido(s) entregue(s) a ${phone}`);
  return { entregues, vencidos };
}

/** O texto gravado é o texto enviado, e o destinatário é da equipe: dá para reter e avisar. */
const RECUPERAVEIS = ['bot:briefing', 'bot:agenda_testes', 'bot:agenda_encontros', 'bot:gerencia', 'bot:pa'];

/**
 * A Meta aceitou o texto livre e o recusou DEPOIS (131047, fora da janela):
 * o texto à equipe passa a retido e o aviso sai. Devolve se recuperou.
 */
export async function recuperarRecusada(msg, phone) {
  if (!RECUPERAVEIS.includes(msg.sent_by) || msg.content_type !== 'text' || !msg.content || msg.metadata?.modelo) return false;
  if (!(await modelosAprovados()).has(MODELOS.agendaEquipe.nome)) return false;
  const destino = await destinoOficial(phone);
  if (destino?.tipo !== 'equipe') return false;
  const provisorio = `retido:${randomUUID()}`;
  // Só um aviso de falha leva: o id troca uma vez.
  const { data: minha, error } = await supabase.from('wa_messages')
    .update({ evolution_msg_id: provisorio, status: 'sent', metadata: { ...(msg.metadata ?? {}), recusada_em: new Date().toISOString() } })
    .eq('id', msg.id).eq('evolution_msg_id', msg.evolution_msg_id).select('id').maybeSingle();
  if (error) throw new Error(error.message);
  if (!minha) return true;
  const avisar = await reter(phone, { chave: provisorio, tipo: 'texto', texto: msg.content, provisorio });
  if (avisar) await whatsappOficial.enviarModelo(phone, MODELOS.agendaEquipe.nome, IDIOMA, camposDaEquipe({ nome: destino.nome, texto: msg.content }));
  logger.info(`[oficial] Recusada pela janela, agora retida para ${phone}${avisar ? ', com aviso' : ''}`);
  return true;
}

/** Joga fora o que esperava o toque (a pessoa pediu para sair ou pausar). */
export const descartarRetidos = (phone) => tirarRetidos(phone).then(() => {}, () => {});

/** Resposta a quem acabou de escrever ao número oficial: texto livre, gravado. */
export async function responderNoOficial({ phone, texto, sentBy = 'bot', metadata = {} }) {
  const r = await whatsappOficial.enviarTexto(phone, texto);
  await gravar({ phone, conteudo: texto, contentType: 'text', sentBy, id: r.id, metadata: { ...metadata, canal: CANAL_OFICIAL } });
  return r;
}

// ── o roteamento do que sai pelo `evolution.js` ────────────────────────────

const VALIDADE_DAS_LISTAS_MS = 5 * 60_000;
let listas = { em: 0, equipe: new Map(), alunos: new Map() }; // últimos 8 dígitos → { nome }

async function lerListas() {
  if (Date.now() - listas.em < VALIDADE_DAS_LISTAS_MS) return listas;
  const oito = (n) => String(n ?? '').replace(/\D/g, '').slice(-8);
  try {
    const [{ data: equipe }, { data: inscricoes }] = await Promise.all([
      supabase.from('acomp_equipe').select('phone, nome'),
      supabase.from('acomp_inscricoes').select('phone, cliente_id').eq('status', 'ativa'),
    ]);
    const nomes = new Map();
    const clientes = (inscricoes ?? []).map(i => i.cliente_id);
    if (clientes.length) {
      const { data: fichas } = await supabase.from('acomp_fichas').select('cliente_id, primeiro_nome:ficha->aluno->>primeiro_nome').in('cliente_id', clientes);
      for (const f of fichas ?? []) nomes.set(f.cliente_id, f.primeiro_nome ?? null);
    }
    const aviso = config.acompanhamento.avisoSessoes?.telefone;
    listas = {
      em: Date.now(),
      equipe: new Map([
        ...(equipe ?? []).map(m => [oito(m.phone), { nome: primeiroNome(m.nome) || null }]),
        ...(aviso ? [[oito(aviso), { nome: null }]] : []),
      ]),
      alunos: new Map((inscricoes ?? []).map(i => [oito(i.phone), { nome: nomes.get(i.cliente_id) ?? null }])),
    };
  } catch (err) {
    logger.warn('[oficial] Listas do roteamento não lidas:', err.message);
  }
  return listas;
}

/**
 * Para onde vai um envio feito pelo `evolution.js`: `equipe`, `aluno` ou
 * null (segue pelo principal).
 *
 *   equipe  quem ativou o EQUIPE, gerente, coordenação, consultor e o
 *           responsável pelos avisos de operação
 *   aluno   inscrição ativa no acompanhamento que NÃO escreveu ao número
 *           principal nas últimas 24 h — é a ponte do professor, ou outra
 *           abertura. Quem está conversando pelo principal é respondido lá.
 */
export async function destinoOficial(phone) {
  const oito = String(phone ?? '').replace(/\D/g, '').slice(-8);
  if (oito.length < 8) return null;
  const soPara = config.acompanhamento.canalEquipeSoPara ?? [];
  if (equipePeloOficial() && (!soPara.length || soPara.includes(oito))) {
    const l = await lerListas();
    if (l.equipe.has(oito)) return { tipo: 'equipe', nome: l.equipe.get(oito).nome };
    if (await papelDoNumero(phone).catch(() => null)) return { tipo: 'equipe', nome: null };
  }
  if (peloOficial()) {
    const l = await lerListas();
    if (!l.alunos.has(oito)) return null;
    const contato = await contatoDoNumero(phone, null);
    const noPrincipal = await ultimaEntrada(contato.id, { noOficial: false });
    if (noPrincipal && Date.now() - Date.parse(noPrincipal) < DIA_MS) return null;
    return { tipo: 'aluno', nome: l.alunos.get(oito).nome };
  }
  return null;
}

/**
 * O envio do `evolution.js` que desvia para o número oficial. Devolve null
 * quando não é o caso (segue pela Evolution), ou a resposta no formato dela.
 *
 * @param {string} phone
 * @param {{texto?: string, midia?: {tipo: string, base64: string, mimetype: string, nome?: string}}} conteudo
 */
export async function enviarRoteado(phone, { texto = '', midia = null }) {
  const destino = await destinoOficial(phone);
  if (!destino) return null;

  const contato = await contatoDoNumero(phone, null);
  const para = contato.phone ?? phone;
  if (janelaAberta(await ultimaEntradaNoOficial(contato.id))) {
    try {
      const r = midia
        ? await whatsappOficial.enviarMidia(para, midia.tipo, { ...midia, legenda: texto })
        : await whatsappOficial.enviarTexto(para, texto);
      return { key: { id: r.id }, canal: CANAL_OFICIAL };
    } catch (err) {
      if (err.codigo !== 131047) throw err;
    }
  }

  // Fora da janela: a mídia sobe já (o id vale 30 dias) e o item espera o toque.
  const doAluno = destino.tipo === 'equipe' ? null : pedidoDaAtualizacao({ nome: destino.nome, professor: null, situacao: 'ponte' });
  const modelo = destino.tipo === 'equipe' ? MODELOS.agendaEquipe : MODELOS.atualizacao;
  if ((destino.tipo !== 'equipe' && !doAluno) || !(await modelosAprovados()).has(modelo.nome)) {
    const erro = new Error(`Sem o modelo "${modelo.nome}" aprovado na Meta: o envio a ${destino.tipo} espera.`);
    erro.semModelo = true;
    throw erro;
  }
  const provisorio = `retido:${randomUUID()}`;
  const item = { chave: provisorio, tipo: midia ? midia.tipo : 'texto', texto, provisorio };
  if (midia) item.midia = { tipo: midia.tipo, nome: midia.nome ?? null, midiaId: await whatsappOficial.subirMidia(midia) };
  const avisar = await reter(para, item);
  if (avisar) {
    const campos = destino.tipo === 'equipe' ? camposDaEquipe({ nome: destino.nome, texto }) : doAluno.campos;
    await whatsappOficial.enviarModelo(para, modelo.nome, IDIOMA, campos);
  }
  logger.info(`[oficial] Para ${destino.tipo} ${para}: retido${avisar ? ', com aviso' : ' (o aviso anterior ainda espera)'}`);
  return { key: { id: provisorio }, canal: CANAL_OFICIAL, retido: true };
}
