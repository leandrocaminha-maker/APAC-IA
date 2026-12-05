import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BOTAO, MODELOS, ehToqueDeLiberar, ehToqueQueSoConfirma, formaDoEnvio, grafiasDoNumero, janelaAberta,
  problemasDoModelo, retidoVale, textoDoModelo,
} from './canal-regras.js';
import { ehPedidoDePausa } from './conversa.js';
import { textoDoAceite } from './comandos.js';
import { pedidoDaSituacao } from './envio.js';
import { corpoDoModelo } from '../whatsapp-oficial-regras.js';
import { aprovadosDaConta, camposDoConviteDaTroca, estadoDoGatilho, estadoSoUtilidade } from './canal-regras.js';
import { treinoNovo, treinoVencendoDoAluno, PRIORIDADE } from './regua.js';

test('o treino novo: do segundo treino do programa, até 3 dias depois de começar, uma vez', () => {
  const hoje = '2026-12-10';
  const ciclo = (inicio, numero = 2) => ({ treino: { id: 7, inicio, validade: '2027-01-20' }, numero });
  const e = treinoNovo({ ciclo: ciclo('2026-12-09'), anteriores: [], hoje });
  assert.equal(e.situacao, 'treino_novo');
  assert.deepEqual(e.valores, { validade_treino: '20/01' });
  assert.equal(treinoNovo({ ciclo: ciclo('2026-12-07'), anteriores: [], hoje }).situacao, 'treino_novo', 'no terceiro dia ainda');
  assert.equal(treinoNovo({ ciclo: ciclo('2026-12-06'), anteriores: [], hoje }), null, 'passou de 3 dias');
  assert.equal(treinoNovo({ ciclo: ciclo('2026-12-09', 1), anteriores: [], hoje }), null, 'o primeiro treino não se anuncia');
  assert.equal(treinoNovo({ ciclo: ciclo('2026-12-09'), anteriores: [{ situacao: 'treino_novo', dia: '2026-12-09' }], hoje }), null, 'já anunciado');
  // O anúncio do treino ANTERIOR não cala o deste.
  assert.ok(treinoNovo({ ciclo: ciclo('2026-12-09'), anteriores: [{ situacao: 'treino_novo', dia: '2026-10-20' }], hoje }));
  assert.equal(treinoNovo({ ciclo: { treino: { inicio: '2026-12-09', validade: null }, numero: 2 }, anteriores: [], hoje }), null, 'sem validade');
});

test('o treino perto de vencer: 3 dias antes, sem o seguinte no EVO, uma vez', () => {
  const treino = { id: 7, inicio: '2026-11-01', validade: '2026-12-12' };
  const ciclo = { treino, numero: 2 };
  const e = treinoVencendoDoAluno({ ciclo, treinos: [treino], anteriores: [], hoje: '2026-12-10' });
  assert.equal(e.situacao, 'treino_vencendo');
  assert.deepEqual(e.valores, { validade_treino: '12/12' });
  assert.ok(treinoVencendoDoAluno({ ciclo, treinos: [treino], anteriores: [], hoje: '2026-12-09' }), '3 dias antes');
  assert.ok(treinoVencendoDoAluno({ ciclo, treinos: [treino], anteriores: [], hoje: '2026-12-12' }), 'no dia');
  assert.equal(treinoVencendoDoAluno({ ciclo, treinos: [treino], anteriores: [], hoje: '2026-12-08' }), null, 'cedo demais');
  assert.equal(treinoVencendoDoAluno({ ciclo, treinos: [treino], anteriores: [], hoje: '2026-12-13' }), null, 'já venceu: é com o professor');
  const seguinte = { id: 8, inicio: '2026-12-13', validade: '2027-01-24' };
  assert.equal(treinoVencendoDoAluno({ ciclo, treinos: [treino, seguinte], anteriores: [], hoje: '2026-12-10' }), null, 'o seguinte já está lançado');
  assert.equal(treinoVencendoDoAluno({ ciclo, treinos: [treino], anteriores: [{ situacao: 'treino_vencendo', dia: '2026-12-09' }], hoje: '2026-12-10' }), null, 'já avisado');
});

