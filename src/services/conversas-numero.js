/**
 * src/services/conversas-numero.js
 * As abas de Conversas do painel: número principal e número oficial.
 *
 * As regras (o que é mensagem do oficial, quem pode ver) estão em
 * `conversas-numero-regras.js`. Aqui ficam as duas coisas que tocam o banco:
 *
 *   - as permissões por consultor, no marcador `crm:permissoes` de
 *     `crm_controle` (`{ porUsuario: { "<id>": ["conversas_oficial"] } }`).
 *     Sem migration: a coluna em `crm_users` exigiria rodar SQL à mão antes do
 *     deploy. Falha FECHADA: marcador ilegível = ninguém além do administrador;
 *   - o índice, em memória, das conversas que têm mensagem do oficial. É
 *     incremental (só lê o que chegou depois da última leitura) e se refaz do
 *     zero a cada subida do backend.
 */
import { supabase } from '../lib/supabase.js';
import { logger } from '../lib/logger.js';
import { controle } from './controle.js';
import {
  FILTRO_OFICIAL, comMensagemDoPrincipal, permissoesDoUsuario, permissoesValidas,
} from './conversas-numero-regras.js';

export const MARCA_PERMISSOES = 'crm:permissoes';
const PAGINA = 1000;

// ── permissões ─────────────────────────────────────────────────────────────

const VALIDADE_PERMISSOES_MS = 15_000;
let permissoes = { em: 0, porUsuario: {} };

async function lerPermissoes({ fresco = false } = {}) {
  if (!fresco && Date.now() - permissoes.em < VALIDADE_PERMISSOES_MS) return permissoes.porUsuario;
  const marca = await controle.lerMarcador(MARCA_PERMISSOES);
  permissoes = { em: Date.now(), porUsuario: marca?.valor?.porUsuario ?? {} };
  return permissoes.porUsuario;
}

/** As chaves de um usuário do painel. */
export async function permissoesDe({ id, papel }) {
  if (papel === 'admin') return permissoesDoUsuario(papel, []);
  const porUsuario = await lerPermissoes();
  return permissoesDoUsuario(papel, porUsuario[String(id)]);
}

/** As chaves concedidas a cada consultor, para a tela de Ajustes. */
export const permissoesConcedidas = () => lerPermissoes({ fresco: true });

/** Troca as chaves de um consultor. Devolve as que ficaram. */
export async function gravarPermissoes(usuarioId, lista) {
  const porUsuario = { ...(await lerPermissoes({ fresco: true })) };
  const validas = permissoesValidas(lista);
  if (validas.length) porUsuario[String(usuarioId)] = validas;
  else delete porUsuario[String(usuarioId)];
  if (!(await controle.carimbarMarcador(MARCA_PERMISSOES, { porUsuario }))) {
    throw new Error('Não deu para gravar as permissões.');
  }
  permissoes = { em: Date.now(), porUsuario };
  return validas;
}

// ── o índice das conversas do oficial ──────────────────────────────────────

const VALIDADE_INDICE_MS = 10_000;
const VALIDADE_SO_OFICIAL_MS = 60_000;

/** conversa → hora da última mensagem do oficial. */
const ultimaDoOficial = new Map();
/** Conversas com mensagem do oficial que também têm do principal: não muda mais. */
const temPrincipal = new Set();
let lidoAte = null;
let indiceEm = 0;
let soOficial = { em: 0, ids: new Set() };

async function atualizarIndice() {
  if (Date.now() - indiceEm < VALIDADE_INDICE_MS) return;
  // Cada página parte da última linha vista. `lidoAte` vai em milissegundos
  // (o banco guarda microssegundos): a última linha pode ser relida, e reler
  // não muda nada.
  for (;;) {
    let q = supabase.from('wa_messages').select('conversation_id, created_at')
      .or(FILTRO_OFICIAL).order('created_at', { ascending: true }).limit(PAGINA);
    if (lidoAte) q = q.gt('created_at', lidoAte);
    const { data, error } = await q;
    if (error) throw new Error(`wa_messages: ${error.message}`);
    for (const m of data) {
      if (m.conversation_id != null) ultimaDoOficial.set(m.conversation_id, m.created_at);
    }
    if (data.length) lidoAte = new Date(data.at(-1).created_at).toISOString();
    if (data.length < PAGINA) break;
  }
  indiceEm = Date.now();
}

/**
 * As conversas com mensagem do número oficial, da mais recente para a mais
 * antiga.
 * @returns {Promise<Array<{id: number, ultima: string}>>}
 */
export async function conversasDoOficial() {
  await atualizarIndice();
  return [...ultimaDoOficial].map(([id, ultima]) => ({ id, ultima }))
    .sort((a, b) => Date.parse(b.ultima) - Date.parse(a.ultima));
}

/**
 * As conversas que só têm mensagem do oficial: ficam fora da aba do número
 * principal. Em caso de erro devolve o que sabia — a aba do principal não
 * pode cair por causa deste índice.
 * @returns {Promise<Set<number>>}
 */
export async function conversasSoDoOficial() {
  if (Date.now() - soOficial.em < VALIDADE_SO_OFICIAL_MS) return soOficial.ids;
  try {
    await atualizarIndice();
    const aConferir = [...ultimaDoOficial.keys()].filter(id => !temPrincipal.has(id));
    for (let i = 0; i < aConferir.length; i += 100) {
      const lote = aConferir.slice(i, i + 100);
      const mensagens = [];
      for (let de = 0; ; de += PAGINA) {
        const { data, error } = await supabase.from('wa_messages')
          .select('conversation_id, evolution_msg_id, canal:metadata->>canal')
          .in('conversation_id', lote).order('id', { ascending: true }).range(de, de + PAGINA - 1);
        if (error) throw new Error(`wa_messages: ${error.message}`);
        mensagens.push(...data);
        if (data.length < PAGINA) break;
      }
      for (const id of comMensagemDoPrincipal(lote, mensagens)) temPrincipal.add(id);
    }
    soOficial = { em: Date.now(), ids: new Set(aConferir.filter(id => !temPrincipal.has(id))) };
  } catch (err) {
    logger.warn('[crm] Conversas só do número oficial não conferidas:', err.message);
  }
  return soOficial.ids;
}

export const conversasNumero = {
  permissoesDe, permissoesConcedidas, gravarPermissoes, conversasDoOficial, conversasSoDoOficial,
};
