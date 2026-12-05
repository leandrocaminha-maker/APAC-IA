/**
 * src/services/aula-professores-regras.js
 * Quem acompanha cada aula experimental: o professor do horário.
 *
 * Puras: não chamam o banco, o Prescrev nem o WhatsApp. Quem chama é
 * `gerencia.js` (os avisos) e `retorno-aula.js` (a resposta do professor).
 *
 * ## Por que existe (04/12/2026)
 *
 * Os avisos de aula iam à coordenação, e era ela quem contava se a pessoa
 * veio e como saiu. A coordenadora saiu de licença por alguns meses. Decisão
 * do responsável: o aviso vai ao professor que dá a aula naquele horário, e é
 * ele quem responde; o que não for de piscina nem de musculação, ou cair fora
 * da escala, vai ao gerente.
 *
 * ## De onde vem cada coisa
 *
 *  - A ESCALA (quem, em que área, em que faixa do início da aula) é a que o
 *    responsável ditou, e mora aqui.
 *  - No sábado, toda aula é do professor do sábado, seja qual for a atividade.
 *  - O WhatsApp é o cadastrado no painel (Gerência → avisos) e, sem ele, o de
 *    quem ativou o EQUIPE (`acomp_equipe`).
 *  - O horário de trabalho é o cadastrado no Prescrev (tela Acompanhamento),
 *    o mesmo do acompanhamento: nada sai para o professor fora dele. Quem não
 *    tem horário lá recebe na janela dos avisos do painel.
 *
 * Sem professor que sirva, o aviso vai ao gerente com o motivo.
 */
import { normalizar } from './gerencia-regras.js';
import { emHorario } from './acompanhamento/horario.js';

const OFFSET_SP_MS = -3 * 60 * 60 * 1000;

/** As áreas com escala. O que não casa nenhuma é "demais atividades". */
export const AREAS = {
  piscina: { rotulo: 'piscina', termos: ['natacao', 'hidro'] },
  musculacao: { rotulo: 'musculação', termos: ['musculacao'] },
};

/**
 * A escala, pelo INÍCIO da aula (hora de São Paulo), as duas pontas inclusive.
 * O nome é o primeiro nome de quem ativou o EQUIPE.
 */
export const ESCALA = [
  { area: 'piscina', de: '06:00', ate: '10:30', professor: 'Andreia' },
  { area: 'piscina', de: '10:31', ate: '12:05', professor: 'Aline' },
  { area: 'piscina', de: '15:00', ate: '21:00', professor: 'Marcos' },
  { area: 'musculacao', de: '06:00', ate: '16:45', professor: 'Vanessa' },
  { area: 'musculacao', de: '17:15', ate: '18:45', professor: 'Anselmo' },
  { area: 'musculacao', de: '19:15', ate: '21:00', professor: 'Gustavo' },
];

/** No sábado toda aula, de qualquer atividade e horário, é de uma pessoa só. */
export const PROFESSOR_DO_SABADO = 'Nicholas';
const SABADO = 6;

/** Todos os nomes da escala — os que o painel deixa cadastrar com WhatsApp. */
export const PROFESSORES_DA_ESCALA = [...new Set([...ESCALA.map(e => e.professor), PROFESSOR_DO_SABADO])];

const minutos = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const primeiroNome = (nome) => normalizar(nome).split(' ')[0] || '';

function partesSP(iso) {
  const d = new Date(new Date(iso).getTime() + OFFSET_SP_MS);
  return { minutos: d.getUTCHours() * 60 + d.getUTCMinutes(), semana: d.getUTCDay() };
}

/** 'piscina', 'musculacao' ou `null` (demais atividades). */
export function areaDaAtividade(atividade) {
  const nome = normalizar(atividade);
  if (!nome) return null;
  for (const [area, a] of Object.entries(AREAS)) {
    if (a.termos.some(t => nome.includes(t))) return area;
  }
  return null;
}

