/**
 * src/workers/acompanhamento-worker.js
 * Roda, uma vez por dia, a régua do acompanhamento (ensaio, ou a rodada de
 * envio); e, a cada ACOMPANHAMENTO_ENCAMINHAMENTOS_MINUTOS, o envio do que
 * chegou à hora (envio.js, só com o envio real ligado) e a fila e os prazos
 * dos encaminhamentos à equipe — que só saem no horário de quem recebe.
 *
 * Mesmo molde do `campanha-worker`: um setInterval dentro do servidor, que
 * a cada `ACOMPANHAMENTO_MINUTOS` confere se o ensaio de hoje já rodou
 * (marcador 'acomp:ensaio' em `crm_controle`, que sobrevive a restart) e,
 * passada a `ACOMPANHAMENTO_HORA`, roda.
 *
 * ## Três interruptores
 *
 * 1. `ACOMPANHAMENTO_HABILITADO` (padrão false) — o worker nem inicia.
 * 2. `ACOMPANHAMENTO_DRY_RUN` (padrão true) — ensaio: a régua grava o que
 *    sairia e nada vai ao aluno. Com false, ENVIO REAL (A5c): só para quem
 *    ativou o WhatsApp, reconferido antes de cada mensagem. É a chave do
 *    início, que o responsável declara.
 * 3. `ACOMPANHAMENTO_SECRET` — sem ele não há como buscar as fichas.
 *
 * Os padrões são os seguros de propósito: subir o código não liga nada.
 */
import { config } from '../config.js';
import { logger } from '../lib/logger.js';
import { supabase } from '../lib/supabase.js';
import { hojeSP } from '../services/campanhas.js';
import { modoAtual, rodarEnsaio, ultimaRodada } from '../services/acompanhamento/ensaio.js';
import { enviarDisparos } from '../services/acompanhamento/envio.js';
import { enviarRelatorios } from '../services/acompanhamento/relatorios.js';
import { processarEncaminhamentos } from '../services/acompanhamento/encaminhamentos.js';
import { processarPontes } from '../services/acompanhamento/ponte.js';
import { conferirSessoesDaSemana } from '../services/acompanhamento/aviso-sessoes.js';
import { fecharCiclosNoPrescrev } from '../services/acompanhamento/prescrev.js';
import { avisarAgendaDeTestes, avisarDaAvaliacao, lembrarVesperaDosTestes } from '../services/acompanhamento/agenda-testes.js';
import { lembrarAfericoesDePa } from '../services/acompanhamento/pa.js';
import { enviarInformativoDaEquipe } from '../services/informativo-equipe.js';
import { conferirGatilho } from '../services/acompanhamento/canal.js';
import { enviarInformativoDosAlunos } from '../services/acompanhamento/informativo-alunos.js';
import { avisarAgendaDeEncontros, convidarParaEncontros, lembrarVesperaDosEncontros } from '../services/acompanhamento/encontros.js';
import { cicloDaTrocaDeTreino } from '../services/acompanhamento/troca-treino.js';

let rodando = false;

function horaSP(data = new Date()) {
  return Number(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false,
  }).format(data));
}

async function ciclo() {
  if (rodando) return;
  rodando = true;
  try {
    if (horaSP() < config.acompanhamento.hora) return;
    // A rodada de sessões da semana (M5): a falha da automática de domingo
    // vai ao responsável por WhatsApp, também em ensaio. Uma consulta leve
    // ao Prescrev por ciclo, só até a semana se resolver; nunca lança.
    await conferirSessoesDaSemana();
    const marca = await ultimaRodada();
    // O dia já rodou neste modo. Ligar o envio no meio do dia faz rodar de
    // novo, agora como envio.
    if (marca?.valor?.dia === hojeSP() && (marca.valor.modo ?? 'ensaio') === modoAtual()) return;
    // Os ciclos do acompanhamento (Prescrev 069): antes da régua, uma vez por
    // dia, o Prescrev fotografa o ciclo de quem passou de um marco. Não manda
    // nada a ninguém, e a falha não segura a rodada: a próxima fecha.
    await fecharCiclosNoPrescrev()
      .then(r => {
        if (r.fotografados.length || r.pendentes || r.erros.length) {
          logger.info(`[acompanhamento] Ciclos: ${r.fotografados.length} fechado(s), ${r.pendentes} pendente(s), ${r.erros.length} erro(s)`);
        }
      })
      .catch(err => logger.warn('[acompanhamento] Fechamento dos ciclos:', err.message));
    await rodarEnsaio({ origem: 'worker' });
  } catch (err) {
    logger.error('[acompanhamento] Ensaio falhou:', err.message);
  } finally {
    rodando = false;
  }
}

/**
 * Os encaminhamentos andam em ciclo próprio, mais curto: o que esperava o
 * turno de quem recebe sai, e o que passou do prazo sem "1" vai à
 * coordenação. O prazo de "hoje" é de 2 horas de trabalho.
 */