test('o treino na régua: prioridade própria, e o modelo com a data', () => {
  assert.ok(PRIORIDADE.treino_novo < PRIORIDADE.rotina && PRIORIDADE.treino_vencendo < PRIORIDADE.rotina);
  assert.equal(new Set(Object.values(PRIORIDADE)).size, Object.keys(PRIORIDADE).length, 'sem prioridade repetida');
  const ficha = { aluno: { primeiro_nome: 'Ana' } };
  assert.deepEqual(pedidoDaSituacao('treino_novo', ficha, { validade_treino: '20/01' }), { modelo: MODELOS.treinoNovo, campos: ['Ana', '20/01'] });
  assert.equal(textoDoModelo(MODELOS.treinoVencendo, pedidoDaSituacao('treino_vencendo', ficha, { validade_treino: '12/12' }).campos),
    'Oi, Ana! O seu treino de musculação atual vale até 12/12. Depois dessa data, a equipe da AP Academia te apresenta o treino novo.');
  // Sem a data nos valores do disparo, abre pela agenda, e o texto segue no toque.
  assert.equal(pedidoDaSituacao('treino_novo', ficha, {}).modelo.nome, 'relat_agenda_atividades');
});

test('o gatilho: espera o modelo aprovado, dispara uma vez e não volta atrás', () => {
  const modelo = 'relat_agenda_atividades';
  assert.equal(estadoDoGatilho({ modelo: '', marca: null, aprovados: new Set() }), 'sem_gatilho');
  assert.equal(estadoDoGatilho({ modelo, marca: null, aprovados: new Set() }), 'esperando');
  assert.equal(estadoDoGatilho({ modelo, marca: null, aprovados: null }), 'esperando');
  assert.equal(estadoDoGatilho({ modelo, marca: null, aprovados: new Set([modelo]) }), 'dispara');
  // Disparado, fica: mesmo que a Meta tire a aprovação depois.
  assert.equal(estadoDoGatilho({ modelo, marca: { modelo, em: '2026-12-02T15:00:00Z' }, aprovados: new Set() }), 'disparado');
  // A marca de outro modelo não vale para este.
  assert.equal(estadoDoGatilho({ modelo, marca: { modelo: 'outro', em: '2026-12-02T15:00:00Z' }, aprovados: new Set() }), 'esperando');
});
import { pedidoDoConvite } from './encontros.js';
import { assuntoDoAviso, avaliacaoVaiAConsultora, destinoDoPrazo, ehSaudacao, camposDaEquipe, horaDaUltimaEntrada, MODELOS_DA_REGUA } from './canal-regras.js';

test('os modelos da régua em ensaio passam nas regras da Meta, sem repetir nome', () => {
  const nomes = new Set(Object.values(MODELOS).map(m => m.nome));
  for (const m of Object.values(MODELOS_DA_REGUA)) {
    assert.deepEqual(problemasDoModelo(m), [], m.nome);
    assert.ok(!nomes.has(m.nome), m.nome);
    nomes.add(m.nome);
  }
});
import { quemRecebe, reguaEsperaOInformativo } from './informativo-alunos.js';

test('a régua espera o informativo da mudança: até o dia seguinte ao dele, e só de quem é de antes', () => {
  const agora = new Date('2026-12-03T15:00:00Z'); // 12h em São Paulo
  const base = { ligado: true, deAntes: true, temNome: true, agora };
  assert.equal(reguaEsperaOInformativo({ ...base, enviadoEm: undefined }), true, 'ainda não saiu');
  assert.equal(reguaEsperaOInformativo({ ...base, enviadoEm: '2026-12-03T13:00:00Z' }), true, 'saiu hoje');
  assert.equal(reguaEsperaOInformativo({ ...base, enviadoEm: '2026-12-02T20:00:00Z' }), false, 'saiu ontem');
  // 1h UTC de 03/12 ainda é 02/12 à noite em São Paulo: já é "ontem".
  assert.equal(reguaEsperaOInformativo({ ...base, enviadoEm: '2026-12-03T01:00:00Z' }), false);
  assert.equal(reguaEsperaOInformativo({ ...base, enviadoEm: 'suprimido' }), false);
  assert.equal(reguaEsperaOInformativo({ ...base, ligado: false }), false, 'informativo desligado');
  assert.equal(reguaEsperaOInformativo({ ...base, deAntes: false }), false, 'ativou pelo número novo');
  assert.equal(reguaEsperaOInformativo({ ...base, temNome: false }), false, 'sem nome o informativo não sai');
});