/**
 * O professor da escala para esta aula: `{ area, professor }`, ou
 * `{ area, professor: null }` quando a área tem escala e o horário não cai
 * em faixa nenhuma, ou `null` nas demais atividades. No sábado é sempre o
 * professor do sábado, com `area` null quando a atividade não tem escala.
 */
export function escalaDaAula(aula) {
  const area = areaDaAtividade(aula?.atividade);
  const quando = Date.parse(aula?.experimental_at || '');
  if (!Number.isFinite(quando)) return null;
  const { minutos: m, semana } = partesSP(quando);
  if (semana === SABADO) return { area, professor: PROFESSOR_DO_SABADO };
  if (!area) return null;
  const faixa = ESCALA.find(e => e.area === area && m >= minutos(e.de) && m <= minutos(e.ate));
  return { area, professor: faixa?.professor ?? null };
}

/**
 * O WhatsApp deste professor da escala: o número cadastrado no painel
 * (Gerência → avisos), e sem ele o de quem ativou o EQUIPE — só se for um só
 * com aquele primeiro nome.
 * @returns {{ nome: string, phone: string } | null}
 */
function membroPeloNome(nome, { ativos, professores }) {
  const alvo = primeiroNome(nome);
  const doPainel = Object.entries(professores ?? {}).find(([n]) => primeiroNome(n) === alvo)?.[1];
  if (doPainel) return { nome, phone: doPainel };
  const achados = (ativos ?? []).filter(a => primeiroNome(a.nome) === alvo);
  return achados.length === 1 ? { nome, phone: achados[0].phone } : null;
}

/** Este membro da equipe está na escala? Devolve o nome como está nela, ou `null`. */
export function nomeNaEscala(membro) {
  const nome = primeiroNome(membro?.nome);
  return nome ? PROFESSORES_DA_ESCALA.find(p => primeiroNome(p) === nome) ?? null : null;
}

/**
 * O horário de trabalho de cada um pelo primeiro nome, da lista da equipe do
 * Prescrev. Dois com o mesmo primeiro nome: nenhum entra (não se escolhe um).
 * @returns {Map<string, object|null>}
 */
export function horariosPorNome(listaDoPrescrev) {
  const mapa = new Map();
  const repetidos = new Set();
  for (const m of listaDoPrescrev ?? []) {
    const nome = primeiroNome(m.nome_completo || m.nome);
    if (!nome) continue;
    if (mapa.has(nome)) repetidos.add(nome);
    mapa.set(nome, m.horario ?? null);
  }
  for (const nome of repetidos) mapa.delete(nome);
  return mapa;
}

const temFaixa = (horario) => Object.values(horario ?? {}).some(f => Array.isArray(f) && f.length);

/** A aula é deste professor, pela escala? */
export function aulaEhDoProfessor(aula, membro) {
  const nome = primeiroNome(membro?.nome);
  return !!nome && primeiroNome(escalaDaAula(aula)?.professor) === nome;
}

/**
 * Quem recebe os avisos desta aula.
 *
 * O horário em que o aviso pode sair é o de trabalho do professor no
 * Prescrev; quem não tem horário lá (ou não está lá) recebe na janela dos
 * avisos do painel, em qualquer dia — o número foi cadastrado para isso.
 *
 * @param {object} aula  `{ atividade, experimental_at }`
 * @param {object} equipe
 * @param {object[]} equipe.ativos        linhas de `acomp_equipe`
 * @param {Record<string, string>} [equipe.professores]  nome da escala → WhatsApp, do painel
 * @param {Map<string, object|null>} equipe.horarios     de `horariosPorNome`
 * @param {{ horaInicio: string, horaFim: string }} [equipe.janela]  a dos avisos do painel
 * @returns {{ pessoa: { nome: string, phone: string }, horario: object } | { pessoa: null, motivo: string }}
 */
