/**
 * src/services/acompanhamento/informativo-alunos.js
 * O informativo da mudança de número a quem JÁ ativou o acompanhamento.
 *
 * Pedido do responsável em 28/11/2026. Quem ativou mandou o código ao número
 * principal e conhece só ele; a régua passa a chegar pelo segundo número
 * (11 98222-6548, API oficial). Antes da primeira mensagem por lá, cada
 * inscrição ATIVA recebe UMA vez o modelo `acomp_numero_novo`: quem é, que
 * as mensagens e os relatórios passam a chegar por ali, o pedido de salvar o
 * número e o botão "Combinado" — o toque abre a janela de 24 h.
 *
 * Roda no ciclo dos encaminhamentos, dentro da janela de contato, e só com o
 * canal do aluno no oficial. Nasce DESLIGADO: liga com
 * `ACOMPANHAMENTO_INFORMATIVO_ALUNOS=true`. NÃO depende da pausa do envio ao
 * aluno (`ACOMPANHAMENTO_ENVIO_ALUNOS`): é ele que apresenta o número, e
 * pode sair antes de a régua voltar. Quem já recebeu fica no marcador
 * `oficial:informativo_alunos`; quem ativar depois, pelo número novo, não
 * precisa — o aceite já diz.
 */
import { config } from '../../config.js';
import { logger } from '../../lib/logger.js';
import { supabase } from '../../lib/supabase.js';
import { controle } from '../controle.js';
import { dentroDaJanela } from '../followup.js';
import { estaSuprimido } from '../campanhas.js';
import { SENT_BY_REGUA } from './conversa.js';
import { enviarAoAluno, gatilhoEm, peloOficial } from './canal.js';
import { MODELOS, textoDoModelo } from './canal-regras.js';

export const MARCA = 'oficial:informativo_alunos';
/**
 * Por ciclo. Cabe todo mundo de uma vez (29 inscrições em 02/12/2026): a
 * régua de cada aluno espera o informativo dele, e quanto antes ele sair,
 * antes a régua volta.
 */
export const LOTE = 40;

/**
 * Quem recebe neste ciclo. PURA.
 * @param {{cliente_id: string, phone: string, ativado_em?: string}[]} ativas
 * @param {Record<string, string>} enviados - cliente_id → quando saiu
 * @param {Map<string, string|null>} nomes - cliente_id → primeiro nome
 * @param {string|null} [desde] - Quando o aluno passou ao número novo (o gatilho). Quem ativou depois
 *   disso já ativou por ele, e não recebe: o aceite já disse.
 */
export function quemRecebe(ativas, enviados, nomes, lote = LOTE, desde = null) {
  const lista = [];
  for (const i of ativas) {
    if (enviados[i.cliente_id]) continue;
    if (!ehDeAntesDaMudanca(i, desde)) continue;
    const nome = String(nomes.get(i.cliente_id) ?? '').trim();
    if (!nome) continue; // o modelo abre com o nome: sem ele, fica para quando a ficha chegar
    lista.push({ ...i, nome });
    if (lista.length >= lote) break;
  }
  return lista;
}

/** A inscrição é de antes da mudança de número? Sem a data da mudança, todas são. PURA. */
export function ehDeAntesDaMudanca(inscricao, desde) {
  return !desde || !inscricao?.ativado_em || Date.parse(inscricao.ativado_em) < Date.parse(desde);
}

const diaSP = (iso) => new Date(new Date(iso).getTime() - 3 * 3_600_000).toISOString().slice(0, 10);

/**
 * A régua deste aluno espera o informativo? PURA.
 *
 * Decisão de 02/12/2026, com o informativo ligado junto do gatilho: quem
 * ativou pelo número principal recebe PRIMEIRO o informativo da mudança, e a
 * régua só volta no dia seguinte — duas aberturas de um número desconhecido
 * no mesmo dia é o que se quer evitar. Só a régua espera: relatório e
 * lembrete de encontro e de testes têm data, e saem.
 *
 * @param {object} p
 * @param {boolean} p.ligado - O informativo está ligado e o aluno está no número oficial.
 * @param {boolean} p.deAntes - A inscrição é de antes da mudança.
 * @param {boolean} p.temNome - Sem nome o informativo nunca sai: a régua não fica presa a ele.
 * @param {string|undefined} p.enviadoEm - Quando o informativo saiu ('suprimido' = não sai).
 */