test('o informativo só vai a quem ativou antes da mudança de número', () => {
  const ativas = [
    { cliente_id: 'a', phone: '1', ativado_em: '2026-11-10T12:00:00Z' },
    { cliente_id: 'b', phone: '2', ativado_em: '2026-12-05T12:00:00Z' },
    { cliente_id: 'c', phone: '3' },
  ];
  const nomes = new Map([['a', 'Ana'], ['b', 'Bia'], ['c', 'Caio']]);
  assert.deepEqual(quemRecebe(ativas, {}, nomes, 40, '2026-12-02T18:00:00Z').map(p => p.cliente_id), ['a', 'c']);
  assert.deepEqual(quemRecebe(ativas, {}, nomes, 40, null).map(p => p.cliente_id), ['a', 'b', 'c']);
});

test('o assunto do aviso à equipe: a primeira linha, limpa e curta', () => {
  assert.equal(assuntoDoAviso('*Agenda de testes de hoje* 📋\n• 9h · Ana'), 'Agenda de testes de hoje');
  assert.equal(assuntoDoAviso('\n\n⚠️ Dor ou lesão: Fernanda\nresumo'), 'Dor ou lesão: Fernanda');
  assert.equal(assuntoDoAviso(''), 'mensagem da equipe');
  const longo = assuntoDoAviso('x'.repeat(200));
  assert.ok(longo.length <= 60 && !/\n|\t/.test(longo));
});

test('o aviso à equipe: saudação do turno e dia em São Paulo, com o assunto', () => {
  // 30/11/2026 é segunda. 12h UTC = 9h em São Paulo.
  assert.deepEqual(camposDaEquipe({ nome: 'Rafael', texto: '*Agenda de testes de hoje*\n• 9h', agora: new Date('2026-11-30T12:00:00Z') }),
    ['Rafael', 'um ótimo dia de trabalho', 'segunda, 30/11', 'Agenda de testes de hoje']);
  assert.equal(camposDaEquipe({ nome: 'Ana', texto: 'x y z', agora: new Date('2026-11-30T18:30:00Z') })[1], 'uma ótima tarde de trabalho');
  // 1h UTC de terça ainda é segunda à noite em São Paulo.
  const noite = camposDaEquipe({ nome: '', texto: '', agora: new Date('2026-12-01T01:00:00Z') });
  assert.deepEqual(noite, ['equipe', 'uma ótima noite de trabalho', 'segunda, 30/11', 'mensagem da equipe']);
  assert.equal(textoDoModelo(MODELOS.agendaEquipe, MODELOS.agendaEquipe.exemplos),
    'Olá, Rafael! Tenha um ótimo dia de trabalho. Chegou para você na AP Academia, em segunda, 30/11: Agenda de testes de hoje. Deseja ver sua agenda e solicitações?');
});

test('o informativo da mudança: uma vez por inscrição, só com nome, em lotes', () => {
  const ativas = [{ cliente_id: 'a', phone: '1' }, { cliente_id: 'b', phone: '2' }, { cliente_id: 'c', phone: '3' }, { cliente_id: 'd', phone: '4' }];
  const nomes = new Map([['a', 'Ana'], ['b', 'Bia'], ['c', null], ['d', 'Dani']]);
  assert.deepEqual(quemRecebe(ativas, { a: '2026-11-30' }, nomes).map(p => p.cliente_id), ['b', 'd']);
  assert.deepEqual(quemRecebe(ativas, {}, nomes, 1).map(p => p.nome), ['Ana']);
});