export function professorDaAula(aula, { ativos, professores = {}, horarios, janela = null }) {
  const e = escalaDaAula(aula);
  if (!e) return { pessoa: null, motivo: 'atividade sem professor na escala' };
  if (!e.professor) return { pessoa: null, motivo: `horário fora da escala da ${AREAS[e.area].rotulo}` };

  const pessoa = membroPeloNome(e.professor, { ativos, professores });
  if (!pessoa) return { pessoa: null, motivo: `${e.professor} sem WhatsApp: cadastre o número no painel` };

  const doPrescrev = horarios?.get(primeiroNome(e.professor)) ?? null;
  if (temFaixa(doPrescrev)) return { pessoa, horario: doPrescrev };
  const faixa = [[janela?.horaInicio ?? '08:00', janela?.horaFim ?? '20:30']];
  return { pessoa, horario: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(d => [String(d), faixa])) };
}

/**
 * Reparte os avisos de um ciclo entre o gerente e os professores.
 *
 *  - Alertas do atendimento: só ao gerente.
 *  - Aviso de aula com destino `gerente`: ao gerente.
 *  - Com destino `coordenacao` ou `ambos`: ao professor da aula, no horário de
 *    trabalho dele; fora dele espera o próximo ciclo. Sem professor que sirva,
 *    ao gerente, com o motivo. `ambos` vai também ao gerente.
 *  - Sem a equipe (`equipe` null: o Prescrev não respondeu), o que é do
 *    professor espera, e o gerente recebe só o que já era dele.
 *
 * O gerente e o professor têm chaves separadas no que já foi avisado: um ter
 * recebido não cala o aviso do outro.
 *
 * @param {object}   p
 * @param {object[]} p.alertas     já filtrados (novos, sem baixa)
 * @param {object[]} p.aulas       de `avisosDeAula`
 * @param {Record<string, string>} p.avisados
 * @param {object|null} p.equipe   o que `professorDaAula` recebe
 * @param {boolean}  p.gerenteNoHorario  dia útil e dentro da janela dos avisos
 * @param {number}   [p.teto]      avisos de aula por mensagem de professor
 * @returns {Array<{ para: 'gerente'|'professor', pessoa?: object, alertas: object[], aulas: object[] }>}
 *   cada aviso de aula sai com `chaveDoEnvio` (a que se grava) e, no do gerente
 *   por falta de professor, `motivo`
 */
export function repartirAvisos({ alertas = [], aulas = [], avisados = {}, equipe = null, gerenteNoHorario, teto = 8, agora = new Date() }) {
  const doGerente = [];
  const porProfessor = new Map();

  for (const aviso of aulas) {
    const chaveGerente = aviso.chave;
    const chaveProfessor = `${aviso.chave}:professor`;
    let aoGerente = aviso.destino !== 'coordenacao';
    let motivo = null;

    if (aviso.destino !== 'gerente') {
      if (!equipe) {
        // Não se sabe quem é o professor: não vira "sem professor" no gerente.
      } else {
        const r = professorDaAula(aviso.aula, equipe);
        if (!r.pessoa) {
          motivo = r.motivo;
          aoGerente = true;
        } else if (!avisados[chaveProfessor] && emHorario(r.horario, agora)) {
          const pacote = porProfessor.get(r.pessoa.phone)
            || porProfessor.set(r.pessoa.phone, { para: 'professor', pessoa: r.pessoa, alertas: [], aulas: [] }).get(r.pessoa.phone);
          if (pacote.aulas.length < teto) pacote.aulas.push({ ...aviso, chaveDoEnvio: chaveProfessor });
        }
      }
    }

    if (aoGerente && gerenteNoHorario && !avisados[chaveGerente]) {
      doGerente.push({ ...aviso, chaveDoEnvio: chaveGerente, ...(motivo ? { motivo } : {}) });
    }
  }

  const pacotes = [];
  const alertasDoGerente = gerenteNoHorario ? alertas : [];
  if (alertasDoGerente.length || doGerente.length) {
    pacotes.push({ para: 'gerente', alertas: alertasDoGerente, aulas: doGerente });
  }
  return [...pacotes, ...porProfessor.values()];
}
