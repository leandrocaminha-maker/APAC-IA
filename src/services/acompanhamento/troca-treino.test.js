/**
 * node --test src/services/acompanhamento/troca-treino.test.js
 * A resposta do aluno à oferta do encontro, com o Prescrev e o EVO trocados.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { tratarResposta } from './troca-treino.js';

const FRASES = {
  marcado: 'Combinado, {nome}! A conversa com {professor} ficou pra {dia} às {hora}, no início do seu treino. A sessão já está reservada.',
  passei: '{nome}, passei o seu recado pra {professor}, que te chama pra combinar o melhor dia.',
  passei_equipe: '{nome}, passei o seu recado pra equipe, que te chama pra combinar o melhor dia.',
};
const linha = (extra = {}) => ({
  id: 'l1', id_member: 4321, nome: 'MARIA souza', phone: '5511999990000', status: 'recebido', critico: false,
  cliente_id: 'c1', professor: { profile_id: 'p1', nome: 'Rogério Passanha' },
  oferta: { dia: '2026-12-10', hora: '07:15', modalidade: 'musculacao' }, atividades_evo: [9], frases: FRASES,
  encontro: null, recado: null, recado_entregue_em: null, ...extra,
});

function cenario(l, { sessao = 'reservada', marcarFalha = false } = {}) {
  const ditos = [], gravados = [], marcados = [], reservas = [];
  const deps = {
    ligado: () => true,
    linhaDoNumero: async () => l,
    marcar: async (a) => { if (marcarFalha) throw new Error('HTTP 409'); marcados.push(a); return { marcacao: { id: 'm1', dia: a.dia, hora: a.hora, modalidade: a.modalidade } }; },
    reservar: async (a) => { reservas.push(a); return sessao; },
    atualizar: async (id, campos) => { gravados.push(campos); },
  };
  const responder = async (t) => { ditos.push(t); };
  return { ditos, gravados, marcados, reservas, deps, responder };
}

test('desligado, não trata', async () => {
  const c = cenario(linha());
  assert.equal(await tratarResposta({ phone: 'x', texto: 'sim', responder: c.responder }, { ...c.deps, ligado: () => false }), false);
  assert.equal(c.ditos.length, 0);
});

test('quem não é da troca de treino segue o caminho de sempre', async () => {
  const c = cenario(null);
  assert.equal(await tratarResposta({ phone: 'x', texto: 'sim', responder: c.responder }, c.deps), false);
});

test('"sim" marca o horário oferecido, reserva a sessão e confirma', async () => {
  const c = cenario(linha());
  assert.equal(await tratarResposta({ phone: 'x', texto: 'Sim, pode ser', responder: c.responder }, c.deps), true);
  assert.deepEqual(c.marcados, [{ cliente: 'c1', dia: '2026-12-10', hora: '07:15', modalidade: 'musculacao' }]);
  assert.deepEqual(c.reservas[0].ficha, { aluno: { evo_id: 4321 }, modalidades: [{ slug: 'musculacao', atividades_evo: [9] }] });
  assert.equal(c.gravados[0].encontro.id, 'm1');
  assert.deepEqual(c.ditos, ['Combinado, Maria! A conversa com Rogério ficou pra quinta, 10/12 às 7h15, no início do seu treino. A sessão já está reservada.']);
});

test('sem a sessão reservada no EVO, a confirmação não promete a reserva', async () => {
  const c = cenario(linha(), { sessao: 'lotada' });
  await tratarResposta({ phone: 'x', texto: 'sim', responder: c.responder }, c.deps);
  assert.deepEqual(c.ditos, ['Combinado, Maria! A conversa com Rogério ficou pra quinta, 10/12 às 7h15, no início do seu treino.']);
});

test('outra resposta vira recado ao professor, e o aluno fica sabendo', async () => {
  const c = cenario(linha());
  assert.equal(await tratarResposta({ phone: 'x', texto: 'Prefiro sexta à tarde', responder: c.responder }, c.deps), true);
  assert.equal(c.marcados.length, 0);
  assert.equal(c.gravados[0].recado, 'Prefiro sexta à tarde');
  assert.equal(c.gravados[0].recado_entregue_em, null);
  assert.deepEqual(c.ditos, ['Maria, passei o seu recado pra Rogério, que te chama pra combinar o melhor dia.']);
});

test('com um recado ainda esperando, o seguinte se acrescenta sem responder de novo', async () => {
  const c = cenario(linha({ recado: 'Prefiro sexta', recado_entregue_em: null }));
  await tratarResposta({ phone: 'x', texto: 'ou sábado', responder: c.responder }, c.deps);
  assert.equal(c.gravados[0].recado, 'Prefiro sexta / ou sábado');
  assert.equal(c.ditos.length, 0);
});

test('o horário foi pego nesse meio-tempo: vira recado', async () => {
  const c = cenario(linha(), { marcarFalha: true });
  assert.equal(await tratarResposta({ phone: 'x', texto: 'sim', responder: c.responder }, c.deps), true);
  assert.equal(c.gravados[0].recado, 'sim');
  assert.deepEqual(c.ditos, ['Maria, passei o seu recado pra Rogério, que te chama pra combinar o melhor dia.']);
});

test('sem professor ligado, o recado vai à equipe', async () => {
  const c = cenario(linha({ professor: null, oferta: null }));
  await tratarResposta({ phone: 'x', texto: 'sim', responder: c.responder }, c.deps);
  assert.deepEqual(c.ditos, ['Maria, passei o seu recado pra equipe, que te chama pra combinar o melhor dia.']);
});

test('ao crítico, "sim" não marca nada', async () => {
  const c = cenario(linha({ critico: true, oferta: null }));
  await tratarResposta({ phone: 'x', texto: 'sim', responder: c.responder }, c.deps);
  assert.equal(c.marcados.length, 0);
  assert.equal(c.gravados[0].recado, 'sim');
});
