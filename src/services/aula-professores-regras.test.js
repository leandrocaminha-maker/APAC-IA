/**
 * Testes da escala dos professores nas aulas experimentais.
 *
 *   node --test src/services/aula-professores-regras.test.js
 *
 * Puros. A escala é a que o responsável ditou em 04/12/2026.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  areaDaAtividade, escalaDaAula, professorDaAula, repartirAvisos, aulaEhDoProfessor, nomeNaEscala, horariosPorNome,
  PROFESSORES_DA_ESCALA,
} from './aula-professores-regras.js';
import { mensagemDoCiclo, presencaDaAula } from './gerencia-regras.js';

const sp = (s) => new Date(`${s}-03:00`);
// 03/12/2026 é quinta-feira.
const aula = (atividade, hora, dia = '2026-12-03') => ({
  leadId: 1, nome: 'Luiza', atividade, experimental_at: sp(`${dia}T${hora}:00`).toISOString(),
});
const quem = (atividade, hora) => escalaDaAula(aula(atividade, hora))?.professor ?? null;

const SEMANA = Object.fromEntries(['1', '2', '3', '4', '5'].map(d => [d, [['06:00', '12:00']]]));
const TARDE = Object.fromEntries(['1', '2', '3', '4', '5'].map(d => [d, [['15:00', '21:00']]]));
const ativos = [
  { phone: '5511900000001', profile_id: 'van', nome: 'Vanessa', papel: 'professor' },
  { phone: '5511900000002', profile_id: 'ali', nome: 'Aline', papel: 'professor' },
  { phone: '5511900000003', profile_id: 'mar', nome: 'Marcos', papel: 'professor' },
  { phone: '5511900000009', profile_id: 'leo', nome: 'Leandro', papel: 'master' },
];
// A lista da equipe do Prescrev: o Nicholas está lá sem horário cadastrado.
const horarios = horariosPorNome([
  { nome: 'Vanessa', nome_completo: 'VANESSA ROBERT', horario: SEMANA },
  { nome: 'Aline', nome_completo: 'Aline Ap. Silva Camargo', horario: SEMANA },
  { nome: 'Marcos', nome_completo: 'Marcos Lima', horario: TARDE },
  { nome: 'Nicholas', nome_completo: 'Nicholas Souza', horario: null },
]);
const janela = { horaInicio: '10:00', horaFim: '20:30' };
const equipe = { ativos, horarios, professores: {}, janela };

test('a área sai do nome da atividade, sem acento nem caixa', () => {
  assert.equal(areaDaAtividade('NATAÇÃO ADULTO'), 'piscina');
  assert.equal(areaDaAtividade('Natação Bebê 1 e 2'), 'piscina');
  assert.equal(areaDaAtividade('HIDROGINÁSTICA'), 'piscina');
  assert.equal(areaDaAtividade('Hidro Zen & Meditação'), 'piscina');
  assert.equal(areaDaAtividade('Musculação'), 'musculacao');
  for (const a of ['MAT PILATES', 'CYCLING', 'BOXE FITNESS', 'Funcional Kids', 'HATHA IOGA', '', null]) {
    assert.equal(areaDaAtividade(a), null, String(a));
  }
});

test('a escala, pelo início da aula, com as pontas dentro', () => {
  assert.equal(quem('Natação Adulto', '06:00'), 'Andreia');
  assert.equal(quem('Natação Bebê 1 e 2', '10:30'), 'Andreia');
  assert.equal(quem('Natação Adulto', '10:40'), 'Aline');
  assert.equal(quem('Hidroginástica', '11:20'), 'Aline');
  assert.equal(quem('Natação Adulto', '12:05'), 'Aline');
  assert.equal(quem('Hidroginástica', '15:00'), 'Marcos');
  assert.equal(quem('Natação Infantil N1', '19:40'), 'Marcos');
  assert.equal(quem('Natação Adulto', '21:00'), 'Marcos');

  assert.equal(quem('Musculação', '06:00'), 'Vanessa');
  assert.equal(quem('MUSCULAÇÃO', '16:45'), 'Vanessa');
  assert.equal(quem('Musculação', '17:15'), 'Anselmo');
  assert.equal(quem('Musculação', '18:45'), 'Anselmo');
  assert.equal(quem('Musculação', '19:15'), 'Gustavo');
  assert.equal(quem('MUSCULAÇÃO', '21:00'), 'Gustavo');
});

test('fora das faixas, ou em outra atividade, a escala não tem professor', () => {
  assert.deepEqual(escalaDaAula(aula('Natação Adulto', '12:20')), { area: 'piscina', professor: null });
  assert.deepEqual(escalaDaAula(aula('Musculação', '17:00')), { area: 'musculacao', professor: null });
  assert.deepEqual(escalaDaAula(aula('Musculação', '19:00')), { area: 'musculacao', professor: null });
  assert.equal(escalaDaAula(aula('MAT PILATES', '19:00')), null);
  assert.equal(escalaDaAula({ atividade: 'Musculação', experimental_at: null }), null);
});

test('sábado: toda aula é do Nicholas, seja qual for a atividade e o horário', () => {
  const sab = (atividade, hora) => escalaDaAula(aula(atividade, hora, '2026-12-05')).professor;
  assert.equal(sab('Natação Bebê 1 e 2', '10:00'), 'Nicholas');
  assert.equal(sab('Musculação', '09:00'), 'Nicholas');
  assert.equal(sab('Natação Adulto', '12:20'), 'Nicholas');
  assert.equal(sab('MAT PILATES', '08:00'), 'Nicholas');
  assert.equal(sab(null, '08:00'), 'Nicholas');
  // Sexta e domingo seguem a escala da semana.
  assert.equal(escalaDaAula(aula('Musculação', '09:00', '2026-12-04')).professor, 'Vanessa');
  assert.equal(escalaDaAula(aula('MAT PILATES', '09:00', '2026-12-06')), null);
  assert.ok(PROFESSORES_DA_ESCALA.includes('Nicholas') && PROFESSORES_DA_ESCALA.length === 7);
});

test('o WhatsApp do professor: o do painel antes do EQUIPE; sem nenhum, vai ao gerente', () => {
  assert.equal(professorDaAula(aula('Musculação', '08:15'), equipe).pessoa.phone, '5511900000001');
  assert.match(professorDaAula(aula('Natação Adulto', '08:30'), equipe).motivo, /Andreia sem WhatsApp: cadastre o número no painel/);
  assert.match(professorDaAula(aula('CYCLING', '19:45'), equipe).motivo, /atividade sem professor na escala/);
  assert.match(professorDaAula(aula('Natação Adulto', '12:20'), equipe).motivo, /fora da escala da piscina/);

  const comPainel = { ...equipe, professores: { Andreia: '5511911110000', Vanessa: '5511922220000', Nicholas: '5511933330000' } };
  assert.deepEqual(professorDaAula(aula('Natação Adulto', '08:30'), comPainel).pessoa, { nome: 'Andreia', phone: '5511911110000' });
  assert.equal(professorDaAula(aula('Musculação', '08:15'), comPainel).pessoa.phone, '5511922220000');
  assert.equal(professorDaAula(aula('Musculação', '09:00', '2026-12-05'), comPainel).pessoa.nome, 'Nicholas');

  // Dois com o mesmo primeiro nome no EQUIPE: não se escolhe um — o painel desempata.
  const dois = { ...equipe, ativos: [...ativos, { phone: 'x', profile_id: 'v2', nome: 'Vanessa Lima' }] };
  assert.match(professorDaAula(aula('Musculação', '08:15'), dois).motivo, /Vanessa sem WhatsApp/);
});

test('o horário do aviso: o do Prescrev; sem ele, a janela dos avisos, todo dia', () => {
  const comPainel = { ...equipe, professores: { Andreia: '5511911110000', Nicholas: '5511933330000' } };
  assert.equal(professorDaAula(aula('Musculação', '08:15'), comPainel).horario, SEMANA);
  // A Andreia não está na lista do Prescrev, e o Nicholas está sem horário.
  for (const a of [aula('Natação Adulto', '08:30'), aula('Musculação', '09:00', '2026-12-05')]) {
    const h = professorDaAula(a, comPainel).horario;
    assert.deepEqual(h['6'], [['10:00', '20:30']]);
    assert.equal(Object.keys(h).length, 7);
  }
  // Dois com o mesmo primeiro nome no Prescrev: nenhum horário é escolhido.
  assert.equal(horariosPorNome([{ nome_completo: 'Ana A', horario: SEMANA }, { nome_completo: 'Ana B', horario: TARDE }]).has('ana'), false);
});

test('repartição: no sábado o Nicholas recebe, com o gerente fora da janela', () => {
  const comPainel = { ...equipe, professores: { Nicholas: '5511933330000' } };
  const aulas = [
    aviso(1, 'Natação Bebê 1 e 2', '10:00', 'coordenacao'),
    aviso(2, 'MAT PILATES', '09:00', 'coordenacao'),
  ].map(a => ({ ...a, aula: { ...a.aula, experimental_at: sp('2026-12-05T10:00:00').toISOString() } }));
  const pacotes = repartirAvisos({ aulas, equipe: comPainel, gerenteNoHorario: false, agora: sp('2026-12-05T11:30:00') });
  assert.deepEqual(pacotes.map(p => [p.pessoa.nome, p.pessoa.phone, p.aulas.length]), [['Nicholas', '5511933330000', 2]]);
  // Antes das 10h (a janela dos avisos) ele ainda não recebe.
  assert.deepEqual(repartirAvisos({ aulas, equipe: comPainel, gerenteNoHorario: false, agora: sp('2026-12-05T09:00:00') }), []);
});

test('quem é da escala, e de quem é cada aula', () => {
  assert.equal(nomeNaEscala({ nome: 'vanessa robert' }), 'Vanessa');
  assert.equal(nomeNaEscala({ nome: 'Leandro' }), null);
  assert.equal(nomeNaEscala({ nome: 'Nicholas' }), 'Nicholas');
  assert.equal(aulaEhDoProfessor(aula('Musculação', '08:15', '2026-12-05'), { nome: 'Nicholas' }), true);
  assert.equal(aulaEhDoProfessor(aula('Musculação', '08:15', '2026-12-05'), ativos[0]), false);
  assert.equal(aulaEhDoProfessor(aula('Musculação', '08:15'), ativos[0]), true);
  assert.equal(aulaEhDoProfessor(aula('Musculação', '17:15'), ativos[0]), false);
  assert.equal(aulaEhDoProfessor(aula('CYCLING', '08:15'), ativos[0]), false);
});

// ── A repartição do ciclo ────────────────────

const aviso = (leadId, atividade, hora, destino, evento = 'sem_presenca') => {
  const a = { ...aula(atividade, hora), leadId };
  return { chave: `aula:${leadId}:${a.experimental_at}:${evento}:todas`, regra: { id: 'todas', nome: 'Todas' }, evento, aula: a, destino };
};
const QUINTA_11H = sp('2026-12-03T11:00:00');

test('repartição: a aula vai ao professor do horário, e ao gerente o que não tem professor', () => {
  const aulas = [
    aviso(1, 'Musculação', '08:15', 'coordenacao'),      // Vanessa
    aviso(2, 'Natação Adulto', '08:30', 'coordenacao'),  // Andreia sem EQUIPE → gerente
    aviso(3, 'CYCLING', '19:45', 'coordenacao'),         // demais → gerente
    aviso(4, 'Musculação', '09:15', 'gerente'),          // só gerente
  ];
  const alertas = [{ chave: 'x', tipo: 'cliente_sem_resposta' }];
  const pacotes = repartirAvisos({ alertas, aulas, equipe, gerenteNoHorario: true, agora: QUINTA_11H });

  const gerente = pacotes.find(p => p.para === 'gerente');
  assert.deepEqual(gerente.aulas.map(a => a.aula.leadId), [2, 3, 4]);
  assert.match(gerente.aulas[0].motivo, /Andreia sem WhatsApp/);
  assert.equal(gerente.aulas[2].motivo, undefined);
  assert.equal(gerente.alertas.length, 1);
  assert.equal(gerente.aulas[0].chaveDoEnvio, aulas[1].chave);

  const prof = pacotes.filter(p => p.para === 'professor');
  assert.equal(prof.length, 1);
  assert.equal(prof[0].pessoa.nome, 'Vanessa');
  assert.deepEqual(prof[0].aulas.map(a => a.chaveDoEnvio), [`${aulas[0].chave}:professor`]);
});

test('repartição: "ambos" vai aos dois, cada um com a sua chave; o que já saiu não repete', () => {
  const a = aviso(1, 'Musculação', '08:15', 'ambos');
  const p = (avisados) => repartirAvisos({ aulas: [a], avisados, equipe, gerenteNoHorario: true, agora: QUINTA_11H });

  assert.deepEqual(p({}).map(x => x.para), ['gerente', 'professor']);
  // O gerente já recebeu antes da mudança: o professor ainda recebe.
  assert.deepEqual(p({ [a.chave]: 'x' }).map(x => x.para), ['professor']);
  assert.deepEqual(p({ [`${a.chave}:professor`]: 'x' }).map(x => x.para), ['gerente']);
  assert.deepEqual(p({ [a.chave]: 'x', [`${a.chave}:professor`]: 'x' }), []);
});

test('repartição: o professor só recebe no horário dele; o gerente, na janela dos avisos', () => {
  const tarde = aviso(1, 'Natação Infantil N1', '19:00', 'coordenacao');   // Marcos, das 15h às 21h
  const manha = aviso(2, 'Musculação', '08:15', 'ambos');
  const de = (agora, gerenteNoHorario) => repartirAvisos({ aulas: [tarde, manha], equipe, gerenteNoHorario, agora })
    .map(p => `${p.para === 'professor' ? p.pessoa.nome : 'gerente'}:${p.aulas.length}`);

  assert.deepEqual(de(QUINTA_11H, true), ['gerente:1', 'Vanessa:1']);                 // o Marcos espera as 15h
  assert.deepEqual(de(sp('2026-12-03T15:30:00'), true), ['gerente:1', 'Marcos:1']);   // a Vanessa já saiu
  assert.deepEqual(de(sp('2026-12-03T07:00:00'), false), ['Vanessa:1']);              // antes da janela do gerente
  assert.deepEqual(de(sp('2026-12-03T22:00:00'), false), []);
});

test('repartição: sem a equipe do Prescrev, o que é do professor espera e não cai no gerente', () => {
  const aulas = [aviso(1, 'Musculação', '08:15', 'coordenacao'), aviso(2, 'Musculação', '09:15', 'ambos')];
  const pacotes = repartirAvisos({ aulas, equipe: null, gerenteNoHorario: true, agora: QUINTA_11H });
  assert.equal(pacotes.length, 1);
  assert.deepEqual(pacotes[0].aulas.map(a => a.aula.leadId), [2]);
  assert.equal(pacotes[0].aulas[0].motivo, undefined);
});

test('repartição: o teto por mensagem deixa o resto para o próximo ciclo', () => {
  const aulas = Array.from({ length: 5 }, (_, i) => aviso(i + 1, 'Musculação', '08:15', 'coordenacao'));
  const [p] = repartirAvisos({ aulas, equipe, gerenteNoHorario: false, teto: 3, agora: QUINTA_11H });
  assert.equal(p.aulas.length, 3);
});

// ── Os textos ────────────────────────────────

test('mensagem ao professor: pelo nome, sem regra nem link; ao gerente, o motivo', () => {
  const a = aviso(1, 'Musculação', '08:15', 'coordenacao');
  const aoProfessor = mensagemDoCiclo({ aulas: [a], link: 'https://crm/crm', professor: 'Vanessa' }, QUINTA_11H);
  assert.match(aoProfessor, /^\*Aulas experimentais — AP Academia\*\nVanessa, uma aula sua para acompanhar/);
  assert.match(aoProfessor, /Responda citando esta mensagem/);
  assert.ok(!aoProfessor.includes('Regra:') && !aoProfessor.includes('https://crm/crm'));

  const aoGerente = mensagemDoCiclo({ aulas: [{ ...a, motivo: 'Andreia ainda não ativou o EQUIPE no WhatsApp' }], link: 'https://crm/crm' }, QUINTA_11H);
  assert.match(aoGerente, /_Regra: Todas_\n_Sem professor para avisar: Andreia ainda não ativou o EQUIPE no WhatsApp\._/);
  assert.ok(aoGerente.endsWith('https://crm/crm'));
});

test('a presença confirmada diz por quem', () => {
  assert.equal(presencaDaAula({ retorno: { presenca: 'veio', por_nome: 'Vanessa', por_papel: 'professor' } }), 'presença confirmada por Vanessa');
  assert.equal(presencaDaAula({ retorno: { presenca: 'faltou', por_papel: 'gerente' } }), 'falta confirmada pela gerência');
  assert.equal(presencaDaAula({ retorno: { presenca: 'veio' } }), 'presença confirmada pela coordenação');
});