const agora = new Date('2026-11-30T15:00:00Z');
const haHoras = (h) => new Date(agora.getTime() - h * 3_600_000).toISOString();

test('todo modelo do catálogo passa nas regras da Meta, com nome único', () => {
  const nomes = new Set();
  for (const m of Object.values(MODELOS)) {
    assert.deepEqual(problemasDoModelo(m), [], m.nome);
    assert.ok(!nomes.has(m.nome), `nome repetido: ${m.nome}`);
    nomes.add(m.nome);
    // Com os exemplos, nenhum campo sobra cru.
    assert.ok(!/\{\{/.test(textoDoModelo(m, m.exemplos)), m.nome);
  }
});

test('as regras acusam o que a Meta recusa', () => {
  const base = { nome: 'x_1', corpo: 'Oi, {{1}}! Tudo certo por aqui com você.', campos: ['nome'], exemplos: ['Ana'], botoes: [] };
  assert.deepEqual(problemasDoModelo(base), []);
  assert.ok(problemasDoModelo({ ...base, corpo: '{{1}}, oi! Tudo certo por aqui.' }).length, 'começa com campo');
  assert.ok(problemasDoModelo({ ...base, corpo: 'Tudo certo por aqui, viu {{1}}' }).length, 'termina com campo');
  assert.ok(problemasDoModelo({ ...base, exemplos: [] }).length, 'sem exemplo');
  assert.ok(problemasDoModelo({ ...base, botoes: ['Um botão com texto comprido demais'] }).length, 'botão longo');
  assert.ok(problemasDoModelo({ ...base, nome: 'Com Maiúscula' }).length, 'nome');
});

test('o botão de pausar é lido como o pedido de pausa', () => {
  assert.equal(ehPedidoDePausa(BOTAO.pausar), true);
});

test('a janela de 24 h fecha com folga', () => {
  assert.equal(janelaAberta(null, agora), false);
  assert.equal(janelaAberta(haHoras(1), agora), true);
  assert.equal(janelaAberta(haHoras(23), agora), true);
  assert.equal(janelaAberta(haHoras(23.9), agora), false, 'a 6 min do fim já não arrisca');
  assert.equal(janelaAberta(haHoras(30), agora), false);
});

test('a forma do envio: livre na janela; modelo completo; aviso; espera', () => {
  const todos = new Set(Object.values(MODELOS).map(m => m.nome));
  const lembrete = { modelo: MODELOS.lembreteTestes, campos: ['Ana', '18h30', 'Rafael'] };

  assert.equal(formaDoEnvio({ aberta: true, pedido: lembrete, aprovados: todos, nome: 'Ana' }).forma, 'livre');

  const m = formaDoEnvio({ aberta: false, pedido: lembrete, aprovados: todos, nome: 'Ana' });
  assert.equal(m.forma, 'modelo');
  assert.equal(m.modelo.nome, MODELOS.lembreteTestes.nome);

  // Sem pedido: o aviso da régua, com o nome, a equipe e "o seu programa".
  const a = formaDoEnvio({ aberta: false, pedido: null, aprovados: todos, nome: 'Ana' });
  assert.equal(a.forma, 'aviso');
  assert.deepEqual(a.campos, ['Ana', 'a equipe da AP', 'o seu programa']);

  // O modelo pedido ainda não foi aprovado: cai no aviso da régua.
  const soAviso = new Set([MODELOS.atualizacao.nome]);
  assert.equal(formaDoEnvio({ aberta: false, pedido: lembrete, aprovados: soAviso, nome: 'Ana' }).modelo.nome, MODELOS.atualizacao.nome);

  // Campo vazio (professor sem nome): não sai modelo com buraco.
  const furado = { modelo: MODELOS.lembreteTestes, campos: ['Ana', '18h30', ''] };
  assert.equal(formaDoEnvio({ aberta: false, pedido: furado, aprovados: todos, nome: 'Ana' }).modelo.nome, MODELOS.atualizacao.nome);

  // O aviso antigo (só o nome, marketing na Meta) não é usado nem aprovado.
  assert.equal(formaDoEnvio({ aberta: false, pedido: null, aprovados: new Set([MODELOS.aviso.nome]), nome: 'Ana' }).forma, null);
  // Sem nome não há aviso.
  assert.equal(formaDoEnvio({ aberta: false, pedido: null, aprovados: todos, nome: null }).forma, null);

  // O relatório é aviso próprio: o PDF fica retido.
  const rel = formaDoEnvio({ aberta: false, pedido: { modelo: MODELOS.relatorio, campos: ['Ana', 'relatório inicial'] }, aprovados: todos, nome: 'Ana' });
  assert.equal(rel.forma, 'aviso');
  assert.equal(rel.modelo.nome, MODELOS.relatorio.nome);

  // Nada aprovado: o envio espera.
  assert.equal(formaDoEnvio({ aberta: false, pedido: lembrete, aprovados: new Set(), nome: 'Ana' }).forma, null);
});

test('o retido vence em 72 h', () => {
  assert.equal(retidoVale({ em: haHoras(10) }, agora), true);
  assert.equal(retidoVale({ em: haHoras(80) }, agora), false);
  assert.equal(retidoVale(null, agora), false);
});

test('os toques: liberar e só confirmar não chamam a Leia; os que pedem conversa, sim', () => {
  assert.equal(ehToqueDeLiberar('Ver mensagem'), true);
  assert.equal(ehToqueDeLiberar('receber relatório'), true);
  assert.equal(ehToqueQueSoConfirma('Confirmado'), true);
  assert.equal(ehToqueDeLiberar('Ver avisos'), true);
  assert.equal(ehToqueDeLiberar('Receber'), true);
  for (const t of [BOTAO.mudar, BOTAO.outroHorario, BOTAO.marcar, BOTAO.reservar, 'oi, tudo bem?']) {
    assert.equal(ehToqueDeLiberar(t) || ehToqueQueSoConfirma(t), false, t);
  }
});

test('as duas grafias de um celular do Brasil', () => {
  assert.deepEqual(grafiasDoNumero('5511982592538'), ['5511982592538', '551182592538']);
  assert.deepEqual(grafiasDoNumero('553188887777'), ['5531988887777', '553188887777']);
  assert.deepEqual(grafiasDoNumero('14155550100'), ['14155550100']);
});

test('a régua: só a reavaliação e o resultado têm modelo que é a mensagem', () => {
  const ficha = { aluno: { primeiro_nome: 'Ana' }, proxima_avaliacao: '2026-12-15' };
  assert.deepEqual(pedidoDaSituacao('reavaliacao', ficha), { modelo: MODELOS.reavaliacao, campos: ['Ana', '15/12'] });
  assert.equal(pedidoDaSituacao('resultado_reavaliacao', ficha).modelo.nome, MODELOS.resultado.nome);
  // As demais saem pela abertura do relatório da agenda de atividades (02/12/2026).
  const comProf = { ...ficha, marcadores: { professor: 'rafael lima' } };
  assert.deepEqual(pedidoDaSituacao('rotina', comProf), { modelo: MODELOS.agendaDeAtividades, campos: ['Ana'] });
  for (const s of ['ausencia', 'retorno', 'porta_aberta', 'sem_agendamento', 'ciclo_em_risco', 'minimo_cumprido', 'nao_marca_app']) {
    assert.equal(pedidoDaSituacao(s, ficha).modelo.nome, 'relat_agenda_atividades', s);
  }
  assert.equal(textoDoModelo(MODELOS.agendaDeAtividades, ['Ana']).split('\n')[0], 'Olá, Ana');
  // O campo do modelo é nomeado: o envio leva o nome dele; nos numerados, não.
  assert.deepEqual(corpoDoModelo('5511999990000', 'relat_agenda_atividades', 'pt_BR', ['Ana'], MODELOS.agendaDeAtividades.nomeados)
    .template.components[0].parameters, [{ type: 'text', parameter_name: 'nome', text: 'Ana' }]);
  assert.deepEqual(corpoDoModelo('5511999990000', 'x', 'pt_BR', ['Ana']).template.components[0].parameters, [{ type: 'text', text: 'Ana' }]);
  // O toque em "Ver" só pede o que estava retido: não chama a Leia.
  assert.equal(ehToqueDeLiberar('Ver'), true);
  // Sem o modelo aprovado, cai no aviso geral da régua.
  assert.equal(formaDoEnvio({ aberta: false, pedido: pedidoDaSituacao('ausencia', ficha), aprovados: new Set([MODELOS.atualizacao.nome]), nome: 'Ana' })
    .modelo.nome, MODELOS.atualizacao.nome);
  // O lembrete de agendar é do início desde 30/11/2026: tem aviso próprio.
  assert.equal(textoDoModelo(MODELOS.orientacoesInicio, pedidoDaSituacao('lembrete_agendamento', comProf).campos),
    'Oi, Ana! Separei as orientações da semana do seu programa com Rafael na AP Academia. Toque em *Receber* ou responda por aqui que eu te mando.');
  assert.equal(pedidoDaSituacao('reavaliacao', { aluno: {} }), null);
});

test('o convite do encontro vira modelo com a primeira sugestão', () => {
  const convite = { professor_nome: 'rafael lima', sugestoes: [{ dia: '2026-12-03', hora: '18:30', modalidade: 'musculacao' }] };
  const p = pedidoDoConvite(convite, 'Ana');
  assert.equal(p.modelo.nome, MODELOS.conviteEncontro.nome);
  assert.deepEqual(p.campos, ['Ana', 'Rafael', 'quinta, 03/12', '18h30', 'musculação']);
  assert.equal(pedidoDoConvite({ sugestoes: [] }, 'Ana'), null);
  assert.equal(pedidoDoConvite(convite, null), null);
});

test('o aceite pelo número novo pede para salvar o número e diz onde é o atendimento', () => {
  const antigo = textoDoAceite({ nome: 'Ana', professor: 'Rafael', cadenciaDias: 7 });
  const novo = textoDoAceite({ nome: 'Ana', professor: 'Rafael', cadenciaDias: 7, numeroNovo: { atendimento: '11 94071-5006' } });
  assert.ok(!/Salva este número/.test(antigo));
  assert.ok(novo.startsWith(antigo));
  assert.match(novo, /Salva este número nos seus contatos/);
  assert.match(novo, /11 94071-5006/);
});

// O início do acompanhamento (30/11/2026): modelos próprios, no padrão que a Meta mantém utility.
test("início: primeira ida vira o modelo completo do programa pronto", () => {
  const ficha = { aluno: { primeiro_nome: "Ana" }, marcadores: { professor: "Rafael Souza" } };
  const p = pedidoDaSituacao("primeira_ida", ficha);
  assert.equal(p.modelo.nome, "acomp_programa_pronto");
  assert.deepEqual(p.campos, ["Ana", "Rafael"]);
  assert.equal(p.modelo.completo, true);
});

test("início: boas-vindas e lembrete de agendar vão no aviso das orientações", () => {
  const ficha = { aluno: { primeiro_nome: "Ana" } };
  assert.deepEqual(pedidoDaSituacao("boas_vindas", ficha).campos, ["Ana", "do começo", "a equipe da AP"]);
  assert.equal(pedidoDaSituacao("lembrete_agendamento", ficha).modelo.nome, "acomp_orientacoes_inicio");
});

test("início: a rotina só é do início nas primeiras semanas", () => {
  const nova = { aluno: { primeiro_nome: "Ana" }, fase: { lembrete_agendamento: true } };
  const antiga = { aluno: { primeiro_nome: "Ana" }, fase: {} };
  assert.equal(pedidoDaSituacao("rotina", nova).modelo.nome, "acomp_orientacoes_inicio");
  assert.equal(pedidoDaSituacao("rotina", antiga).modelo.nome, "relat_agenda_atividades");
  assert.equal(pedidoDaSituacao("ausencia", nova).modelo.nome, "relat_agenda_atividades");
});

test("início: sem aprovação na Meta, cai no aviso geral", () => {
  const pedido = pedidoDaSituacao("primeira_ida", { aluno: { primeiro_nome: "Ana" } });
  const f = formaDoEnvio({ aberta: false, pedido, aprovados: new Set(["acomp_atualizacao_do_programa"]), nome: "Ana" });
  assert.equal(f.forma, "aviso");
  assert.equal(f.modelo.nome, "acomp_atualizacao_do_programa");
});

test("início: os dois modelos passam nas regras da Meta e os botões são lidos", () => {
  for (const m of [MODELOS.programaPronto, MODELOS.orientacoesInicio]) assert.deepEqual(problemasDoModelo(m), []);
  assert.equal(ehToqueQueSoConfirma(MODELOS.programaPronto.botoes[0]), true);
  assert.equal(ehToqueDeLiberar(MODELOS.orientacoesInicio.botoes[0]), true);
});

test("avaliação: pergunta depois do aviso vai à consultora", () => {
  assert.equal(avaliacaoVaiAConsultora({ texto: "Precisa responder hj ?", avisoRecente: true }), true);
  assert.equal(avaliacaoVaiAConsultora({ texto: "Já respondi a avaliação e mandei", avisoRecente: true }), true);
});

test("avaliação: toque, recebi e o pedido do retido não vão à consultora", () => {
  assert.equal(avaliacaoVaiAConsultora({ texto: BOTAO.receberAvaliacao, avisoRecente: true }), false);
  assert.equal(avaliacaoVaiAConsultora({ texto: "Recebi, obrigada", avisoRecente: true }), false);
  assert.equal(avaliacaoVaiAConsultora({ texto: "Oi ! Pode mandar", avisoRecente: true, liberouAgora: true }), false);
  assert.equal(avaliacaoVaiAConsultora({ texto: "Oi, pode mandar? É pra hoje?", avisoRecente: true, liberouAgora: true }), true);
});

test("avaliação: sem aviso recente ou já com a consultora, segue o caminho de antes", () => {
  assert.equal(avaliacaoVaiAConsultora({ texto: "Precisa responder hj ?", avisoRecente: false }), false);
  assert.equal(avaliacaoVaiAConsultora({ texto: "Precisa responder hj ?", avisoRecente: true, conversaHumana: true }), false);
});

test("cartão do balcão: o Oi é cumprimento e não vai à consultora", () => {
  for (const t of ["Oi", "oi!", "Oii", "Olá", "Bom dia 😊", "Oi, boa tarde", "Oi tudo bem", "Boa noite!"]) assert.equal(ehSaudacao(t), true, t);
  for (const t of ["Oi ! Pode mandar", "Precisa responder hj ?", "Oi, que horas é a avaliação?", "Receber"]) assert.equal(ehSaudacao(t), false, t);
  assert.equal(avaliacaoVaiAConsultora({ texto: "Oi", avisoRecente: true }), false);
});

test('a janela conta da hora em que a pessoa escreveu, e reação não abre', () => {
  // O caso de 01/12/2026: toque de 30/11 6h19 que chegou em 01/12 15h26.
  const atrasado = { created_at: '2026-12-01T18:26:00Z', content_type: 'text', metadata: { enviada_em: '2026-11-30T09:19:00Z' } };
  assert.equal(janelaAberta(horaDaUltimaEntrada([atrasado]), new Date('2026-12-02T09:01:00Z')), false);
  const reacao = { created_at: '2026-12-02T08:00:00Z', content_type: 'reaction', metadata: {} };
  assert.equal(horaDaUltimaEntrada([reacao]), null);
  const nova = { created_at: '2026-12-02T08:00:00Z', content_type: 'text', metadata: {} };
  assert.equal(janelaAberta(horaDaUltimaEntrada([atrasado, nova, reacao]), new Date('2026-12-02T09:01:00Z')), true);
});

test('prazo vencido: o que não chegou suspende uma vez, e depois anda dizendo a verdade', () => {
  const agora = new Date('2026-12-02T12:06:00Z');
  const p = (msg, extra = {}) => destinoDoPrazo({ msg, prazoDaEntrega: null, jaSuspenso: false, agora, ...extra });
  const retida = { evolution_msg_id: 'retido:x', status: 'sent' };
  assert.equal(p(retida).acao, 'suspender');
  assert.equal(p({ evolution_msg_id: 'wamid.x', status: 'failed' }).acao, 'suspender');
  assert.deepEqual(p(retida, { jaSuspenso: true }), { acao: 'andar', porque: 'nao_entregue' });
  const entregue = { evolution_msg_id: 'wamid.x', status: 'sent' };
  assert.equal(p(entregue, { prazoDaEntrega: new Date('2026-12-02T13:00:00Z') }).acao, 'recontar');
  assert.deepEqual(p(entregue), { acao: 'andar', porque: 'sem_resposta' });
  assert.deepEqual(p(null), { acao: 'andar', porque: 'sem_resposta' });
});

test('o envio que só sai como utilidade: aprovado como marketing, espera', () => {
  const conta = (status, category, language = 'pt_BR') => aprovadosDaConta([
    { name: 'aviso_venc_treino', status, category, language },
    { name: 'relat_agenda_atividades', status: 'APPROVED', category: 'UTILITY', language: 'pt_BR' },
  ]);
  const estado = (...a) => estadoSoUtilidade({ nome: 'aviso_venc_treino', ...conta(...a) });
  assert.equal(estado('PENDING', 'MARKETING'), 'esperando', 'em análise não sai, seja qual for a categoria mostrada');
  assert.equal(estado('PENDING', 'UTILITY'), 'esperando');
  assert.equal(estado('APPROVED', 'UTILITY'), 'sai');
  assert.equal(estado('APPROVED', 'MARKETING'), 'outra_categoria', 'aprovado como marketing não sai');
  assert.equal(estado('APPROVED', 'UTILITY', 'en_US'), 'esperando', 'o de outro idioma não conta');
  assert.equal(estado('REJECTED', 'UTILITY'), 'esperando');
  // Os aprovados de sempre não mudam: marketing aprovado continua na lista de nomes.
  assert.ok(conta('APPROVED', 'MARKETING').nomes.has('aviso_venc_treino'));
  assert.ok(!conta('APPROVED', 'MARKETING').utilidade.has('aviso_venc_treino'));
  assert.equal(estadoSoUtilidade({ nome: 'x', ...aprovadosDaConta(null) }), 'esperando', 'sem leitura da conta, espera');
});

test('a abertura do convite da troca de treino: o modelo aviso_venc_treino, com nome, data e professor', () => {
  const m = MODELOS.trocaTreino;
  assert.equal(m.nome, 'aviso_venc_treino');
  assert.deepEqual(problemasDoModelo(m), []);
  assert.ok(ehToqueDeLiberar('quero treino novo'), 'o botão do modelo libera o questionário retido');
  const campos = camposDoConviteDaTroca({ nome: 'Julia', validade: '2026-12-10', professorDoPrescrev: 'Vanessa', professorDoEvo: 'Rogerio' });
  assert.deepEqual(campos, ['Julia', '10/12/2026', 'Vanessa'], 'vale o professor ligado no Prescrev');
  assert.equal(camposDoConviteDaTroca({ nome: 'Julia', validade: '2026-12-10', professorDoEvo: 'João' })[2], 'João');
  assert.equal(camposDoConviteDaTroca({ nome: 'Julia', validade: '2026-12-10' })[2], 'da musculação', 'campo vazio a Meta recusa');
  assert.equal(textoDoModelo(m, campos), 'Olá, Julia\n\nSeu treino aqui na AP Academia vence em 10/12/2026.\n Para avisar prof. Vanessa, basta clicar no botão.');
});