let encaminhando = false;
async function cicloDosEncaminhamentos() {
  if (encaminhando) return;
  encaminhando = true;
  try {
    // O gatilho do aluno no número oficial: dispara quando a Meta aprova o modelo.
    await conferirGatilho();
    await enviarDisparos().catch(err => logger.warn('[acompanhamento] Envio:', err.message));
    // O relatório em PDF (Prescrev 054): o completo gerado, a versão corrigida,
    // a inscrição que a equipe confirmou — só na janela de contato.
    await enviarRelatorios().catch(err => logger.warn('[acompanhamento] Relatórios:', err.message));
    // A agenda de testes do dia (Prescrev 060): no começo do turno de cada
    // professor, e o que entrou ou saiu depois.
    await avisarAgendaDeTestes();
    // O lembrete da véspera ao aluno que ativou, na janela de contato.
    await lembrarVesperaDosTestes();
    // Os avisos da avaliação (Prescrev 061): testes finalizados por outra pessoa, ao
    // avaliador; relatório completo gerado, ao profissional designado.
    await avisarDaAvaliacao();
    // Os encontros de meta (Prescrev 063): o convite 3 dias antes da semana do
    // encontro, a agenda do dia a cada professor e o lembrete da véspera.
    // Desligados até ACOMPANHAMENTO_ENCONTROS=true.
    await convidarParaEncontros();
    await avisarAgendaDeEncontros();
    await lembrarVesperaDosEncontros();
    // O protocolo da PA alta (Prescrev 070): até 1 h antes da sessão do dia,
    // o lembrete de aferir a quem dá a aula ou a um professor no turno.
    // Desligado até ACOMPANHAMENTO_PA=true.
    await lembrarAfericoesDePa();
    // A entrada pela troca de treino (migration 024): o convite com o link do
    // questionário, a chegada do formulário, o aviso ao professor e a oferta
    // do encontro. Desligada até ACOMPANHAMENTO_TROCA_TREINO=true.
    await cicloDaTrocaDeTreino();
    await processarEncaminhamentos();
    // O informativo do número novo de avisos (API oficial), uma vez a cada
    // um da equipe, no horário de trabalho. Desligado até
    // WA_OFICIAL_INFORMATIVO=true.
    await enviarInformativoDaEquipe().catch(err => logger.warn('[oficial] Informativo:', err.message));
    await enviarInformativoDosAlunos().catch(err => logger.warn('[oficial] Informativo dos alunos:', err.message));
    // A ponte (A5d): o que o aluno mandou fora do turno do professor sai no
    // começo do turno, e a ponte sem mensagem há 72 h fecha.
    await processarPontes().catch(err => logger.warn('[acompanhamento] Ponte:', err.message));
  } catch (err) {
    logger.warn('[acompanhamento] Encaminhamentos:', err.message);
  } finally {
    encaminhando = false;
  }
}

/** Inicia o worker. Silencioso e inofensivo quando desligado. */
export async function startAcompanhamentoWorker() {
  const c = config.acompanhamento;
  // Na subida: o gatilho já disparado volta a valer antes do primeiro ciclo.
  await conferirGatilho();

  if (!c.habilitado || c.minutos <= 0) {
    logger.info('[acompanhamento] Worker desligado (ACOMPANHAMENTO_HABILITADO=false ou ACOMPANHAMENTO_MINUTOS=0)');
    return;
  }
  if (!c.prescrev.segredo) {
    logger.warn('[acompanhamento] Worker não iniciado: falta ACOMPANHAMENTO_SECRET (o mesmo do Prescrev).');
    return;
  }

  const { error } = await supabase.from('acomp_disparos').select('id').limit(1);
  if (error) {
    logger.warn('[acompanhamento] Worker não iniciado: acomp_disparos ainda não responde. ' +
      'Rode a migration 011 e reinicie o serviço.');
    return;
  }

  if (c.dryRun) {
    logger.warn('[acompanhamento] Em ENSAIO — a régua decide e grava o que sairia; nada é enviado.');
  } else {
    logger.warn(`[acompanhamento] ENVIO REAL ligado — a régua manda para quem ativou o WhatsApp, ${c.tetoDiario > 0 ? `até ${c.tetoDiario} por dia` : 'sem sub-teto diário'}.` +
      (c.encaminhamentosReais ? ' Encaminhamentos reais.' : ' Encaminhamentos ainda simulados.'));
  }
  logger.info(`[acompanhamento] Worker iniciado (confere a cada ${c.minutos} min, roda a partir das ${c.hora}h)`);

  setTimeout(ciclo, 150_000);
  setInterval(ciclo, c.minutos * 60_000);
  if (c.encaminhamentosMinutos > 0) {
    setTimeout(cicloDosEncaminhamentos, 60_000);
    setInterval(cicloDosEncaminhamentos, c.encaminhamentosMinutos * 60_000);
    logger.info(`[acompanhamento] Encaminhamentos: fila e prazos a cada ${c.encaminhamentosMinutos} min, só no horário de quem recebe`);
  }
}

export const acompanhamentoWorker = { startAcompanhamentoWorker };
