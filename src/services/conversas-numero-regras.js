/**
 * src/services/conversas-numero-regras.js
 * PURO. Por qual número cada mensagem passou, e quem pode ver o quê no painel.
 *
 * A conversa é uma por contato (`wa_conversations`), e desde 30/11/2026 ela
 * mistura o que anda pelo número principal (Evolution) com o que anda pelo
 * número oficial (Cloud API). O painel separa as duas coisas em abas, pela
 * mensagem — a conversa continua uma só, e nada muda para a Leia nem para os
 * workers.
 *
 * Uma mensagem é do número oficial quando:
 *   - foi gravada com `metadata.canal = 'oficial'` (`acompanhamento/canal.js`
 *     e `entrada-oficial.js`); ou
 *   - o id dela é da Meta (`wamid.…`) ou o provisório de um retido
 *     (`retido:…`): é o que sai pelo desvio do `evolution.js` (briefing,
 *     agendas, gerência, a resposta do consultor ao aluno do acompanhamento),
 *     gravado por quem chamou, sem a marca do canal. A Evolution não usa
 *     nenhum dos dois prefixos.
 */

export const NUMERO_PRINCIPAL = 'principal';
export const NUMERO_OFICIAL = 'oficial';

/** A chave que abre a aba do número oficial. Administrador tem todas. */
export const PERMISSAO_OFICIAL = 'conversas_oficial';
export const PERMISSOES = [PERMISSAO_OFICIAL];

/** O mesmo critério de `ehDoOficial`, para o `.or()` do PostgREST. */
export const FILTRO_OFICIAL = 'metadata->>canal.eq.oficial,evolution_msg_id.like.wamid.*,evolution_msg_id.like.retido:*';

/** @param {{metadata?: object|null, canal?: string|null, evolution_msg_id?: string|null}} m */
export function ehDoOficial(m) {
  if (!m) return false;
  if ((m.metadata?.canal ?? m.canal) === NUMERO_OFICIAL) return true;
  const id = String(m.evolution_msg_id ?? '');
  return id.startsWith('wamid.') || id.startsWith('retido:');
}

/** O número pedido na query: só `oficial` muda alguma coisa. */
export const numeroPedido = (valor) => (valor === NUMERO_OFICIAL ? NUMERO_OFICIAL : NUMERO_PRINCIPAL);

/** Só chaves conhecidas, sem repetição. */
export function permissoesValidas(lista) {
  return [...new Set((Array.isArray(lista) ? lista : []).filter(p => PERMISSOES.includes(p)))];
}

/** As chaves de um usuário: o administrador tem todas, o consultor as que recebeu. */
export function permissoesDoUsuario(papel, concedidas) {
  return papel === 'admin' ? [...PERMISSOES] : permissoesValidas(concedidas);
}

/** @param {{papel?: string, permissoes?: string[]}|null} usuario */
export function podeVer(usuario, chave) {
  if (!usuario) return false;
  return usuario.papel === 'admin' || (usuario.permissoes ?? []).includes(chave);
}

/**
 * Das conversas que têm mensagem do oficial, as que só têm mensagem dele:
 * não entram na aba do número principal.
 *
 * @param {Iterable<number>} comOficial - ids das conversas com mensagem do oficial.
 * @param {Array<object>} mensagens - as mensagens dessas conversas.
 * @returns {Set<number>} as que têm ao menos uma mensagem do principal.
 */
export function comMensagemDoPrincipal(comOficial, mensagens) {
  const alvo = new Set(comOficial);
  const tem = new Set();
  for (const m of mensagens) {
    if (alvo.has(m.conversation_id) && !ehDoOficial(m)) tem.add(m.conversation_id);
  }
  return tem;
}