export function reguaEsperaOInformativo({ ligado, deAntes, temNome, enviadoEm, agora = new Date() }) {
  if (!ligado || !deAntes || !temNome) return false;
  if (!enviadoEm) return true;
  if (enviadoEm === 'suprimido') return false;
  return diaSP(enviadoEm) === diaSP(agora.toISOString());
}

/** A régua deste aluno espera o informativo agora? Lê a marca do que já saiu. Na dúvida, espera. */
export async function esperaOInformativo({ inscricao, nome, agora = new Date() }) {
  const ligado = config.acompanhamento.informativoAlunos && peloOficial();
  if (!ligado) return false;
  const marca = await controle.lerMarcador(MARCA);
  return reguaEsperaOInformativo({
    ligado, deAntes: ehDeAntesDaMudanca(inscricao, gatilhoEm()), temNome: Boolean(String(nome ?? '').trim()),
    enviadoEm: marca?.valor?.enviados?.[inscricao.cliente_id], agora,
  });
}

let rodando = false;

/** Um ciclo. Nunca lança; devolve quantos saíram. */
export async function enviarInformativoDosAlunos(agora = new Date()) {
  if (!config.acompanhamento.informativoAlunos || !peloOficial() || rodando) return 0;
  if (dentroDaJanela(agora).getTime() !== agora.getTime()) return 0;
  rodando = true;
  try {
    const { data: ativas, error } = await supabase.from('acomp_inscricoes')
      .select('cliente_id, phone, ativado_em').eq('status', 'ativa').order('ativado_em', { ascending: true });
    if (error || !ativas?.length) return 0;
    const marca = (await controle.lerMarcador(MARCA))?.valor ?? {};
    const enviados = { ...(marca.enviados ?? {}) };
    const { data: fichas } = await supabase.from('acomp_fichas')
      .select('cliente_id, primeiro_nome:ficha->aluno->>primeiro_nome').in('cliente_id', ativas.map(i => i.cliente_id));
    const nomes = new Map((fichas ?? []).map(f => [f.cliente_id, f.primeiro_nome]));

    let saiu = 0;
    for (const p of quemRecebe(ativas, enviados, nomes, LOTE, gatilhoEm())) {
      try {
        if (await estaSuprimido(p.phone)) { enviados[p.cliente_id] = 'suprimido'; continue; }
        const r = await enviarAoAluno({
          phone: p.phone, sentBy: SENT_BY_REGUA, nome: p.nome, chave: 'numero_novo',
          texto: textoDoModelo(MODELOS.numeroNovo, [p.nome]),
          pedido: { modelo: MODELOS.numeroNovo, campos: [p.nome] },
          metadata: { acompanhamento: 'numero_novo' },
        });
        enviados[p.cliente_id] = agora.toISOString();
        saiu++;
        // O carimbo a cada envio: uma queda no meio não repete a quem já foi.
        await controle.carimbarMarcador(MARCA, { ...marca, enviados });
        logger.info(`[oficial] Informativo do número novo ao cliente ${p.cliente_id} (${r.forma})`);
      } catch (err) {
        if (err.semModelo) { logger.info(`[oficial] Informativo dos alunos: ${err.message}`); break; }
        logger.warn(`[oficial] Informativo ao cliente ${p.cliente_id} falhou: ${err.message}`);
      }
    }
    await controle.carimbarMarcador(MARCA, { ...marca, enviados });
    return saiu;
  } catch (err) {
    logger.warn('[oficial] Informativo dos alunos:', err.message);
    return 0;
  } finally {
    rodando = false;
  }
}
