/**
 * src/services/whatsapp-oficial.js
 * Cliente da API oficial do WhatsApp (Cloud API, direto com a Meta).
 *
 * ENSAIO (27/11/2026). É o primeiro passo da Fase 4 do PLANO_API_OFICIAL.md:
 * enviar um modelo, responder dentro das 24 h e ler o que a Meta avisa, com
 * o número de teste que ela fornece. Nada do atendimento passa por aqui — a
 * Leia, o painel, a fila e o número alternativo seguem na Evolution. Sem as
 * variáveis `WA_OFICIAL_*` nada disto funciona, e nada do resto muda.
 *
 * Não há pista, portão nem "digitando": aqui o ritmo não é o risco, e o
 * ensaio envia uma mensagem por comando.
 */
import { config } from '../config.js';
import { logger } from '../lib/logger.js';
import { corpoDaMidia, corpoDaReacao, corpoDoContato, corpoDoDocumento, corpoDoModelo, corpoDoTexto } from './whatsapp-oficial-regras.js';

const cfg = () => config.whatsappOficial;

/** Dá para ENVIAR? Precisa do token e do id do número. */
export const configurado = () => Boolean(cfg().token && cfg().numeroId);

async function graph(caminho, { method = 'GET', corpo } = {}) {
  if (!cfg().token) throw new Error('API oficial sem token (WA_OFICIAL_TOKEN)');

  const res = await fetch(`${cfg().graphUrl}/${cfg().versao}${caminho}`, {
    method,
    headers: {
      Authorization: `Bearer ${cfg().token}`,
      ...(corpo ? { 'Content-Type': 'application/json' } : {}),
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
    signal: AbortSignal.timeout(30_000),
  });

  const dados = await res.json().catch(() => ({}));
  if (!res.ok) {
    // O erro da Meta vem estruturado, e o código é o que diz o que houve
    // (131047 = fora da janela de 24 h; 131030 = destinatário fora da lista
    // do número de teste; 190 = token vencido).
    const e = dados?.error || {};
    const detalhe = e.error_data?.details || e.message || `HTTP ${res.status}`;
    const erro = new Error(`Meta ${e.code ?? res.status}: ${detalhe}`);
    erro.codigo = e.code ?? null;
    erro.http = res.status;
    throw erro;
  }
  return dados;
}

async function enviar(corpo, descricao) {
  if (!configurado()) throw new Error('API oficial não configurada (WA_OFICIAL_TOKEN e WA_OFICIAL_PHONE_ID)');
  const r = await graph(`/${cfg().numeroId}/messages`, { method: 'POST', corpo });
  const id = r?.messages?.[0]?.id || null;
  logger.info(`[oficial] ${descricao} → ${corpo.to} (id ${id})`);
  // `waId` é como a Meta conhece o destinatário — em celular brasileiro pode
  // voltar sem o 9, e é por ele que os avisos de status chegam.
  return { id, waId: r?.contacts?.[0]?.wa_id || null, bruto: r };
}

/** Abre conversa com um modelo aprovado. */
export function enviarModelo(telefone, nome, idioma, campos = [], nomes = null) {
  return enviar(corpoDoModelo(telefone, nome, idioma, campos, nomes), `modelo "${nome}" (${idioma})`);
}

/** Texto livre: a Meta só aceita se a pessoa escreveu nas últimas 24 h. */
export function enviarTexto(telefone, texto) {
  return enviar(corpoDoTexto(telefone, texto), `texto (${String(texto).length} chars)`);
}

/**
 * Sobe um arquivo à Meta e devolve o id dele, que vale 30 dias. É o que o
 * envio de documento pede: a Cloud API não aceita o arquivo no corpo.
 */
export async function subirMidia({ base64, mimetype, nome }) {
  if (!configurado()) throw new Error('API oficial não configurada (WA_OFICIAL_TOKEN e WA_OFICIAL_PHONE_ID)');
  const form = new FormData();
  form.append('messaging_product', 'whatsapp');
  form.append('type', mimetype);
  form.append('file', new Blob([Buffer.from(base64, 'base64')], { type: mimetype }), nome || 'arquivo');
  const res = await fetch(`${cfg().graphUrl}/${cfg().versao}/${cfg().numeroId}/media`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg().token}` },
    body: form,
    signal: AbortSignal.timeout(60_000),
  });
  const dados = await res.json().catch(() => ({}));
  if (!res.ok || !dados.id) {
    const e = dados?.error || {};
    const erro = new Error(`Meta ${e.code ?? res.status}: ${e.error_data?.details || e.message || 'arquivo não aceito'}`);
    erro.codigo = e.code ?? null;
    throw erro;
  }
  return dados.id;
}

/** Documento (PDF) com legenda. Como o texto livre: só dentro da janela de 24 h. */
export async function enviarDocumento(telefone, { base64, mimetype = 'application/pdf', nome, legenda = '' }) {
  const midiaId = await subirMidia({ base64, mimetype, nome });
  return enviar(corpoDoDocumento(telefone, { midiaId, nome, legenda }), `documento "${nome}"`);
}

/**
 * Mídia de qualquer tipo (`image`, `video`, `document`, `audio`): com o
 * `midiaId` de quem já subiu, ou com o base64, que sobe agora.
 */
export async function enviarMidia(telefone, tipo, { midiaId = null, base64, mimetype, nome, legenda = '' }) {
  const id = midiaId ?? await subirMidia({ base64, mimetype, nome });
  return enviar(corpoDaMidia(telefone, tipo, { midiaId: id, nome, legenda }), `${tipo}${nome ? ` "${nome}"` : ''}`);
}

/** Reage a uma mensagem que a pessoa mandou a este número. */
export function enviarReacao(telefone, mensagemId, emoji) {
  return enviar(corpoDaReacao(telefone, mensagemId, emoji), `reação ${emoji || '(retirada)'}`);
}

/**
 * Baixa a mídia de uma mensagem RECEBIDA. A Meta dá o endereço pelo id, e
 * ele vence em 5 minutos: pede e baixa na hora.
 * @returns {Promise<{base64: string, mimetype: string}>}
 */
export async function baixarMidia(midiaId) {
  const info = await graph(`/${midiaId}`);
  if (!info?.url) throw new Error('a Meta não devolveu o endereço da mídia');
  const res = await fetch(info.url, { headers: { Authorization: `Bearer ${cfg().token}` }, signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`mídia não baixada (HTTP ${res.status})`);
  return {
    base64: Buffer.from(await res.arrayBuffer()).toString('base64'),
    mimetype: String(info.mime_type || res.headers.get('content-type') || 'application/octet-stream').split(';')[0].trim(),
  };
}

/** Um cartão de contato, para a pessoa salvar o número com um toque. Só dentro da janela. */
export function enviarContato(telefone, { nome, numero }) {
  return enviar(corpoDoContato(telefone, { nome, numero }), `contato "${nome}"`);
}

/** Como a Meta vê o número: nome de exibição, qualidade e limite. */
export function infoDoNumero() {
  if (!cfg().numeroId) throw new Error('falta WA_OFICIAL_PHONE_ID');
  const campos = 'display_phone_number,verified_name,quality_rating,code_verification_status,name_status,messaging_limit_tier';
  return graph(`/${cfg().numeroId}?fields=${campos}`);
}

/** Os modelos da conta, com o estado e a categoria que a Meta deu a cada um. */
export async function listarModelos() {
  if (!cfg().contaId) throw new Error('falta WA_OFICIAL_WABA_ID');
  const r = await graph(`/${cfg().contaId}/message_templates?fields=name,status,category,language,rejected_reason&limit=200`);
  return r?.data || [];
}

/**
 * A BIBLIOTECA de modelos da Meta: os prontos, já aprovados (utility e
 * authentication), que se copiam para a conta sem passar pela análise.
 * Os filtros são os da Graph API: `search` (texto), `topic`, `usecase`,
 * `industry`, `language`. Devolve nome, categoria, tópico, caso de uso,
 * corpo, campos e botões de cada um.
 */
export async function bibliotecaDeModelos({ busca = '', idioma = 'pt_BR', topico = '', uso = '', setor = '', limite = 200 } = {}) {
  if (!cfg().contaId) throw new Error('falta WA_OFICIAL_WABA_ID');
  const q = new URLSearchParams({ limit: String(limite) });
  if (busca) q.set('search', busca);
  if (idioma) q.set('language', idioma);
  if (topico) q.set('topic', topico);
  if (uso) q.set('usecase', uso);
  if (setor) q.set('industry', setor);
  const itens = [];
  let caminho = `/message_template_library?${q}`;
  for (let pagina = 0; caminho && pagina < 20; pagina++) {
    const r = await graph(caminho);
    itens.push(...(r?.data || []));
    const depois = r?.paging?.next ? r.paging.cursors?.after : null;
    caminho = depois ? `/message_template_library?${q}&after=${encodeURIComponent(depois)}` : null;
  }
  return itens;
}

/**
 * Submete um modelo à aprovação da Meta (até 24 h). Só corpo de texto, com
 * {{1}}, {{2}}… opcionais — e aí a Meta exige um exemplo de cada campo.
 * A categoria é um pedido: quem decide é ela, e a decisão volta em `modelos`.
 *
 * @param {object} p
 * @param {string} p.nome - minúsculas, dígitos e sublinhado.
 * @param {'UTILITY'|'MARKETING'} p.categoria
 * @param {string} p.idioma - `pt_BR`.
 * @param {string} p.corpo
 * @param {string[]} [p.exemplos] - Um valor de exemplo por campo, em ordem.
 * @param {string[]} [p.botoes] - Respostas rápidas (até 3), só o texto.
 */
export function criarModelo({ nome, categoria, idioma, corpo, exemplos = [], botoes = [], cabecalho = '' }) {
  if (!cfg().contaId) throw new Error('falta WA_OFICIAL_WABA_ID');
  if (!/^[a-z0-9_]+$/.test(nome || '')) throw new Error('nome do modelo: só minúsculas, dígitos e sublinhado');

  const campos = new Set(String(corpo).match(/\{\{\d+\}\}/g) || []).size;
  if (campos !== exemplos.length) throw new Error(`o corpo tem ${campos} campo(s) e vieram ${exemplos.length} exemplo(s)`);

  const components = [...(cabecalho ? [{ type: 'HEADER', format: 'TEXT', text: cabecalho }] : []), {
    type: 'BODY',
    text: corpo,
    ...(campos ? { example: { body_text: [exemplos.map(String)] } } : {}),
  }];
  if (botoes.length) {
    components.push({ type: 'BUTTONS', buttons: botoes.slice(0, 3).map(text => ({ type: 'QUICK_REPLY', text })) });
  }

  return graph(`/${cfg().contaId}/message_templates`, {
    method: 'POST',
    corpo: { name: nome, category: categoria, language: idioma, components },
  });
}

/**
 * Registra o número na Cloud API. É o passo que falta depois de adicionar e
 * verificar (SMS ou ligação) um número de verdade na conta: sem ele o número
 * fica "pendente" e não envia. O PIN de 6 dígitos passa a ser o da
 * verificação em duas etapas do número — é exigido para desfazer.
 */
export function registrarNumero(pin) {
  if (!cfg().numeroId) throw new Error('falta WA_OFICIAL_PHONE_ID');
  if (!/^\d{6}$/.test(String(pin || ''))) throw new Error('o PIN tem 6 dígitos');
  return graph(`/${cfg().numeroId}/register`, {
    method: 'POST',
    corpo: { messaging_product: 'whatsapp', pin: String(pin) },
  });
}

/**
 * Liga os avisos da CONTA ao app. A conta de teste já vem ligada; uma conta
 * nova, criada para o número de verdade, não — e aí o webhook fica mudo.
 */
export function assinarAvisos() {
  if (!cfg().contaId) throw new Error('falta WA_OFICIAL_WABA_ID');
  return graph(`/${cfg().contaId}/subscribed_apps`, { method: 'POST' });
}

export const whatsappOficial = {
  configurado, enviarModelo, enviarTexto, enviarDocumento, enviarMidia, enviarReacao, baixarMidia, enviarContato, subirMidia, infoDoNumero, listarModelos, bibliotecaDeModelos, criarModelo, registrarNumero, assinarAvisos,
};
