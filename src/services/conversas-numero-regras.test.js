import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PERMISSAO_OFICIAL, comMensagemDoPrincipal, ehDoOficial, numeroPedido, permissoesDoUsuario, permissoesValidas, podeVer,
} from './conversas-numero-regras.js';

test('mensagem do oficial: pela marca do canal ou pelo id', () => {
  assert.equal(ehDoOficial({ metadata: { canal: 'oficial' }, evolution_msg_id: null }), true);
  assert.equal(ehDoOficial({ metadata: {}, evolution_msg_id: 'wamid.HBgM' }), true);
  assert.equal(ehDoOficial({ metadata: null, evolution_msg_id: 'retido:1f0c' }), true);
  assert.equal(ehDoOficial({ canal: 'oficial' }), true);
});

test('mensagem do principal: id da Evolution, sem id, ou outro canal', () => {
  assert.equal(ehDoOficial({ metadata: {}, evolution_msg_id: '3EB0A1B2C3' }), false);
  assert.equal(ehDoOficial({ metadata: null, evolution_msg_id: null }), false);
  assert.equal(ehDoOficial({ metadata: { canal: 'web-test' } }), false);
  assert.equal(ehDoOficial(null), false);
});

test('o número pedido: só "oficial" sai do principal', () => {
  assert.equal(numeroPedido('oficial'), 'oficial');
  assert.equal(numeroPedido(undefined), 'principal');
  assert.equal(numeroPedido('qualquer'), 'principal');
});

test('permissões: só as conhecidas, e o administrador tem todas', () => {
  assert.deepEqual(permissoesValidas([PERMISSAO_OFICIAL, 'inventada', PERMISSAO_OFICIAL]), [PERMISSAO_OFICIAL]);
  assert.deepEqual(permissoesValidas(null), []);
  assert.deepEqual(permissoesDoUsuario('admin', []), [PERMISSAO_OFICIAL]);
  assert.deepEqual(permissoesDoUsuario('consultor', undefined), []);
  assert.deepEqual(permissoesDoUsuario('consultor', [PERMISSAO_OFICIAL]), [PERMISSAO_OFICIAL]);
});

test('podeVer: consultor sem a chave não vê; sem usuário, ninguém vê', () => {
  assert.equal(podeVer({ papel: 'consultor', permissoes: [] }, PERMISSAO_OFICIAL), false);
  assert.equal(podeVer({ papel: 'consultor', permissoes: [PERMISSAO_OFICIAL] }, PERMISSAO_OFICIAL), true);
  assert.equal(podeVer({ papel: 'admin' }, PERMISSAO_OFICIAL), true);
  assert.equal(podeVer(null, PERMISSAO_OFICIAL), false);
});

test('conversa só do oficial fica fora das que têm mensagem do principal', () => {
  const mensagens = [
    { conversation_id: 1, evolution_msg_id: 'wamid.a', canal: null },
    { conversation_id: 1, evolution_msg_id: '3EB0', canal: null },
    { conversation_id: 2, evolution_msg_id: 'wamid.b', canal: 'oficial' },
    { conversation_id: 2, evolution_msg_id: null, canal: 'oficial' },
    { conversation_id: 9, evolution_msg_id: '3EB1', canal: null },
  ];
  assert.deepEqual([...comMensagemDoPrincipal([1, 2], mensagens)], [1]);
});
