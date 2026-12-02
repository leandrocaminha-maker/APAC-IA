/**
 * src/services/acompanhamento/envio.js
 * O envio real da régua do acompanhamento (etapa A5c).
 *
 * A rodada do dia (`ensaio.js`, no modo envio) decide e grava cada mensagem
 * como 'pendente', com a hora prevista. Aqui, no ciclo curto do worker, o
 * que chegou à hora sai — depois de reconferir o mundo, porque entre a
 * rodada e a hora muita coisa muda (§5.4 do plano):
 *
 *   não sai (cancelado)  o aluno pausou ou saiu; o número foi suprimido;
 *                        há encaminhamento aberto com o professor
 *   fica para outro dia  um consultor está na conversa; o aluno escreveu
 *   (cancelado)          nas últimas 24 h — a rodada de amanhã decide de novo
 *   espera               fora da janela de contato
 *   não sai hoje         sub-teto do acompanhamento (D5)
 *   espera               teto do número, ou número fora do ar: sai quando
 *                        couber, no mesmo dia
 *
 * A mensagem sai como `bot:acompanhamento` — conta no teto do número
 * (limite-envio.js) e abre a rodada de trocas da Leia (conversa.js). É
 * abertura: passa pelo portão das aberturas (`evolution.js`), que espaça
 * todas as conversas iniciadas pela máquina entre si.
 *
 * ## Desligado na fase de teste
 *
 * Só roda com `ACOMPANHAMENTO_DRY_RUN=false` — decisão do responsável em
 * 08/10/2026: o envio fica pronto e desligado até ele declarar o início.
 */
import { config } from '../../config.js';
import { logger } from '../../lib/logger.js';
import { supabase } from '../../lib/supabase.js';
import { dentroDaJanela } from '../followup.js';
import { estaSuprimido, hojeSP } from '../campanhas.js';
import { limiteEnvio } from '../limite-envio.js';
import { SENT_BY_REGUA } from './conversa.js';
import { enviarAoAluno, envioAosAlunosPausado, peloOficial } from './canal.js';
import { MODELOS, pedidoDaAgenda, pedidoDoInicio, pedidoDoTreino } from './canal-regras.js';
import { esperaOInformativo } from './informativo-alunos.js';
import { primeiroNome } from './render.js';

const ddmm = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/**
 * O modelo da Meta que serve a esta situação fora da janela de 24 h, quando
 * há um que É a mensagem (PURO). As demais — rotina, lembrete, ausência,
 * retorno, o ciclo — saem pela abertura do relatório da agenda de atividades
 * (`relat_agenda_atividades`, 02/12/2026), e o texto da régua segue como
 * conversa quando a pessoa toca em "Ver". Sem ele aprovado, o envio cai no
 * aviso geral (`acomp_atualizacao_do_programa`, em `formaDoEnvio`).
 */
export function pedidoDaSituacao(situacao, ficha, valores = null) {
  const nome = ficha?.aluno?.primeiro_nome ?? null;
  if (!nome) return null;
  if (situacao === 'reavaliacao' && ficha.proxima_avaliacao) {
    return { modelo: MODELOS.reavaliacao, campos: [nome, ddmm(ficha.proxima_avaliacao)] };
  }
  if (situacao === 'resultado_reavaliacao') return { modelo: MODELOS.resultado, campos: [nome] };
  // O treino novo e o treino perto de vencer: o modelo leva a data (os valores do disparo).
  const treino = pedidoDoTreino({ nome, situacao, valores });
  if (treino) return treino;
  const professor = primeiroNome(ficha.marcadores?.professor ?? ficha.professor?.nome ?? '');
  // O início tem modelos próprios (30/11/2026). Sem aprovação na Meta, o
  // envio cai no aviso geral, como antes (`formaDoEnvio`).
  const inicio = pedidoDoInicio({ nome, professor, situacao, primeirasSemanas: Boolean(ficha.fase?.lembrete_agendamento) });
  if (inicio) return inicio;
  return pedidoDaAgenda({ nome });
}

const DIA_MS = 86_400_000;
const esperar = (ms) => new Promise(r => setTimeout(r, ms));

/**
 * Por que esta mensagem não sai agora — ou null, se sai. PURO: recebe o
 * que se leu do mundo.
 */
export function motivoParaNaoSair({ inscricao, suprimido, conversaHumana, escreveuEm24h, encaminhamentoAberto }) {
  if (!inscricao || inscricao.status !== 'ativa') return 'O aluno não está ativo no WhatsApp (pausou ou saiu).';
  if (suprimido) return 'Número suprimido: pediu para sair.';
  if (encaminhamentoAberto) return 'Há encaminhamento aberto com o professor.';
  if (conversaHumana) return 'Um consultor está na conversa: fica para outro dia.';
  if (escreveuEm24h) return 'O aluno escreveu nas últimas 24 h: fica para outro dia.';
  return null;
}

