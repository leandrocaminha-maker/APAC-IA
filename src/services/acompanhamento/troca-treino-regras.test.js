/**
 * node --test src/services/acompanhamento/troca-treino-regras.test.js
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  candidatosDaTroca, ddmm, desdeQuandoConta, ehAceite, oQueFazerComAResposta, preencher, recadoDoAluno, treinoQueVence,
  vencidosDaTroca,
} from './troca-treino-regras.js';

const treino = (id, inicio, validade, extra = {}) => ({ id, inicio, validade, professor_id: 7, professor: 'ROGERIO', ...extra });

test('o treino que vence em até 7 dias, sem o seguinte, é o da troca', () => {
  assert.equal(treinoQueVence([treino(1, '2026-10-20', '2026-12-10')], '2026-12-03').id, 1);
  assert.equal(treinoQueVence([treino(1, '2026-10-20', '2026-12-03')], '2026-12-03').id, 1, 'vence hoje');
});

test('fora da semana da troca, não', () => {
  assert.equal(treinoQueVence([treino(1, '2026-10-20', '2026-12-11')], '2026-12-03'), null, 'faltam 8 dias');
  assert.equal(treinoQueVence([treino(1, '2026-10-20', '2026-12-02')], '2026-12-03'), null, 'já venceu');
  assert.equal(treinoQueVence([treino(1, '2026-10-20', null)], '2026-12-03'), null, 'sem validade');
  assert.equal(treinoQueVence([], '2026-12-03'), null);
});

test('com o treino seguinte já lançado, não há troca a convidar', () => {
  assert.equal(treinoQueVence([treino(1, '2026-10-20', '2026-12-08'), treino(2, '2026-12-09', '2027-02-01')], '2026-12-03'), null);
});

test('vale o treino em curso, e não um antigo', () => {
  const t = treinoQueVence([treino(1, '2026-08-01', '2026-09-30'), treino(2, '2026-10-20', '2026-12-08')], '2026-12-03');
  assert.equal(t.id, 2);
});

test('candidatos: só quem foi lido há pouco e sem erro, em ordem de validade', () => {
  const agora = new Date('2026-12-03T15:00:00Z');
  const carteira = [
    { id_member: 10, nome: 'Ana', lido_em: '2026-12-03T09:00:00Z', erro: null, treinos: [treino(1, '2026-10-20', '2026-12-09')] },
    { id_member: 11, nome: 'Bia', lido_em: '2026-12-03T09:00:00Z', erro: null, treinos: [treino(2, '2026-10-20', '2026-12-05')] },
    { id_member: 12, nome: 'Caio', lido_em: '2026-11-28T09:00:00Z', erro: null, treinos: [treino(3, '2026-10-20', '2026-12-05')] },
    { id_member: 13, nome: 'Davi', lido_em: null, erro: null, treinos: [] },
    { id_member: 14, nome: 'Eva', lido_em: '2026-12-03T09:00:00Z', erro: 'HTTP 500', treinos: [treino(4, '2026-10-20', '2026-12-05')] },
    { id_member: 15, nome: 'Fabio', lido_em: '2026-12-03T09:00:00Z', erro: null, treinos: [treino(5, '2026-10-20', '2027-01-20')] },
  ];
  const r = candidatosDaTroca(carteira, { agora, hoje: '2026-12-03' });
  assert.deepEqual(r.map(c => c.id_member), [11, 10]);
  assert.deepEqual(r[0], { id_member: 11, nome: 'Bia', treino_id: '2', validade: '2026-12-05', professor_evo: 7, professor_evo_nome: 'ROGERIO' });
});

test('"sim" e as formas de dizer sim aceitam o horário', () => {
  for (const t of ['Sim', 'sim!', 'Sim, pode ser', 'pode', 'Pode marcar', 'Fica bom', 'fica ótimo', 'Tá bom', 'Combinado',
    'Confirmado', 'ok', 'Perfeito, obrigada', 'fechado', '👍', 'Bora']) {
    assert.equal(ehAceite(t), true, t);
  }
});

test('ressalva, pergunta ou outro horário não é sim', () => {
  for (const t of ['Sim, mas prefiro outro dia', 'não', 'Não posso', 'pode ser depois das 18?', 'Prefiro outro horário',
    'qual o horário?', 'Talvez', 'ok, mas só se der', '', 'Oi', 'obrigada',
    'Sim eu consigo ir na quinta de manhã se for antes das oito horas']) {
    assert.equal(ehAceite(t), false, t);
  }
});

test('o que fazer com a resposta', () => {
  const oferta = { dia: '2026-12-10', hora: '07:15', modalidade: 'musculacao' };
  assert.equal(oQueFazerComAResposta(null, 'sim'), 'nada');
  assert.equal(oQueFazerComAResposta({ status: 'convidado' }, 'sim'), 'nada', 'o formulário ainda não chegou');
  assert.equal(oQueFazerComAResposta({ status: 'recebido', critico: false, oferta, encontro: null }, 'Sim'), 'marcar');
  assert.equal(oQueFazerComAResposta({ status: 'recebido', critico: false, oferta, encontro: null }, 'prefiro sexta'), 'recado');
  assert.equal(oQueFazerComAResposta({ status: 'recebido', critico: true, oferta: null, encontro: null }, 'sim'), 'recado', 'ao crítico não se oferece horário');
  assert.equal(oQueFazerComAResposta({ status: 'recebido', critico: false, oferta: null, encontro: null }, 'sim'), 'recado', 'sem horário oferecido');
  assert.equal(oQueFazerComAResposta({ status: 'recebido', critico: false, oferta, encontro: { id: 'x' } }, 'sim'), 'recado', 'já marcado');
});

test('preencher troca só o que veio', () => {
  assert.equal(preencher('{nome}, vale até {validade_treino}: {link}', { nome: 'Ana', validade_treino: '17/12' }),
    'Ana, vale até 17/12: {link}');
  assert.equal(ddmm('2026-12-17'), '17/12');
});

test('o recado vai numa linha, sem aspas duplas e cortado', () => {
  assert.equal(recadoDoAluno('Posso  ir\nna "sexta"?'), "Posso ir na 'sexta'?");
  assert.equal(recadoDoAluno('a'.repeat(400)).length, 300);
});

test('vencidos: treino vencido há 1 a 60 dias, sem o seguinte; o mais recente primeiro', () => {
  const agora = new Date('2026-12-03T15:00:00Z');
  const lido = { lido_em: '2026-12-03T09:00:00Z', erro: null };
  const carteira = [
    { id_member: 1, nome: 'A', ...lido, treinos: [treino(1, '2026-09-01', '2026-12-02')] },           // ontem
    { id_member: 2, nome: 'B', ...lido, treinos: [treino(2, '2026-08-01', '2026-10-10')] },           // há 54 dias
    { id_member: 3, nome: 'C', ...lido, treinos: [treino(3, '2026-06-01', '2026-09-01')] },           // há mais de 60
    { id_member: 4, nome: 'D', ...lido, treinos: [treino(4, '2026-09-01', '2026-12-03')] },           // vence hoje: é do convite
    { id_member: 5, nome: 'E', ...lido, treinos: [treino(5, '2026-09-01', '2026-11-20'), treino(6, '2026-12-10', '2027-02-01')] }, // já renovado
    { id_member: 6, nome: 'F', lido_em: '2026-11-20T09:00:00Z', erro: null, treinos: [treino(7, '2026-09-01', '2026-12-01')] },    // leitura velha
  ];
  assert.deepEqual(vencidosDaTroca(carteira, { agora, hoje: '2026-12-03' }).map(v => v.id_member), [1, 2]);
  assert.deepEqual(candidatosDaTroca(carteira, { agora, hoje: '2026-12-03' }).map(v => v.id_member), [4], 'convite e vencidos não se misturam');
});

test('o formulário conta desde o convite, ou desde o vencimento quando ele veio antes', () => {
  assert.equal(desdeQuandoConta({ convidado_em: '2026-12-03T17:00:00.000Z', validade: '2026-12-08' }), '2026-12-03T17:00:00.000Z');
  assert.equal(desdeQuandoConta({ convidado_em: '2026-12-03T17:00:00.000Z', validade: '2026-11-25' }), '2026-11-25T03:00:00.000Z');
  assert.equal(desdeQuandoConta({ convidado_em: '2026-12-03T17:00:00.000Z', validade: null }), '2026-12-03T17:00:00.000Z');
});
