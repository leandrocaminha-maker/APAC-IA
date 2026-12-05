/**
 * src/services/acompanhamento/troca-treino.js
 * A entrada pela troca de treino (migration 024; decisões do responsável em
 * 03/12/2026). As regras são de `troca-treino-regras.js`, puras; quem recebe
 * o convite, o crítico da triagem e as frases são do Prescrev
 * (/api/acompanhamento/troca-de-treino). Aqui mora o que lê, grava e envia:
 *
 *   levantarConvites        quem da carteira (023) entrou na semana da troca
 *                           e ainda não tem linha: pergunta ao Prescrev e
 *                           marca o convite (ou o motivo de ficar de fora)
 *   enviarConvites          manda o que está pendente, na janela de contato
 *                           e dentro do teto do dia
 *   acompanharFormularios   pergunta ao Prescrev se o formulário de cada
 *                           convidado chegou; chegou, guarda o crítico, o
 *                           professor, a oferta do encontro e as frases
 *   avisarAlunos            a frase do "recebi o seu questionário", com o
 *                           horário oferecido (ou a consulta, ao crítico)
 *   avisarEquipe            o aviso ao professor do treino (ou à coordenação),
 *                           no turno dele, e o recado do aluno que espera
 *   tratarResposta          o "sim" marca o encontro e reserva a sessão no
 *                           EVO; qualquer outra resposta vira recado ao
 *                           professor
 *
 * ## Desligado por padrão, em dois degraus
 *
 * `ACOMPANHAMENTO_TROCA_TREINO=false` (o padrão): nada roda.
 * Com ela ligada e `ACOMPANHAMENTO_TROCA_TREINO_ENVIO=false` (o padrão): o
 * levantamento roda e cada convite vira 'simulado', com o texto que sairia —
 * para o responsável conferir quem receberia. Nada vai ao WhatsApp.
 *
 * Com o envio ligado, o convite só sai pelo número OFICIAL, com o envio aos
 * alunos liberado e com o modelo de abertura (`aviso_venc_treino`) aprovado na Meta: ele
 * não cai no aviso genérico do acompanhamento, que fala de um programa que
 * este aluno ainda não tem.
 *
 * E só sai se a Meta mantiver o modelo como UTILIDADE (decisão do
 * responsável, 03/12/2026, com o modelo em análise e já mostrado como
 * marketing): aprovado em outra categoria, o convite ESPERA a decisão dele —
 * pagar marketing ou mexer no texto. Vale também depois: se a Meta
 * reclassificar o modelo, os convites param.
 *
 * O aviso à equipe não leva nada da anamnese: diz se há alerta crítico e dá o
 * endereço do quadro resumo, onde o professor lê logado.
 */
import { config } from '../../config.js';
import { logger } from '../../lib/logger.js';
import { supabase } from '../../lib/supabase.js';
import { carimbarMarcador, lerMarcador } from '../controle.js';
import { sendText } from '../evolution.js';
import { getOrCreateContact, getOrCreateConversation, saveMessage } from '../contacts.js';
import { estaNaJanela } from '../followup.js';
import { estaSuprimido, hojeSP } from '../campanhas.js';
import { buscarMembroPorId } from '../evo-client.js';
import { telefonesDoMembro } from '../vendas-regras.js';
import { lerCarteira } from './carteira-treinos.js';
import { enviarAoAluno, envioAosAlunosPausado, modelosPorCategoria, peloOficial } from './canal.js';
import { MODELOS, camposDoConviteDaTroca, estadoSoUtilidade } from './canal-regras.js';
import { equipeAtivada } from './encaminhamentos.js';
import { rotear } from './comandos.js';
import { reservarSessaoDoEncontro } from './encontros.js';
import { primeiroNome } from './render.js';
import {
  buscarEquipe, entradaPelaTrocaNoPrescrev, marcarEncontroNoPrescrev, situacaoNaTroca,
} from './prescrev.js';
import {
  DIAS_ESPERANDO_O_FORMULARIO, SENT_BY_TROCA, candidatosDaTroca, ddmm, desdeQuandoConta, oQueFazerComAResposta, preencher,
  recadoDoAluno, vencidosDaTroca,
} from './troca-treino-regras.js';