async function lerMundo(disparo, agora) {
  const { data: inscricao } = await supabase.from('acomp_inscricoes').select('*')
    .eq('cliente_id', disparo.cliente_id).in('status', ['ativa', 'pausada']).maybeSingle();
  if (!inscricao) return { inscricao: null };
  const [{ data: copia }, { data: contato }, { data: aberto }, suprimido] = await Promise.all([
    supabase.from('acomp_fichas').select('ficha').eq('cliente_id', disparo.cliente_id).maybeSingle(),
    supabase.from('wa_contacts').select('id').eq('phone', inscricao.phone).maybeSingle(),
    supabase.from('acomp_encaminhamentos').select('id').eq('cliente_id', disparo.cliente_id)
      .in('status', ['aguardando', 'na_fila']).limit(1).maybeSingle(),
    estaSuprimido(inscricao.phone),
  ]);
  let conversaHumana = false, escreveuEm24h = false;
  if (contato) {
    const desde = new Date(agora.getTime() - DIA_MS).toISOString();
    const [{ data: humana }, { data: escreveu }] = await Promise.all([
      supabase.from('wa_conversations').select('id').eq('contact_id', contato.id).eq('status', 'human').limit(1).maybeSingle(),
      supabase.from('wa_messages').select('id').eq('contact_id', contato.id).eq('direction', 'inbound')
        .gte('created_at', desde).limit(1).maybeSingle(),
    ]);
    conversaHumana = !!humana;
    escreveuEm24h = !!escreveu;
  }
  return { inscricao, ficha: copia?.ficha ?? null, suprimido, conversaHumana, escreveuEm24h, encaminhamentoAberto: !!aberto };
}

async function marcar(disparo, status, motivo = null) {
  await supabase.from('acomp_disparos').update({
    status, ...(motivo ? { bloqueios: [...(disparo.bloqueios ?? []), motivo] } : {}),
  }).eq('id', disparo.id);
}

/**
 * Manda o que chegou à hora. Chamado pelo worker a cada poucos minutos.
 * @returns {Promise<number>} quantas saíram
 */
export async function enviarDisparos({ agora = new Date() } = {}) {
  if (config.acompanhamento.dryRun || envioAosAlunosPausado()) return 0;
  const hoje = hojeSP(agora);

  // O que ficou pendente de um dia que passou não sai mais: a rodada de hoje decide de novo.
  await supabase.from('acomp_disparos').update({ status: 'cancelado' })
    .eq('modo', 'envio').eq('status', 'pendente').lt('dia', hoje);

  const { data: pendentes, error } = await supabase.from('acomp_disparos').select('*')
    .eq('modo', 'envio').eq('status', 'pendente').eq('dia', hoje).lte('previsto_para', agora.toISOString())
    .order('previsto_para', { ascending: true });
  if (error) {
    if (error.code !== 'PGRST205') logger.warn('[acompanhamento] Pendentes não lidos:', error.message);
    return 0;
  }
  if (!pendentes?.length) return 0;
  // Fora da janela de contato, espera: a hora prevista já cai dentro dela.
  if (dentroDaJanela(agora).getTime() !== agora.getTime()) return 0;

  const teto = config.acompanhamento.tetoDiario;
  const { count: jaHoje } = await supabase.from('acomp_disparos').select('id', { count: 'exact', head: true })
    .eq('modo', 'envio').eq('status', 'enviado').eq('dia', hoje);
  let enviadosHoje = jaHoje ?? 0;
  let enviados = 0;

  for (const disparo of pendentes) {
    try {
      const mundo = await lerMundo(disparo, new Date());
      const motivo = motivoParaNaoSair(mundo);
      if (motivo) { await marcar(disparo, 'cancelado', motivo); continue; }
      // O informativo da mudança de número vem antes: a régua deste aluno
      // espera (segue pendente) até o dia seguinte ao dele.
      if (await esperaOInformativo({ inscricao: mundo.inscricao, nome: mundo.ficha?.aluno?.primeiro_nome })) continue;
      if (teto > 0 && enviadosHoje >= teto) {
        await marcar(disparo, 'cancelado', `Sub-teto do acompanhamento atingido (${teto} por dia).`);
        continue;
      }
      // Sem cota (número fora do ar, teto batido), ESPERA: o disparo segue
      // pendente e sai no ciclo em que couber, no mesmo dia. Até 16/11/2026
      // era cancelado, e a mensagem do dia se perdia quando o número caía.
      // O que o dia não comportar, a limpeza do dia seguinte cancela (acima).
      // O teto e o espaçamento são do número principal (Baileys). Pelo
      // número oficial o limite é o da Meta, e não há rajada a evitar.
      if (!peloOficial()) {
        const cota = await limiteEnvio.podeIniciarAcompanhamento();
        if (!cota.ok) {
          logger.info(`[acompanhamento] Teto do número: ${cota.motivo}. Os disparos esperam o próximo ciclo.`);
          break;
        }
        if (enviados > 0) await esperar(20_000 + Math.random() * 20_000);
      }
      const { inscricao, ficha } = mundo;
      const r = await enviarAoAluno({
        phone: inscricao.phone, texto: disparo.texto, sentBy: SENT_BY_REGUA, abertura: true,
        nome: ficha?.aluno?.primeiro_nome ?? null, pedido: pedidoDaSituacao(disparo.situacao, ficha, disparo.valores),
        metadata: { acompanhamento: 'regua', disparo: disparo.id, situacao: disparo.situacao, modelo: disparo.modelo_id },
      });
      await marcar(disparo, 'enviado');
      enviados++;
      enviadosHoje++;
      logger.info(`[acompanhamento] Enviada (${r.canal}, ${r.forma}): ${disparo.situacao} para o cliente ${disparo.cliente_id}`);
    } catch (err) {
      // Sem modelo aprovado na Meta, ESPERA: o disparo segue pendente.
      if (err.semModelo) { logger.info(`[acompanhamento] ${err.message}`); break; }
      logger.error(`[acompanhamento] Disparo ${disparo.id} falhou: ${err.message}`);
      await marcar(disparo, 'falhou', `Falha no envio: ${err.message}`).catch(() => {});
    }
  }
  return enviados;
}
