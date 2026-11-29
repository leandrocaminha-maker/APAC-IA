import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quemRecebeAgora } from './informativo-equipe.js';

const aline = { phone: '5511900000001', nome: 'Aline Souza' };
const marcos = { phone: '5511900000002', nome: 'MARCOS' };
const gerente = { phone: '5511900000003', nome: 'Lucas Subrim' };

test('recebe quem está no turno e ainda não recebeu, pelo primeiro nome', () => {
  const lista = quemRecebeAgora({ noTurno: [aline, marcos], enviados: { [aline.phone]: '2026-11-30T13:00:00Z' } });
  assert.deepEqual(lista, [{ phone: marcos.phone, nome: 'Marcos' }]);
});

test('gerente e coordenação só no horário dos avisos do painel', () => {
  assert.deepEqual(quemRecebeAgora({ gerencia: [gerente], gerenciaNoHorario: false }), []);
  assert.deepEqual(quemRecebeAgora({ gerencia: [gerente], gerenciaNoHorario: true }), [{ phone: gerente.phone, nome: 'Lucas' }]);
});

test('quem está nas duas listas recebe uma vez só', () => {
  const lista = quemRecebeAgora({ noTurno: [aline], gerencia: [{ ...aline, nome: '' }], gerenciaNoHorario: true });
  assert.equal(lista.length, 1);
  assert.equal(lista[0].nome, 'Aline');
});

test('sem nome no contato, o campo do modelo não fica vazio', () => {
  const [p] = quemRecebeAgora({ gerencia: [{ phone: '5511900000009', nome: '' }], gerenciaNoHorario: true });
  assert.equal(p.nome, 'equipe');
});