const MARCA = 'acomp:troca_treino';
const TABELA = 'acomp_troca_treino';
/** O levantamento lê a carteira inteira e o cadastro de cada candidato no EVO: uma vez por hora. */
const LEVANTAR_A_CADA_MS = 60 * 60_000;
/** Candidatos novos por levantamento: cada um custa uma leitura do EVO e uma do Prescrev. */
const NOVOS_POR_VEZ = 15;
/** Cada convidado se confere no Prescrev no máximo a cada tantos minutos. */
const CONFERIR_A_CADA_MS = 20 * 60_000;
const TENTATIVAS_MAX = 3;

const c = () => config.acompanhamento.trocaTreino ?? {};
export const habilitado = () => c().habilitado === true;
const envioReal = () => c().envio === true;
// O estado do modelo na última passada: o log só fala quando ele muda.
let ultimoEstadoDoModelo = null;

const semTabela = (error) => error?.code === 'PGRST205' || error?.code === '42P01';
let avisouSemTabela = false;
function avisarSemTabela() {
  if (avisouSemTabela) return;
  avisouSemTabela = true;
  logger.warn('[troca-treino] Tabela acomp_troca_treino não encontrada: rode a migration 024.');
}

async function atualizar(id, campos) {
  const { error } = await supabase.from(TABELA).update({ ...campos, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) throw new Error(`troca de treino: ${error.message}`);
}

const quadro = (caminho) => `${String(config.acompanhamento.prescrev.url ?? '').replace(/\/$/, '')}${caminho ?? ''}`;

// ──────────────────────────────────────────────
// 1. Quem entra na semana da troca
// ──────────────────────────────────────────────

/**
 * Marca o convite de quem entrou na semana da troca e ainda não tem linha
 * para este treino. O Prescrev decide quem recebe; quem não recebe fica
 * 'fora', com o motivo — e não é perguntado de novo.
 * @returns {Promise<number>} quantas linhas novas
 */
export async function levantarConvites(agora = new Date()) {
  const marca = (await lerMarcador(MARCA))?.valor ?? {};
  if (marca.levantado_em && agora.getTime() - Date.parse(marca.levantado_em) < LEVANTAR_A_CADA_MS) return 0;

  const carteira = await lerCarteira();
  const candidatos = candidatosDaTroca(carteira, { agora, hoje: hojeSP(agora) });
  let novos = 0;
  if (candidatos.length) {
    const { data: existentes, error } = await supabase.from(TABELA).select('id_member, treino_id')
      .in('id_member', candidatos.map(x => x.id_member));
    if (error) {
      if (semTabela(error)) { avisarSemTabela(); return 0; }
      throw new Error(`troca de treino: ${error.message}`);
    }
    const tem = new Set((existentes ?? []).map(x => `${x.id_member}|${x.treino_id}`));
    for (const cand of candidatos.filter(x => !tem.has(`${x.id_member}|${x.treino_id}`)).slice(0, NOVOS_POR_VEZ)) {
      try {
        const membro = await buscarMembroPorId(cand.id_member);
        const phone = telefonesDoMembro(membro)[0] ?? null;
        const email = membro?.email
          || (membro?.contacts ?? []).find(x => /mail/i.test(String(x?.contactType ?? '')))?.description || null;
        const nome = [membro?.firstName, membro?.lastName].filter(Boolean).join(' ').trim() || cand.nome;
        const situacao = await situacaoNaTroca({ evo: cand.id_member, email });
        const base = { ...cand, nome, phone, email };
        let linha;
        if (!situacao.convidar) {
          linha = { ...base, status: 'fora', motivo: `Prescrev: ${situacao.motivo}`, cliente_id: situacao.cliente_id ?? null };
        } else if (!phone) {
          linha = { ...base, status: 'fora', motivo: 'Sem celular no cadastro do EVO.' };
        } else {
          linha = {
            ...base, status: 'pendente',
            texto: preencher(situacao.mensagens?.convite, {
              nome: primeiroNome(nome), validade_treino: ddmm(cand.validade), link: config.avaliacao.linkQuestionario,
            }),
          };
        }
        const { error: errInserir } = await supabase.from(TABELA).insert(linha);
        if (errInserir && errInserir.code !== '23505') throw new Error(errInserir.message);
        if (!errInserir) novos++;
      } catch (err) {
        // O candidato fica sem linha e volta no próximo levantamento.
        logger.warn(`[troca-treino] Membro ${cand.id_member} não levantado: ${err.message}`);
      }
    }
  }
  const peloProfessor = await registrarVencidos(carteira, agora).catch(err => {
    logger.warn(`[troca-treino] Vencidos não registrados: ${err.message}`);
    return 0;
  });
  if (peloProfessor) logger.info(`[troca-treino] ${peloProfessor} vencido(s) à espera do link pelo professor.`);
  await carimbarMarcador(MARCA, { ...marca, levantado_em: agora.toISOString() });
  if (novos) logger.info(`[troca-treino] ${novos} aluno(s) novo(s) na semana da troca.`);
  return novos;
}

/** O texto nulo é o que diz que nada foi enviado: a linha é de quem recebe o link do professor. */
export const MOTIVO_PELO_PROFESSOR = 'Treino já vencido: o link vai pelo professor, e nada foi enviado.';

/** Quem comprou ou tem avaliação física marcada há pouco já está no caminho da consulta. */
async function comAvaliacaoRecente(ids, agora) {
  const desde = new Date(agora.getTime() - 60 * 864e5).toISOString();
  const { data, error } = await supabase.from('aval_avisos').select('id_member').in('id_member', ids).gte('created_at', desde);
  if (error) return new Set(); // sem a tabela, ninguém tem
  return new Set((data ?? []).map(x => x.id_member));
}

/**
 * Os vencidos sem o treino seguinte entram como 'convidado' SEM convite
 * (decisão do responsável, 03/12/2026): o professor manda o link, e quando o
 * formulário chega o caminho é o mesmo. Fica de fora quem o Prescrev já
 * conhece como avaliado ou troca de treino, e quem tem avaliação física
 * comprada ou marcada. A anamnese recente NÃO tira: pode ser a do link.
 */
async function registrarVencidos(carteira, agora) {
  const vencidos = vencidosDaTroca(carteira, { agora, hoje: hojeSP(agora) });
  if (!vencidos.length) return 0;
  const { data: existentes, error } = await supabase.from(TABELA).select('id_member, treino_id')
    .in('id_member', vencidos.map(x => x.id_member));
  if (error) return 0;
  const tem = new Set((existentes ?? []).map(x => `${x.id_member}|${x.treino_id}`));
  const novos = vencidos.filter(x => !tem.has(`${x.id_member}|${x.treino_id}`)).slice(0, NOVOS_POR_VEZ);
  if (!novos.length) return 0;
  const naConsulta = await comAvaliacaoRecente(novos.map(x => x.id_member), agora);
  let feitos = 0;
  for (const v of novos) {
    try {
      const membro = await buscarMembroPorId(v.id_member);
      const phone = telefonesDoMembro(membro)[0] ?? null;
      const email = membro?.email
        || (membro?.contacts ?? []).find(x => /mail/i.test(String(x?.contactType ?? '')))?.description || null;
      const nome = [membro?.firstName, membro?.lastName].filter(Boolean).join(' ').trim() || v.nome;
      const situacao = await situacaoNaTroca({ evo: v.id_member, email });
      const base = { ...v, nome, phone, email, cliente_id: situacao.cliente_id ?? null };
      const linha = naConsulta.has(v.id_member)
        ? { ...base, status: 'fora', motivo: 'Avaliação física comprada ou marcada: segue pela consulta.' }
        : ['avaliado', 'troca_de_treino'].includes(situacao.motivo)
          ? { ...base, status: 'fora', motivo: `Prescrev: ${situacao.motivo}` }
          : { ...base, status: 'convidado', convidado_em: agora.toISOString(), motivo: MOTIVO_PELO_PROFESSOR };
      const { error: errInserir } = await supabase.from(TABELA).insert(linha);
      if (errInserir && errInserir.code !== '23505') throw new Error(errInserir.message);
      if (!errInserir && linha.status === 'convidado') feitos++;
    } catch (err) {
      logger.warn(`[troca-treino] Vencido ${v.id_member} não registrado: ${err.message}`);
    }
  }
  return feitos;
}

// ──────────────────────────────────────────────
// 2. O convite
// ──────────────────────────────────────────────

async function convidadosHoje(agora) {
  const inicio = new Date(`${hojeSP(agora)}T03:00:00Z`).toISOString(); // 00:00 em São Paulo
  const { count } = await supabase.from(TABELA).select('id', { count: 'exact', head: true })
    .eq('status', 'convidado').not('texto', 'is', null).gte('convidado_em', inicio);
  return count ?? 0;
}

/**
 * Manda os convites pendentes. Só na janela de contato, dentro do teto do dia
 * e — no envio de verdade — pelo número oficial, com o modelo aprovado.
 * @returns {Promise<number>} quantos saíram (ou foram simulados)
 */
export async function enviarConvites(agora = new Date()) {
  if (!estaNaJanela(agora)) return 0;
  const real = envioReal();
  // Ligado o envio, quem ficou 'simulado' recebe: o grupo levantado enquanto
  // a Meta analisava o modelo não se perde (decisão do responsável, 03/12/2026).
  const { data: pendentes, error } = await supabase.from(TABELA).select('*')
    .in('status', real ? ['pendente', 'simulado'] : ['pendente']).order('validade', { ascending: true }).limit(20);
  if (error) {
    if (semTabela(error)) avisarSemTabela();
    return 0;
  }
  if (!pendentes?.length) return 0;

  if (real) {
    if (!peloOficial() || envioAosAlunosPausado()) return 0;
    const estado = estadoSoUtilidade({ nome: MODELOS.trocaTreino.nome, ...(await modelosPorCategoria()) });
    if (estado !== 'sai') {
      // Uma linha quando o estado muda, e não a cada ciclo.
      if (estado !== ultimoEstadoDoModelo) {
        logger[estado === 'outra_categoria' ? 'warn' : 'info'](estado === 'outra_categoria'
          ? `[troca-treino] A Meta aprovou "${MODELOS.trocaTreino.nome}" fora de UTILIDADE: os convites esperam a decisão do responsável.`
          : `[troca-treino] "${MODELOS.trocaTreino.nome}" ainda não aprovado na Meta: os convites esperam.`);
      }
      ultimoEstadoDoModelo = estado;
      return 0;
    }
    if (ultimoEstadoDoModelo !== 'sai') logger.info(`[troca-treino] "${MODELOS.trocaTreino.nome}" aprovado como UTILIDADE: os convites saem.`);
    ultimoEstadoDoModelo = estado;
  }
  const teto = Number.isFinite(c().tetoDiario) ? c().tetoDiario : 10;
  let cota = real ? Math.max(0, teto - await convidadosHoje(agora)) : pendentes.length;

  let feitos = 0;
  for (const linha of pendentes) {
    if (cota <= 0) break;
    try {
      // Quem entrou na semana da troca recebe mesmo com o treino já vencido
      // (decisão do responsável, 03/12/2026): a espera pelo modelo não o tira
      // da fila. Quem já estava vencido ao ser levantado nem chega aqui
      // (`candidatosDaTroca`): a esse o professor manda o link.
      if (await estaSuprimido(linha.phone)) {
        await atualizar(linha.id, { status: 'fora', motivo: 'Número suprimido: pediu para sair.' });
        continue;
      }
      if (!real) {
        await atualizar(linha.id, { status: 'simulado', convidado_em: new Date().toISOString() });
        feitos++;
        continue;
      }
      const nome = primeiroNome(linha.nome) || null;
      if (!nome) { await atualizar(linha.id, { status: 'fora', motivo: 'Sem nome no cadastro: o modelo pede o nome.' }); continue; }

      const contato = await getOrCreateContact(linha.phone, linha.nome ?? null);
      // Quem tem treino é aluno: a resposta não abre lead de venda (funil.js).
      if (!contato.tipo_contato) {
        await supabase.from('wa_contacts').update({ tipo_contato: 'aluno', evo_member_id: linha.id_member })
          .eq('id', contato.id).is('tipo_contato', null);
      }
      // O professor que a abertura cita: quem responde por aquele treino no
      // Prescrev; sem vínculo (ou sem resposta do Prescrev), o do EVO.
      let professorDoPrescrev = null;
      if (linha.professor_evo) {
        try {
          professorDoPrescrev = (await situacaoNaTroca({ evo: linha.id_member, email: linha.email, professorEvo: linha.professor_evo })).professor_do_treino ?? null;
        } catch (err) {
          logger.warn(`[troca-treino] Professor do treino não lido no Prescrev (membro ${linha.id_member}): ${err.message}`);
        }
      }
      await enviarAoAluno({
        phone: linha.phone, texto: linha.texto, sentBy: SENT_BY_TROCA, abertura: true, nome, chave: 'troca:convite', oficial: true,
        pedido: {
          modelo: MODELOS.trocaTreino,
          campos: camposDoConviteDaTroca({
            nome, validade: linha.validade,
            professorDoPrescrev: primeiroNome(professorDoPrescrev ?? ''), professorDoEvo: primeiroNome(linha.professor_evo_nome ?? ''),
          }),
        },
        metadata: { troca_treino: 'convite', linha: linha.id },
      });
      await atualizar(linha.id, { status: 'convidado', convidado_em: new Date().toISOString() });
      feitos++; cota--;
      logger.info(`[troca-treino] Convite ao membro ${linha.id_member}.`);
    } catch (err) {
      if (err.semModelo) { logger.info(`[troca-treino] ${err.message}`); break; }
      const tentativas = (linha.tentativas ?? 0) + 1;
      logger.error(`[troca-treino] Convite ${linha.id} falhou: ${err.message}`);
      await atualizar(linha.id, {
        tentativas, motivo: `Falha: ${err.message}`.slice(0, 500), ...(tentativas >= TENTATIVAS_MAX ? { status: 'falhou' } : {}),
      }).catch(() => {});
    }
  }
  return feitos;
}

// ──────────────────────────────────────────────
// 3. O formulário chegou?
// ──────────────────────────────────────────────

/**
 * Pergunta ao Prescrev pelos convidados. Chegou: o Prescrev já gravou a marca
 * de troca de treino e o professor (dos não críticos), e devolve as frases.
 * @returns {Promise<number>} quantos formulários chegaram
 */
export async function acompanharFormularios(agora = new Date()) {
  const corte = new Date(agora.getTime() - CONFERIR_A_CADA_MS).toISOString();
  const { data: linhas, error } = await supabase.from(TABELA).select('*').eq('status', 'convidado')
    .or(`conferido_em.is.null,conferido_em.lt.${corte}`).order('conferido_em', { ascending: true, nullsFirst: true }).limit(25);
  if (error) {
    if (semTabela(error)) avisarSemTabela();
    return 0;
  }
  let chegaram = 0;
  for (const linha of linhas ?? []) {
    try {
      if (agora.getTime() - Date.parse(linha.convidado_em) > DIAS_ESPERANDO_O_FORMULARIO * 864e5) {
        await atualizar(linha.id, { status: 'encerrado', motivo: `Sem formulário em ${DIAS_ESPERANDO_O_FORMULARIO} dias.` });
        continue;
      }
      const r = await entradaPelaTrocaNoPrescrev({
        evo: linha.id_member, email: linha.email, professorEvo: linha.professor_evo, desde: desdeQuandoConta(linha),
      });
      if (!r.recebido) { await atualizar(linha.id, { conferido_em: agora.toISOString() }); continue; }
      await atualizar(linha.id, {
        status: 'recebido', conferido_em: agora.toISOString(), recebido_em: r.anamnese_em ?? agora.toISOString(),
        cliente_id: r.cliente_id, critico: r.critico === true, professor: r.professor ?? null,
        oferta: r.critico ? null : (r.aluno?.sugestoes?.[0] ?? null),
        atividades_evo: r.atividades_evo ?? [], caminho: r.caminho ?? null,
        frases: {
          aluno: r.aluno?.texto ?? null,
          equipe: preencher(r.equipe?.texto, { quadro: quadro(r.caminho) }),
          marcado: r.mensagens?.marcado ?? null,
          passei: r.mensagens?.passei ?? null,
          passei_equipe: r.mensagens?.passei_equipe ?? null,
          resposta: r.avisos?.resposta ?? null,
        },
      });
      chegaram++;
      logger.info(`[troca-treino] Formulário do membro ${linha.id_member} chegou${r.critico ? ' (crítico)' : ''}.`);
    } catch (err) {
      logger.warn(`[troca-treino] Membro ${linha.id_member} não conferido: ${err.message}`);
    }
  }
  return chegaram;
}

// ──────────────────────────────────────────────
// 4. Os avisos: ao aluno e à equipe
// ──────────────────────────────────────────────

/** A frase do "recebi o seu questionário", na janela de contato. */
export async function avisarAlunos(agora = new Date()) {
  if (!envioReal() || !estaNaJanela(agora) || !peloOficial() || envioAosAlunosPausado()) return 0;
  const { data: linhas, error } = await supabase.from(TABELA).select('*').eq('status', 'recebido')
    .is('aluno_avisado_em', null).order('recebido_em', { ascending: true }).limit(10);
  if (error || !linhas?.length) return 0;
  let saiu = 0;
  for (const linha of linhas) {
    try {
      if (!linha.phone || !linha.frases?.aluno || await estaSuprimido(linha.phone)) {
        await atualizar(linha.id, { aluno_avisado_em: agora.toISOString(), motivo: 'Aviso ao aluno não saiu: sem celular, sem frase ou número suprimido.' });
        continue;
      }
      await enviarAoAluno({
        phone: linha.phone, texto: linha.frases.aluno, sentBy: SENT_BY_TROCA, abertura: true,
        nome: primeiroNome(linha.nome) || null, chave: 'troca:recebido', oficial: true,
        metadata: { troca_treino: linha.critico ? 'recebido_critico' : 'recebido', linha: linha.id },
      });
      await atualizar(linha.id, { aluno_avisado_em: new Date().toISOString() });
      saiu++;
    } catch (err) {
      if (err.semModelo) { logger.info(`[troca-treino] ${err.message}`); break; }
      logger.warn(`[troca-treino] Aviso ao membro ${linha.id_member} não saiu: ${err.message}`);
    }
  }
  return saiu;
}

/** Manda à pessoa da equipe e grava na conversa dela. */
async function mandarAEquipe(pessoa, texto, metadata) {
  const contato = await getOrCreateContact(pessoa.phone, pessoa.nome);
  const conversa = await getOrCreateConversation(contato.id);
  const resposta = await sendText(pessoa.phone, texto);
  await saveMessage({
    conversationId: conversa.id, contactId: contato.id, direction: 'outbound', content: texto, contentType: 'text',
    sentBy: SENT_BY_TROCA, evolutionMsgId: resposta?.key?.id || null, status: 'sent', metadata,
  });
}

/**
 * O aviso ao professor do treino (ou à coordenação de plantão, sem professor
 * ligado ou sem EQUIPE ativado), no turno de quem recebe; e o recado do aluno
 * que espera. Fora do turno, espera o próximo ciclo.
 */
export async function avisarEquipe(agora = new Date()) {
  if (!envioReal()) return 0;
  const { data: linhas, error } = await supabase.from(TABELA).select('*').eq('status', 'recebido')
    .or('aviso_equipe_em.is.null,and(recado.not.is.null,recado_entregue_em.is.null)').limit(20);
  if (error || !linhas?.length) return 0;

  const [ativos, equipe] = await Promise.all([equipeAtivada(), buscarEquipe()]);
  const horarios = new Map(equipe.map(m => [m.profile_id, m.horario ?? null]));
  let saiu = 0;
  for (const linha of linhas) {
    try {
      const rota = rotear({
        urgencia: 'proximos_dias', origem: 'troca_treino', professorId: linha.professor?.profile_id ?? null, ativos, horarios, agora,
      });
      if (!rota.pessoa || rota.quando?.acao !== 'enviar') continue; // fora do turno, ou ninguém: espera
      if (!linha.aviso_equipe_em && linha.frases?.equipe) {
        await mandarAEquipe(rota.pessoa, linha.frases.equipe, { troca_treino: 'aviso_equipe', linha: linha.id });
        await atualizar(linha.id, { aviso_equipe_em: new Date().toISOString() });
        saiu++;
      }
      if (linha.recado && !linha.recado_entregue_em && linha.frases?.resposta) {
        const texto = preencher(linha.frases.resposta, { aluno: linha.nome ?? 'O aluno', recado: linha.recado, quadro: quadro(linha.caminho) });
        await mandarAEquipe(rota.pessoa, texto, { troca_treino: 'recado', linha: linha.id });
        await atualizar(linha.id, { recado_entregue_em: new Date().toISOString() });
        saiu++;
      }
    } catch (err) {
      logger.warn(`[troca-treino] Aviso à equipe (membro ${linha.id_member}) não saiu: ${err.message}`);
    }
  }
  return saiu;
}

// ──────────────────────────────────────────────
// 5. A resposta do aluno
// ──────────────────────────────────────────────

/** A linha mais recente deste número, com o formulário recebido. */
async function linhaDoNumero(phone) {
  const { data, error } = await supabase.from(TABELA).select('*').eq('phone', phone).eq('status', 'recebido')
    .order('recebido_em', { ascending: false }).limit(1).maybeSingle();
  if (error) return null;
  return data;
}

/**
 * Quem recebeu a oferta do encontro escreveu. "Sim": marca no Prescrev e
 * reserva a sessão no EVO. Outra coisa: recado ao professor. Devolve true
 * quando a mensagem era com a troca de treino (e já foi respondida).
 * `deps` existe para o teste trocar o Prescrev e o EVO.
 */
export async function tratarResposta({ phone, texto, responder }, deps = {}) {
  const d = {
    ligado: () => habilitado() && envioReal(),
    linhaDoNumero, marcar: marcarEncontroNoPrescrev, reservar: reservarSessaoDoEncontro, atualizar, ...deps,
  };
  if (!d.ligado()) return false;
  const linha = await d.linhaDoNumero(phone);
  const acao = oQueFazerComAResposta(linha, texto);
  if (acao === 'nada') return false;

  const nome = primeiroNome(linha.nome) || '';
  const professor = primeiroNome(linha.professor?.nome ?? '') || null;
  const dizer = (modelo, valores = {}) => {
    const t = preencher(modelo, { nome, professor, ...valores });
    return nome ? t : t.replace(/^\{nome\},\s*/, '').replace(/^./, x => x.toUpperCase());
  };

  if (acao === 'marcar') {
    try {
      const o = linha.oferta;
      const r = await d.marcar({ cliente: linha.cliente_id, dia: o.dia, hora: o.hora, modalidade: o.modalidade });
      const sessao = await d.reservar({
        marcacao: r.marcacao,
        ficha: { aluno: { evo_id: linha.id_member }, modalidades: [{ slug: o.modalidade, atividades_evo: linha.atividades_evo ?? [] }] },
      });
      await d.atualizar(linha.id, { encontro: { ...r.marcacao, sessao } });
      const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
      const dia = `${SEMANA[new Date(`${o.dia}T12:00:00Z`).getUTCDay()]}, ${ddmm(o.dia)}`;
      const [h, m] = String(o.hora).split(':');
      let frase = dizer(linha.frases?.marcado, { dia, hora: `${Number(h)}h${m === '00' ? '' : m}` });
      // Sem a sessão reservada, a frase não promete a reserva.
      if (!['reservada', 'ja_tinha'].includes(sessao)) frase = frase.replace(/\s*A sessão já está reservada\.$/, '');
      await responder(frase, SENT_BY_TROCA, { troca_treino: 'marcado', linha: linha.id, sessao });
      return true;
    } catch (err) {
      // O horário foi pego nesse meio-tempo, ou o Prescrev não respondeu: vira recado.
      logger.warn(`[troca-treino] Encontro do membro ${linha.id_member} não marcado: ${err.message}`);
    }
  }

  // Recado ao professor: um por vez — o seguinte, enquanto o primeiro espera, só se acrescenta.
  const novo = recadoDoAluno(texto);
  const pendente = linha.recado && !linha.recado_entregue_em;
  await d.atualizar(linha.id, {
    recado: pendente ? recadoDoAluno(`${linha.recado} / ${novo}`) : novo,
    recado_em: new Date().toISOString(), recado_entregue_em: null,
  });
  if (!pendente) {
    await responder(dizer(professor ? linha.frases?.passei : linha.frases?.passei_equipe), SENT_BY_TROCA, { troca_treino: 'recado', linha: linha.id });
  }
  return true;
}

// ──────────────────────────────────────────────
// O ciclo
// ──────────────────────────────────────────────

let rodando = false;

/** Chamado no ciclo dos encaminhamentos. Nunca lança. */
export async function cicloDaTrocaDeTreino(agora = new Date()) {
  if (!habilitado() || rodando) return;
  rodando = true;
  try {
    await levantarConvites(agora);
    await enviarConvites(agora);
    if (envioReal()) {
      await acompanharFormularios(agora);
      await avisarAlunos(agora);
      await avisarEquipe(agora);
    }
  } catch (err) {
    logger.warn('[troca-treino] Ciclo:', err.message);
  } finally {
    rodando = false;
  }
}
