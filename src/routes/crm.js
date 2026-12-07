/**
 * src/routes/crm.js
 * O painel do consultor — crm.apacademia.com.br
 *
 * Quatro superfícies, uma autenticação:
 *   funil       → a tabela de gestão de leads (tela principal)
 *   conversas   → histórico de TODAS as conversas, por id, e resposta pelo painel
 *   simulador   → conversar com a Leia sem WhatsApp (herdeiro da /teste)
 *   ajustes     → conexão do WhatsApp, webhooks do EVO, consultores
 *
 * Tudo abaixo de /crm/api exige login de consultor; /crm serve a página.
 * A página é um HTML só, servido estático — o painel é uma ferramenta de
 * time pequeno, e um build de front-end aqui seria peso sem retorno.
 */
import { Router } from 'express';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../config.js';
import { logger } from '../lib/logger.js';
import { supabase } from '../lib/supabase.js';
import {
  login, gravarCookie, limparCookie, exigirLogin, exigirAdmin, hashSenha, conferirSenha,
} from '../services/crm-auth.js';
import { funil } from '../services/funil.js';
import { vendas } from '../services/vendas.js';
import { followup } from '../services/followup.js';
import { atendimento } from '../services/atendimento.js';
import { gerencia } from '../services/gerencia.js';
import { conexaoWhatsapp } from '../services/whatsapp-monitor.js';
import { evoSync } from '../services/evo-sync.js';
import { evoClient } from '../services/evo-client.js';
import { aiAgent } from '../services/ai-agent.js';
import { saveMessage, reactivateBot } from '../services/contacts.js';
import { conversasNumero } from '../services/conversas-numero.js';
import {
  FILTRO_OFICIAL, NUMERO_OFICIAL, PERMISSAO_OFICIAL, ehDoOficial, numeroPedido, permissoesDoUsuario, podeVer,
} from '../services/conversas-numero-regras.js';
import { rodarEnsaio, ultimaRodada } from '../services/acompanhamento/ensaio.js';
import { ativadosComHorario, criarTeste, listarEncaminhamentos } from '../services/acompanhamento/encaminhamentos.js';
import * as simuladorAcomp from '../services/acompanhamento/simulador.js';
import {
  sendText, getConnectionStatus, getQrCode, criarInstancia, normalizePhone,
} from '../services/evolution.js';

const router = Router();

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const PAGINA = join(__dirname, '..', 'public', 'crm.html');

const CANAL_SIMULADOR = 'web-test';

/** Empacota handler async para o erro virar 500 em vez de promise solta. */
function rota(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

// ──────────────────────────────────────────────
// Página
// ──────────────────────────────────────────────

router.get('/', rota(async (req, res) => {
  if (!config.crm.habilitado) return res.status(404).send('Painel desabilitado.');
  try {
    res.type('html').send(await readFile(PAGINA, 'utf-8'));
  } catch (err) {
    logger.error('[crm] Falha ao ler crm.html:', err.message);
    res.status(500).send('Painel indisponível.');
  }
}));

// ──────────────────────────────────────────────
// Sessão
// ──────────────────────────────────────────────

router.post('/api/entrar', rota(async (req, res) => {
  if (!config.crm.habilitado) return res.status(404).json({ erro: 'Painel desabilitado' });

  const ip = req.ip || req.socket.remoteAddress || 'desconhecido';
  const r = await login(req.body?.email, req.body?.senha, ip);

  if (!r.ok) return res.status(r.status).json({ erro: r.erro });

  gravarCookie(res, r.token);
  res.json({ ok: true, usuario: r.usuario });
}));

router.post('/api/sair', (req, res) => {
  limparCookie(res);
  res.json({ ok: true });
});

// Daqui para baixo, tudo exige login.
router.use('/api', exigirLogin);

router.get('/api/eu', (req, res) => {
  res.json({
    usuario: req.usuario,
    // O painel muda de aparência em dry-run: sem esse aviso, o consultor
    // acha que vendeu e a venda não existe no EVO.
    dryRun: config.evo.dryRun,
    // Os rótulos das abas de Conversas (o número de cada uma).
    numeros: { principal: config.whatsapp.numeroPrincipal, oficial: config.whatsapp.numeroAcompanhamento },
  });
});

/**
 * Trocar a própria senha.
 *
 * Pede a senha atual mesmo já havendo sessão válida: o cookie prova que
 * alguém entrou naquele navegador, não que é a pessoa — sem isso, uma
 * máquina destravada vira troca de senha e conta perdida.
 *
 * ⚠️ Trocar a senha **não derruba sessões já abertas**. A sessão é cookie
 * assinado sem store (ver crm-auth.js): não há o que invalidar do lado do
 * servidor sem trocar o segredo, o que derrubaria todo mundo. Para uma
 * senha realmente vazada, o caminho é desativar a conta.
 */
router.post('/api/senha', rota(async (req, res) => {
  const atual = String(req.body?.atual || '');
  const nova = String(req.body?.nova || '');

  if (nova.length < 8) {
    return res.status(400).json({ erro: 'A nova senha precisa de pelo menos 8 caracteres.' });
  }
  if (nova === atual) {
    return res.status(400).json({ erro: 'A nova senha é igual à atual.' });
  }

  const { data: usuario } = await supabase
    .from('crm_users')
    .select('password_hash')
    .eq('id', req.usuario.id)
    .maybeSingle();

  // 403 e não 401: o painel trata 401 como "a sessão morreu" e joga para
  // a tela de login. Errar a senha atual não é sessão inválida — seria
  // deslogar quem só digitou errado.
  if (!usuario || !(await conferirSenha(atual, usuario.password_hash))) {
    logger.warn(`[crm] Senha atual incorreta na troca de ${req.usuario.email}`);
    return res.status(403).json({ erro: 'Senha atual incorreta.' });
  }

  const { error } = await supabase
    .from('crm_users')
    .update({ password_hash: await hashSenha(nova) })
    .eq('id', req.usuario.id);

  if (error) return res.status(500).json({ erro: error.message });

  logger.info(`[crm] ${req.usuario.nome} trocou a própria senha`);
  res.json({ ok: true });
}));

// ──────────────────────────────────────────────
// Funil
// ──────────────────────────────────────────────

/**
 * Quem está na régua da Leia agora.
 *
 * Duas situações, que é o que o filtro do painel quer dizer:
 *
 *  - **a primeira mensagem depois da aula experimental** (`ae_pos_aula`) —
 *    ela pergunta como foi e puxa o fechamento;
 *  - **o cliente parou de responder** (`sondagem_*`, `silencio_*`).
 *
 * `pendente` é o que ainda vai sair; `enviado` é o que já saiu e ainda
 * pode ser respondido. O corte de 7 dias no enviado é o que faz a lista
 * DRENAR: passada a régua inteira (2 dias, mais 2, mais a espera da
 * última), quem não respondeu vira `perdido` e quem respondeu já teve as
 * rodadas pendentes canceladas na chegada da mensagem. Sem o corte, a
 * lista viraria o histórico de todo mundo que um dia recebeu follow-up.
 *
 * Fora da conta fica `ae_lembrete_24h`: recado de agenda não é retomada.
 */
async function leadsEmReguaDaLeia() {
  const desde = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from('crm_followups')
    .select('lead_id, status, sent_at')
    .in('tipo', followup.TIPOS_REGUA)
    .in('status', ['pendente', 'enviado'])
    .limit(2000);

  if (error) throw new Error(`falha ao ler a régua: ${error.message}`);

  const ids = new Set();
  for (const f of data || []) {
    if (f.status === 'pendente' || (f.sent_at && f.sent_at >= desde)) ids.add(f.lead_id);
  }
  return [...ids];
}

/**
 * A tabela do funil — de UMA trilha por vez.
 *
 * `trilha` sai daqui junto com as etapas DELA, e não da lista inteira: a
 * tela de relacionamento não tem experimental nem venda, e oferecer os
 * chips dessas etapas ali só produziria filtro que nunca casa. `todas`
 * existe para a busca por telefone, em que o consultor não sabe (nem
 * deveria precisar saber) de que lado a pessoa está.
 */
router.get('/api/funil', rota(async (req, res) => {
  // Busca atravessa as duas trilhas, sempre. Quem digita um telefone está
  // procurando uma PESSOA, e não sabe (nem tem como saber) se ela foi
  // classificada como aluno ou como lead — "não achei" seria a resposta
  // errada para alguém que está no banco.
  const trilha = req.query.busca ? 'todas'
    : funil.TRILHAS.includes(req.query.trilha) ? req.query.trilha
    : req.query.trilha === 'todas' ? 'todas'
    : 'lead';

  const ids = req.query.followup === 'leia' ? await leadsEmReguaDaLeia() : undefined;

  const { leads, total } = await funil.listarFunil({
    ids,
    etapas: req.query.etapas ? String(req.query.etapas).split(',').filter(Boolean) : null,
    dono: req.query.dono || null,
    origem: req.query.origem || null,
    busca: req.query.busca || null,
    desde: req.query.desde || null,
    ate: req.query.ate || null,
    trilha,
    ordenar: req.query.ordenar || 'last_activity_at',
    direcao: req.query.direcao || 'desc',
    limite: parseInt(req.query.limite || '200', 10),
    offset: parseInt(req.query.offset || '0', 10),
    incluirFechados: req.query.fechados === 'true',
  });

  res.json({
    leads,
    total,
    trilha,
    etapas: trilha === 'todas' ? funil.ETAPAS : funil.ETAPAS_POR_TRILHA[trilha],
    etapasPorTrilha: funil.ETAPAS_POR_TRILHA,
    rotulos: funil.ETAPAS_ROTULO,
    tipos: funil.TIPOS_CONTATO,
  });
}));

router.get('/api/funil/metricas', rota(async (req, res) => {
  res.json(await funil.metricasFunil({
    desde: req.query.desde || null,
    diasParado: parseInt(req.query.diasParado || '2', 10),
  }));
}));

/**
 * O desempenho do período: vendas por canal e por vendedor, e o funil do
 * WhatsApp.
 *
 * `de` e `ate` são datas de São Paulo (AAAA-MM-DD), os dois dias inteiros.
 * Sem eles, o mês corrente até hoje — é o que o painel abre mostrando.
 */
router.get('/api/funil/periodo', rota(async (req, res) => {
  const dia = /^\d{4}-\d{2}-\d{2}$/;
  const hojeSP = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const de = dia.test(req.query.de || '') ? req.query.de : `${hojeSP.slice(0, 8)}01`;
  const ate = dia.test(req.query.ate || '') ? req.query.ate : hojeSP;
  if (de > ate) return res.status(400).json({ erro: 'O início do período vem depois do fim.' });

  res.json(await vendas.metricasDoPeriodo({
    de: new Date(`${de}T00:00:00-03:00`).toISOString(),
    ate: new Date(`${ate}T23:59:59.999-03:00`).toISOString(),
  }));
}));

/**
 * Pendências de atendimento — quem está esperando gente —, mais o estado
 * da sessão do WhatsApp.
 *
 * Fica separado das métricas do funil de propósito: as métricas são
 * fotografia do pipeline e mudam devagar; isto aqui é alarme, o painel
 * repete a chamada a cada minuto e precisa que ela seja barata.
 *
 * É por ser esse alarme que o estado da conexão vem pendurado aqui: esta é
 * a única chamada que todo painel aberto já faz de minuto em minuto, e um
 * endpoint novo só para isso exigiria um segundo temporizador no front —
 * para avisar de algo que, quando acontece, é mais urgente que a fila.
 *
 * E o aviso PRECISA ser por aqui, não por mensagem: quando a sessão cai, o
 * WhatsApp é justamente o canal que não funciona. `conexaoWhatsapp()` lê
 * memória do próprio processo, então não custa chamada nenhuma.
 */
router.get('/api/atendimento/pendencias', rota(async (req, res) => {
  const limite = Math.min(Math.max(parseInt(req.query.limite || '12', 10) || 12, 1), 50);
  res.json({
    ...(await atendimento.pendencias({ limite })),
    whatsapp: conexaoWhatsapp(),
  });
}));

/**
 * A aula que a Leia marcou foi confirmada por outro canal (ligação, balcão).
 * Escrever na conversa já tira da fila sozinho; isto é para o resto.
 */
router.post('/api/atendimento/repasses/:id/resolver', rota(async (req, res) => {
  const ok = await atendimento.resolverRepasse(parseInt(req.params.id, 10));
  if (!ok) return res.status(404).json({ erro: 'Repasse não encontrado' });
  logger.info(`[crm] ${req.usuario.nome} deu o repasse ${req.params.id} por confirmado`);
  res.json({ ok: true });
}));

router.get('/api/leads/:id', rota(async (req, res) => {
  const ficha = await funil.fichaDoLead(parseInt(req.params.id, 10));
  if (!ficha) return res.status(404).json({ erro: 'Lead não encontrado' });
  res.json(ficha);
}));

router.post('/api/leads', rota(async (req, res) => {
  const lead = await funil.criarLeadManual(req.body || {}, req.usuario);
  res.status(201).json(lead);
}));

/** Edição dos campos da ficha. Etapa NÃO se muda por aqui — ver /etapa. */
router.patch('/api/leads/:id', rota(async (req, res) => {
  const permitidos = {
    full_name: req.body.nomeCompleto,
    birth_date: req.body.dataNascimento,
    email: req.body.email,
    phone: req.body.telefone ? normalizePhone(req.body.telefone) : undefined,
    interest: req.body.interesse,
    evo_interests: req.body.interesses,
    notes: req.body.observacoes,
    owner_user_id: req.body.donoId,
    next_action_at: req.body.proximaAcaoEm,
    next_action_note: req.body.proximaAcaoNota,
  };
  const update = Object.fromEntries(
    Object.entries(permitidos).filter(([, v]) => v !== undefined)
  );

  if (!Object.keys(update).length) {
    return res.status(400).json({ erro: 'Nada para atualizar.' });
  }

  const { data, error } = await supabase
    .from('crm_leads')
    .update(update)
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) return res.status(500).json({ erro: error.message });

  await funil.registrarEvento(data.id, {
    type: 'edicao',
    actor: `user:${req.usuario.id}`,
    actorUserId: req.usuario.id,
    summary: `${req.usuario.nome} editou: ${Object.keys(update).join(', ')}`,
    payload: update,
  });

  res.json(data);
}));

/** Mudança manual de etapa — a única que pode retroceder ou reabrir. */
router.post('/api/leads/:id/etapa', rota(async (req, res) => {
  const { etapa, motivo, motivoPerda } = req.body || {};
  if (!funil.ETAPAS.includes(etapa)) {
    return res.status(400).json({ erro: `Etapa inválida. Use uma de: ${funil.ETAPAS.join(', ')}` });
  }

  const campos = {};
  if (etapa === 'perdido') campos.lost_reason = motivoPerda || motivo || null;
  if (etapa === 'experimental_realizada') campos.experimental_status = 'realizada';

  const lead = await funil.mudarEtapa(parseInt(req.params.id, 10), etapa, {
    actor: `user:${req.usuario.id}`,
    actorUserId: req.usuario.id,
    motivo: motivo || `${req.usuario.nome} moveu para ${funil.ETAPAS_ROTULO[etapa]}`,
    campos,
  });

  if (!lead) return res.status(404).json({ erro: 'Lead não encontrado' });
  res.json(lead);
}));

/**
 * Reclassifica o contato — a ramificação à mão.
 *
 * É a correção do que a Leia decidiu, e o caminho de quem nasceu no
 * balcão. Vale para os dois lados: marcar como fornecedor tira o
 * atendimento do funil de venda, e marcar como lead devolve.
 *
 * `forcar: true` porque aqui quem clica é gente. A trava que impede o
 * automático de arrastar uma linha com experimental marcada existe contra
 * a varredura, não contra o consultor — ele está olhando a conversa. O que
 * nem ele move é atendimento encerrado; nesse caso a resposta traz um
 * `aviso` dizendo o que aconteceu, em vez de o painel dizer que moveu.
 */
router.post('/api/leads/:id/tipo', rota(async (req, res) => {
  const { tipo, motivo } = req.body || {};
  if (!funil.TIPOS_CONTATO[tipo]) {
    return res.status(400).json({
      erro: `Tipo inválido. Use um de: ${Object.keys(funil.TIPOS_CONTATO).join(', ')}`,
    });
  }

  const r = await funil.definirTipoDeContato(parseInt(req.params.id, 10), tipo, {
    actor: `user:${req.usuario.id}`,
    actorUserId: req.usuario.id,
    motivo: motivo || `${req.usuario.nome} classificou pelo painel`,
    forcar: true,
  });

  if (!r) return res.status(404).json({ erro: 'Lead não encontrado' });
  res.json({ ...r.lead, movido: r.movido, aviso: r.aviso });
}));

/** "Este lead é meu" — assume a fila e vira dono. */
router.post('/api/leads/:id/assumir', rota(async (req, res) => {
  const lead = await funil.mudarEtapa(parseInt(req.params.id, 10), 'com_consultor', {
    actor: `user:${req.usuario.id}`,
    actorUserId: req.usuario.id,
    somenteAvanco: true,
    motivo: `${req.usuario.nome} assumiu o atendimento`,
    campos: { owner_user_id: req.usuario.id },
  });
  if (!lead) return res.status(404).json({ erro: 'Lead não encontrado' });
  res.json(lead);
}));

// ──────────────────────────────────────────────
// Ações que escrevem no EVO
//
// Todas devolvem o erro do EVO em texto para o painel mostrar. Escrita em
// produção que falha em silêncio é pior do que escrita que não acontece.
// ──────────────────────────────────────────────

async function carregarLead(id) {
  const { data } = await supabase.from('crm_leads').select('*').eq('id', id).maybeSingle();
  return data || null;
}

router.post('/api/leads/:id/evo', rota(async (req, res) => {
  const lead = await carregarLead(req.params.id);
  if (!lead) return res.status(404).json({ erro: 'Lead não encontrado' });

  try {
    const r = await evoSync.cadastrarProspect(lead, { usuario: req.usuario, dados: req.body || {} });
    res.json(r);
  } catch (err) {
    res.status(422).json({ erro: err.message });
  }
}));

router.post('/api/leads/:id/experimental', rota(async (req, res) => {
  const lead = await carregarLead(req.params.id);
  if (!lead) return res.status(404).json({ erro: 'Lead não encontrado' });

  try {
    res.json(await evoSync.agendarExperimental(lead, req.body || {}, { usuario: req.usuario }));
  } catch (err) {
    res.status(422).json({ erro: err.message });
  }
}));

router.post('/api/leads/:id/venda', rota(async (req, res) => {
  const lead = await carregarLead(req.params.id);
  if (!lead) return res.status(404).json({ erro: 'Lead não encontrado' });

  try {
    res.json(await evoSync.registrarVenda(lead, req.body || {}, { usuario: req.usuario }));
  } catch (err) {
    res.status(422).json({ erro: err.message });
  }
}));

router.post('/api/leads/:id/followup', rota(async (req, res) => {
  const lead = await carregarLead(req.params.id);
  if (!lead) return res.status(404).json({ erro: 'Lead não encontrado' });

  try {
    res.json(await evoSync.lancarFollowUp(lead, req.body?.mensagem, {
      usuario: req.usuario,
      proximaAcao: req.body?.proximaAcao || null,
    }));
  } catch (err) {
    res.status(422).json({ erro: err.message });
  }
}));

/**
 * Aciona à mão a régua de silêncio.
 *
 * ## Para que serve, já que o worker varre sozinho
 *
 * A varredura automática enxerga `FOLLOWUP_SILENCIO_JANELA_DIAS` para trás
 * (padrão: 7). Quem parou de responder há mais tempo que isso está fora do
 * alcance dela. Este endpoint é como o consultor alcança esse acumulado,
 * decidindo ele até onde voltar.
 *
 * Desde 16/11/2026 a régua é outra (`followup.js`): a Leia retoma UMA vez,
 * em menos de 24 h da última mensagem do cliente, e quem não responde no
 * dia vai para o consultor. Para o acumulado isso quer dizer repasse, e não
 * mensagem: a retomada de quem parou há dias não sai mais.
 *
 * ## Simula por padrão
 *
 * Sem `simular: false` explícito, NADA é gravado: a resposta lista quem
 * entraria e o que aconteceria com cada um (`acao`: `cutucar`, com a hora,
 * ou `repassar`, com a causa). É uma ação em lote sobre clientes reais, e a
 * ordem certa é ler a lista antes. Valendo, os repasses respeitam os tetos
 * da varredura e do dia (`FOLLOWUP_REPASSE_LOTE`, `FOLLOWUP_REPASSE_TETO_DIA`).
 *
 * Body (tudo opcional):
 *   janelaDias  quão para trás olhar          (padrão: config; teto de 90)
 *   lote        máximo de retomadas agendadas (padrão: config; teto de 50)
 *   simular     false para gravar de verdade  (padrão: true)
 */
router.post('/api/followups/varredura', rota(async (req, res) => {
  const corpo = req.body || {};

  const opcoes = {
    simular: corpo.simular !== false,
    ...(corpo.janelaDias != null && {
      janelaDias: Math.min(90, Math.max(1, parseInt(corpo.janelaDias, 10) || 7)),
    }),
    // Teto duro acima do configurado: a janela ampliada torna o conjunto
    // elegível muito maior, e 50 mensagens é o limite do que um consultor
    // consegue acompanhar num dia.
    ...(corpo.lote != null && { lote: Math.min(50, Math.max(1, parseInt(corpo.lote, 10) || 15)) }),
  };

  const resultado = await followup.varrerSilenciosos(opcoes);

  logger.info(
    `[crm] ${req.usuario.email} rodou a varredura de silêncio ` +
    `(${opcoes.simular ? 'simulação' : 'valendo'}): ` +
    `${resultado.leads.length} elegível(is), ${resultado.agendados} retomada(s) agendada(s), ` +
    `${resultado.repasses} repassado(s) ao consultor`
  );

  res.json({
    simulado: opcoes.simular,
    elegiveis: resultado.leads.length,
    agendados: resultado.agendados,
    repasses: resultado.repasses,
    examinados: resultado.examinados,
    leads: resultado.leads,
  });
}));

/**
 * Aciona à mão a devolução dos handoffs que emudeceram.
 *
 * Mesma forma da varredura de silêncio, e pelo mesmo motivo: é uma ação em
 * lote sobre conversas de clientes reais, então **simula por padrão** e a
 * ordem certa é ler a lista antes de liberar.
 *
 * Serve para o acumulado, que o worker drena devagar de propósito (10 por
 * varredura): quem quiser devolver os 74 de uma vez faz por aqui, com
 * `lote` maior, depois de ver quem são.
 *
 * Body (tudo opcional):
 *   dias     dias de silêncio do cliente   (padrão: config; mínimo 1)
 *   lote     máximo de devoluções          (padrão: config; teto de 100)
 *   simular  false para gravar de verdade  (padrão: true)
 */
router.post('/api/followups/handoffs-mudos', rota(async (req, res) => {
  const corpo = req.body || {};

  const opcoes = {
    simular: corpo.simular !== false,
    ...(corpo.dias != null && { dias: Math.max(1, parseInt(corpo.dias, 10) || 4) }),
    ...(corpo.lote != null && { lote: Math.min(100, Math.max(1, parseInt(corpo.lote, 10) || 10)) }),
  };

  const resultado = await followup.retomarHandoffsMudos(opcoes);

  logger.info(
    `[crm] ${req.usuario.email} rodou a devolução de handoff ` +
    `(${opcoes.simular ? 'simulação' : 'valendo'}): ` +
    `${resultado.leads.length} elegível(is), ${resultado.retomados} devolvida(s)`
  );

  res.json({
    simulado: opcoes.simular,
    elegiveis: resultado.leads.length,
    devolvidas: resultado.retomados,
    conversas: resultado.leads,
  });
}));

// ──────────────────────────────────────────────
// Conversas
// ──────────────────────────────────────────────

const SELECT_CONVERSA_DA_LISTA = `
  id, status, channel, assigned_to, ai_enabled, started_at, last_message,
  contato:wa_contacts ( id, phone, name, is_prospect, tags )
`;

/** A aba do número oficial pede a chave própria; o administrador tem todas. */
function recusaDoOficial(req, res) {
  if (podeVer(req.usuario, PERMISSAO_OFICIAL)) return false;
  res.status(403).json({ erro: 'Você não tem acesso às conversas do número oficial.' });
  return true;
}

/**
 * A aba do número oficial: as conversas que têm mensagem dele, pela hora da
 * última (`last_message` da conversa também anda com o número principal).
 */
async function listarConversasDoOficial(req, res, limite) {
  const todas = await conversasNumero.conversasDoOficial();
  const conversas = [];
  for (let i = 0; i < todas.length && conversas.length < limite; i += 200) {
    const lote = todas.slice(i, i + 200);
    let q = supabase.from('wa_conversations').select(SELECT_CONVERSA_DA_LISTA).in('id', lote.map(c => c.id));
    if (req.query.status) q = q.eq('status', req.query.status);
    const { data, error } = await q;
    if (error) return res.status(500).json({ erro: error.message });
    const porId = new Map((data || []).map(c => [c.id, c]));
    for (const { id, ultima } of lote) {
      if (porId.has(id)) conversas.push({ ...porId.get(id), last_message: ultima });
    }
  }
  res.json({ conversas: conversas.slice(0, limite), total: req.query.status ? conversas.length : todas.length });
}

/**
 * Lista de conversas. `?numero=oficial` é a aba do número oficial; sem ele, a
 * do número principal — de onde saem as conversas que só têm mensagem do
 * oficial.
 */
router.get('/api/conversas', rota(async (req, res) => {
  const limite = Math.min(parseInt(req.query.limite || '100', 10), 300);

  if (numeroPedido(req.query.numero) === NUMERO_OFICIAL) {
    if (recusaDoOficial(req, res)) return;
    return listarConversasDoOficial(req, res, limite);
  }

  const soDoOficial = [...await conversasNumero.conversasSoDoOficial()];

  let q = supabase
    .from('wa_conversations')
    .select(`
      id, status, channel, assigned_to, ai_enabled, started_at, last_message,
      contato:wa_contacts ( id, phone, name, is_prospect, tags )
    `, { count: 'exact' })
    .order('last_message', { ascending: false })
    .limit(limite);

  if (req.query.status) q = q.eq('status', req.query.status);
  if (req.query.canal) q = q.eq('channel', req.query.canal);
  // Por padrão o simulador fica de fora: é teste interno, não atendimento.
  else if (req.query.incluirTestes !== 'true') q = q.neq('channel', CANAL_SIMULADOR);
  if (soDoOficial.length) q = q.not('id', 'in', `(${soDoOficial.join(',')})`);

  const { data, error, count } = await q;
  if (error) return res.status(500).json({ erro: error.message });

  res.json({ conversas: data || [], total: count ?? 0 });
}));

/**
 * GET /crm/api/conversas/:id/mensagens
 *
 * O endpoint que faltava. Até aqui só existia busca de histórico **por
 * telefone**, na API de integração dos apps irmãos — inútil para um painel
 * que lista conversas por id, e exposto com a chave errada.
 */
router.get('/api/conversas/:id/mensagens', rota(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const limite = Math.min(parseInt(req.query.limite || '300', 10), 1000);
  // Cada aba mostra só o que andou pelo número dela (30/11/2026 em diante a
  // conversa mistura os dois).
  const numero = numeroPedido(req.query.numero);
  const noOficial = numero === NUMERO_OFICIAL;
  if (noOficial && recusaDoOficial(req, res)) return;

  const { data: conversa } = await supabase
    .from('wa_conversations')
    .select(`
      id, status, channel, assigned_to, ai_enabled, started_at, last_message,
      contato:wa_contacts ( id, phone, name, is_prospect, tags, evo_member_id )
    `)
    .eq('id', id)
    .maybeSingle();

  if (!conversa) return res.status(404).json({ erro: 'Conversa não encontrada' });

  let consulta = supabase
    .from('wa_messages')
    .select('id, direction, content, content_type, sent_by, status, media_url, metadata, evolution_msg_id, created_at')
    .eq('conversation_id', id)
    .order('created_at', { ascending: true })
    .limit(limite);
  if (noOficial) consulta = consulta.or(FILTRO_OFICIAL);
  const { data: lidas } = await consulta;
  const mensagens = (lidas || []).filter(m => ehDoOficial(m) === noOficial);

  // Os handoffs vêm da própria tabela, não do metadata das mensagens.
  //
  // É o que faz o briefing aparecer também nas conversas anteriores a esta
  // correção — a marca na mensagem só existe daqui para a frente, mas o
  // `wa_human_handoffs` sempre teve o texto. E é a fonte certa de qualquer
  // forma: ali está o estado de resolvido, que a mensagem não carrega.
  //
  // O handoff é da conversa, não de um número: fica na aba do principal, que
  // é onde o consultor atende. A aba do oficial é só leitura.
  const { data: handoffs } = noOficial ? { data: [] } : await supabase
    .from('wa_human_handoffs')
    .select('id, reason, resolved, assigned_to, created_at')
    .eq('conversation_id', id)
    .order('created_at', { ascending: true });

  // O lead correspondente, para o painel abrir a ficha a partir da conversa.
  let lead = null;
  if (conversa.contato?.id) {
    const { data } = await supabase
      .from('crm_leads')
      .select('id, stage, full_name, owner_user_id')
      .eq('contact_id', conversa.contato.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    lead = data || null;
  }

  res.json({
    conversa,
    numero,
    lead,
    handoffs: (handoffs || []).map(h => ({
      id: h.id,
      motivo: h.reason,
      resolvido: h.resolved,
      atribuido: h.assigned_to,
      em: h.created_at,
    })),
    mensagens: (mensagens || []).map(m => ({
      id: m.id,
      de: m.direction === 'inbound' ? 'cliente'
        : m.sent_by?.startsWith('human') ? 'consultor'
        : m.sent_by?.startsWith('professor:') ? 'professor'
        : m.sent_by === 'bot' ? 'leia' : m.sent_by,
      autor: m.sent_by,
      texto: m.content,
      tipo: m.content_type,
      midia: m.media_url,
      // O nome do anexo, para o balão (30/10/2026). O relatório em PDF grava
      // `metadata.arquivo`; os dois primeiros envios, de antes disso, têm só o tipo.
      arquivo: m.metadata?.arquivo
        || (m.metadata?.acompanhamento === 'relatorio'
          ? `Relatório ${m.metadata.tipo === 'completo' ? 'completo' : 'inicial'}.pdf` : null),
      handoff: m.metadata?.handoff || false,
      motivoHandoff: m.metadata?.motivo_handoff || null,
      status: m.status,
      em: m.created_at,
    })),
  });
}));

/**
 * Responder pelo painel.
 *
 * Envia pelo WhatsApp e pausa a Leia na mesma ação. O handoff registrado
 * em 20/08/2026 deixou à vista que consultor e bot podem falar ao mesmo
 * tempo quando a conversa ainda está `active`; responder pelo painel é
 * declaração explícita de que o humano assumiu, então aqui a decisão é
 * tomada: humano falou, bot cala.
 */
/**
 * Primeiro nome, para assinar a mensagem.
 *
 * Só o primeiro: "*Shirlei:*" é como o aparelho já assina, e é como se
 * escreve no WhatsApp. Nome completo numa assinatura soa a formulário.
 */
function primeiroNome(nome) {
  return String(nome || '').trim().split(/\s+/)[0] || 'Atendimento';
}

/**
 * Quebra de linha da assinatura.
 *
 * Constante em vez de escape dentro do template literal: este arquivo é
 * CRLF, e um template de várias linhas levaria o retorno de carro junto
 * para dentro da mensagem enviada ao cliente.
 */
const QUEBRA_ASSINATURA = String.fromCharCode(10);

router.post('/api/conversas/:id/responder', rota(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const texto = String(req.body?.mensagem || '').trim();
  if (!texto) return res.status(400).json({ erro: 'Mensagem vazia.' });

  const { data: conversa } = await supabase
    .from('wa_conversations')
    .select('id, channel, contact_id, contato:wa_contacts ( id, phone, name )')
    .eq('id', id)
    .maybeSingle();

  if (!conversa) return res.status(404).json({ erro: 'Conversa não encontrada' });
  if (conversa.channel === CANAL_SIMULADOR) {
    return res.status(400).json({ erro: 'Esta é uma conversa do simulador — use a aba Simulador.' });
  }

  // Assinatura do consultor, no mesmo formato que o aparelho já usa.
  //
  // Sem isto o cliente recebia do painel uma mensagem sem dono, na mesma
  // conversa em que as do celular vinham assinadas — e sem saber se estava
  // falando com uma pessoa ou com a Leia. Numa conversa que passa por bot,
  // consultor no painel e consultor no celular, saber quem está do outro
  // lado não é detalhe.
  //
  // O texto assinado é o que se envia E o que se grava: o histórico tem de
  // mostrar exatamente o que a pessoa leu. É também o que mantém a
  // checagem de eco por conteúdo funcionando em `registrarMensagemDeSaida`.
  const enviado = config.crm.assinarResposta
    ? `*${primeiroNome(req.usuario.nome)}:*` + QUEBRA_ASSINATURA + texto
    : texto;

  let evolutionMsgId = null;
  try {
    // O consultor está olhando a tela: passa na frente do que espera na
    // pista do número (ver `lib/pista-envio.js`).
    const r = await sendText(conversa.contato.phone, enviado, { prioridade: 'alta' });
    evolutionMsgId = r?.key?.id || null;
  } catch (err) {
    logger.error('[crm] Falha ao enviar pelo WhatsApp:', err.message);
    return res.status(502).json({ erro: `WhatsApp não aceitou o envio: ${err.message}` });
  }

  await saveMessage({
    conversationId: id,
    contactId: conversa.contact_id,
    direction: 'outbound',
    content: enviado,
    sentBy: `human:${req.usuario.email}`,
    evolutionMsgId,
    status: 'sent',
  });

  await supabase
    .from('wa_conversations')
    .update({
      status: 'human',
      ai_enabled: false,
      assigned_to: req.usuario.nome,
      last_message: new Date().toISOString(),
    })
    .eq('id', id);

  try {
    await funil.aoConsultorAssumir(conversa.contato, { usuario: req.usuario, via: 'painel' });
  } catch (err) {
    logger.error('[crm] Funil falhou ao registrar resposta do consultor:', err.message);
  }

  res.json({ ok: true, enviado });
}));

/** Devolve a conversa para a Leia. */
router.post('/api/conversas/:id/reativar', rota(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await reactivateBot(id);

  await supabase
    .from('wa_human_handoffs')
    .update({ resolved: true, resolved_at: new Date().toISOString() })
    .eq('conversation_id', id)
    .eq('resolved', false);

  logger.info(`[crm] ${req.usuario.nome} devolveu a conversa ${id} para a Leia`);
  // Quem devolveu precisa saber que a resposta imediata do cliente volta
  // para ele (ver `consultor-regras.js`) — senão a conversa reaparece no
  // cartão e parece defeito.
  res.json({ ok: true, vezDoConsultorHoras: config.agente.vezDoConsultorHoras });
}));

// ──────────────────────────────────────────────
// Simulador — conversar com a Leia sem WhatsApp
//
// Herdeiro da /teste, com uma diferença: o contato de teste é o do
// consultor logado, não uma sessão anônima. Assim dá para saber quem
// testou o quê sem depender de alguém preencher um campo de nome.
// ──────────────────────────────────────────────

async function contatoDoSimulador(usuario) {
  const phone = `teste-crm-${usuario.id}`;

  const { data: existente } = await supabase
    .from('wa_contacts')
    .select('*')
    .eq('phone', phone)
    .maybeSingle();

  if (existente) return existente;

  const { data, error } = await supabase
    .from('wa_contacts')
    .insert({
      phone,
      name: usuario.nome,
      is_prospect: true,
      tags: ['teste-web', 'simulador-crm'],
      metadata: { origem: 'simulador-crm', usuario: usuario.email },
    })
    .select()
    .single();

  if (error) throw new Error(`não foi possível criar o contato do simulador: ${error.message}`);
  return data;
}

async function conversaDoSimulador(contactId) {
  const { data: existente } = await supabase
    .from('wa_conversations')
    .select('*')
    .eq('contact_id', contactId)
    .eq('channel', CANAL_SIMULADOR)
    .in('status', ['active', 'human'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existente) return existente;

  const { data, error } = await supabase
    .from('wa_conversations')
    .insert({
      contact_id: contactId,
      status: 'active',
      channel: CANAL_SIMULADOR,
      ai_enabled: true,
      context: { origem: 'simulador-crm' },
    })
    .select()
    .single();

  if (error) throw new Error(`não foi possível abrir a conversa do simulador: ${error.message}`);
  return data;
}

router.get('/api/simulador/sessao', rota(async (req, res) => {
  const contato = await contatoDoSimulador(req.usuario);
  const conversa = await conversaDoSimulador(contato.id);

  const { data: mensagens } = await supabase
    .from('wa_messages')
    .select('direction, content, metadata, created_at')
    .eq('conversation_id', conversa.id)
    .order('created_at', { ascending: true })
    .limit(300);

  res.json({
    conversaId: conversa.id,
    mensagens: (mensagens || []).map(m => ({
      de: m.direction === 'inbound' ? 'voce' : 'leia',
      texto: m.content,
      handoff: m.metadata?.handoff || false,
      em: m.created_at,
    })),
  });
}));

const ultimaMsgPorUsuario = new Map();
const INTERVALO_MIN_MS = 1200;
const MAX_CHARS = 800;

router.post('/api/simulador/mensagem', rota(async (req, res) => {
  const mensagem = String(req.body?.mensagem || '').trim();
  if (!mensagem) return res.status(400).json({ erro: 'Mensagem vazia.' });
  if (mensagem.length > MAX_CHARS) {
    return res.status(400).json({ erro: `Mensagem muito longa (máximo ${MAX_CHARS} caracteres).` });
  }

  // Cada resposta gasta crédito de API — o teto continua valendo mesmo
  // com login, porque o custo é por mensagem, não por pessoa.
  const agora = Date.now();
  if (agora - (ultimaMsgPorUsuario.get(req.usuario.id) || 0) < INTERVALO_MIN_MS) {
    return res.status(429).json({ erro: 'Espere um instante entre as mensagens.' });
  }
  ultimaMsgPorUsuario.set(req.usuario.id, agora);

  const contato = await contatoDoSimulador(req.usuario);
  const conversa = await conversaDoSimulador(contato.id);

  const salva = await saveMessage({
    conversationId: conversa.id,
    contactId: contato.id,
    direction: 'inbound',
    content: mensagem,
    sentBy: 'simulador',
    metadata: { canal: CANAL_SIMULADOR, usuario: req.usuario.email },
  });

  const resposta = await aiAgent.processMessage({
    message: mensagem,
    conversationId: conversa.id,
    excludeMessageId: salva?.id,
    contactInfo: {
      id: contato.id,
      name: contato.name,
      phone: 'simulador (painel)',
      is_prospect: contato.is_prospect,
      tags: contato.tags,
    },
    origem: 'crm',
  });

  const houveHandoff = resposta.action === 'handoff';

  // Handoff no simulador é gravado mas NÃO desliga a IA — no WhatsApp o
  // bot pararia, e o teste morreria justamente no ponto que mais interessa
  // avaliar. O mesmo desenho da /teste, pelo mesmo motivo.
  if (houveHandoff) {
    await supabase.from('wa_human_handoffs').insert({
      conversation_id: conversa.id,
      contact_id: contato.id,
      reason: `[simulador] ${resposta.handoffReason || 'sem motivo informado'}`,
      resolved: true,
      resolved_at: new Date().toISOString(),
    });
  }

  await saveMessage({
    conversationId: conversa.id,
    contactId: contato.id,
    direction: 'outbound',
    content: resposta.text,
    sentBy: 'bot',
    metadata: {
      canal: CANAL_SIMULADOR,
      handoff: houveHandoff || undefined,
      motivo_handoff: resposta.handoffReason,
      tools: (resposta.toolResults || []).map(t => t.tool),
    },
  });

  res.json({
    resposta: resposta.text,
    handoff: houveHandoff,
    motivo: houveHandoff ? resposta.handoffReason : undefined,
    tools: (resposta.toolResults || []).map(t => t.tool),
  });
}));

router.post('/api/simulador/reiniciar', rota(async (req, res) => {
  const contato = await contatoDoSimulador(req.usuario);
  await supabase
    .from('wa_conversations')
    .update({ status: 'closed', closed_at: new Date().toISOString() })
    .eq('contact_id', contato.id)
    .eq('channel', CANAL_SIMULADOR)
    .in('status', ['active', 'human']);
  res.json({ ok: true });
}));

// ──────────────────────────────────────────────
// Catálogo do EVO — alimenta os formulários do painel
// ──────────────────────────────────────────────

/**
 * Cache curto do catálogo.
 *
 * Planos, serviços e atividades mudam raramente e são pedidos a cada
 * abertura de formulário de venda. Sem cache, cada consultor que abre a
 * ficha de um lead dispara três chamadas ao EVO.
 */
const catalogo = new Map();
const CATALOGO_TTL_MS = 10 * 60 * 1000;

async function comCache(chave, buscar) {
  const guardado = catalogo.get(chave);
  if (guardado && Date.now() - guardado.em < CATALOGO_TTL_MS) return guardado.dados;

  const dados = await buscar();
  catalogo.set(chave, { dados, em: Date.now() });
  return dados;
}

router.get('/api/evo/planos', rota(async (req, res) => {
  try {
    res.json(await comCache('planos', () => evoClient.listarPlanos()));
  } catch (err) {
    res.status(502).json({ erro: `EVO não respondeu: ${err.message}` });
  }
}));

router.get('/api/evo/servicos', rota(async (req, res) => {
  try {
    res.json(await comCache('servicos', () => evoClient.listarServicos()));
  } catch (err) {
    res.status(502).json({ erro: `EVO não respondeu: ${err.message}` });
  }
}));

router.get('/api/evo/atividades', rota(async (req, res) => {
  try {
    res.json(await comCache('atividades', () => evoClient.listarAtividades()));
  } catch (err) {
    res.status(502).json({ erro: `EVO não respondeu: ${err.message}` });
  }
}));

router.get('/api/evo/interesses', rota(async (req, res) => {
  try {
    res.json(await comCache('interesses', () => evoClient.listarInteresses()));
  } catch (err) {
    res.status(502).json({ erro: `EVO não respondeu: ${err.message}` });
  }
}));

router.get('/api/evo/grade', rota(async (req, res) => {
  try {
    res.json(await evoClient.buscarGrade({
      date: req.query.data,
      idActivity: req.query.idAtividade,
    }));
  } catch (err) {
    res.status(502).json({ erro: `EVO não respondeu: ${err.message}` });
  }
}));

// ──────────────────────────────────────────────
// Ajustes
//
// Ver o estado da sessão e gerar QR valem para QUALQUER consultor, desde
// 28/08/2026. Antes eram `exigirAdmin`, e o incidente de 28/08 mostrou o
// custo disso: com a sessão caída, nada entra nem sai da academia inteira,
// e quem estivesse na recepção com o celular na mão não podia religar
// sozinho — dependia de achar um admin. Restrição que atrasa o conserto de
// uma parada total protege menos do que custa.
//
// Gerar QR não é privilégio perigoso: quem escaneia precisa do celular
// pareado da academia, que é a credencial de verdade. O que continua
// admin é criar/recriar instância, que apaga o pareamento existente.
// ──────────────────────────────────────────────

/**
 * Qual número a rota opera. `?numero=alternativo` leva as três rotas abaixo
 * para a instância do número alternativo (o das pesquisas) — e aí são só de
 * admin, as três: ele fora do ar não cala a academia, então não há a
 * urgência que abriu o QR do principal a qualquer consultor.
 *
 * Devolve null depois de já ter respondido (403, ou "não configurado").
 */
function instanciaDaRota(req, res) {
  if (req.query.numero !== 'alternativo') return config.evolution.instance;

  if (req.usuario?.papel !== 'admin') {
    res.status(403).json({ erro: 'Só administradores mexem no número alternativo.' });
    return null;
  }
  if (!config.evolution.instanciaAlt) {
    res.json({ configurado: false, erro: 'Número alternativo não configurado (EVOLUTION_INSTANCE_ALT).' });
    return null;
  }
  return config.evolution.instanciaAlt;
}

router.get('/api/whatsapp/status', rota(async (req, res) => {
  const instancia = instanciaDaRota(req, res);
  if (!instancia) return;

  try {
    res.json(await getConnectionStatus(instancia));
  } catch (err) {
    // "instance does not exist" é resposta legítima antes do primeiro
    // pareamento — o painel precisa dela para oferecer "criar instância".
    res.json({ erro: err.message, instancia });
  }
}));

router.post('/api/whatsapp/instancia', exigirAdmin, rota(async (req, res) => {
  const instancia = instanciaDaRota(req, res);
  if (!instancia) return;

  try {
    res.json(await criarInstancia(instancia));
  } catch (err) {
    res.status(502).json({ erro: err.message });
  }
}));

/**
 * QR code para parear o número.
 *
 * Devolve o **base64** que vem no corpo da resposta da Evolution, não o
 * link montado com SERVER_URL. É o que permite manter a porta 8080
 * fechada no loopback: quem alcança a Evolution é o backend, e o
 * navegador do consultor só recebe a imagem já pronta.
 */
router.get('/api/whatsapp/qrcode', rota(async (req, res) => {
  const instancia = instanciaDaRota(req, res);
  if (!instancia) return;

  logger.info(`[crm] ${req.usuario.email} gerou QR code do WhatsApp (instância "${instancia}")`);
  try {
    const qr = await getQrCode(instancia);
    res.json({
      base64: qr?.base64 || qr?.qrcode?.base64 || null,
      code: qr?.code || qr?.qrcode?.code || null,
      pairingCode: qr?.pairingCode || null,
      bruto: qr,
    });
  } catch (err) {
    res.status(502).json({ erro: err.message });
  }
}));

router.get('/api/evo/webhooks', exigirAdmin, rota(async (req, res) => {
  try {
    res.json(await evoClient.listarWebhooks());
  } catch (err) {
    res.status(502).json({ erro: err.message });
  }
}));

router.post('/api/evo/webhooks', exigirAdmin, rota(async (req, res) => {
  try {
    res.json(await evoSync.registrarWebhooks({ urlBase: req.body?.urlBase }));
  } catch (err) {
    res.status(422).json({ erro: err.message });
  }
}));

router.post('/api/evo/sincronizar', exigirAdmin, rota(async (req, res) => {
  res.json(await evoSync.sincronizarProspects({ dias: parseInt(req.body?.dias || '7', 10) }));
}));

// ──────────────────────────────────────────────
// Acompanhamento — admin
//
// A prévia da régua do acompanhamento (etapa A2, em ensaio): o que sairia
// para cada aluno do Prescrev, dia a dia, e por quê. Só admin: traz o nome
// do aluno, a trilha e o texto da mensagem, e é leitura de supervisão, não
// de consultor.
// ──────────────────────────────────────────────

router.get('/api/acompanhamento', exigirAdmin, rota(async (req, res) => {
  const dias = Math.min(Math.max(parseInt(req.query.dias || '7', 10) || 7, 1), 30);
  const desde = new Date(Date.now() - dias * 86_400_000).toISOString().slice(0, 10);

  const [{ data: linhas, error }, { data: fichas, error: errFichas }, rodada] = await Promise.all([
    supabase.from('acomp_disparos')
      .select('cliente_id, dia, modo, status, situacao, trilha, modelo_id, texto, motivo, bloqueios, avisos_equipe, previsto_para')
      .gte('dia', desde).order('dia', { ascending: false }).order('previsto_para', { ascending: true }),
    supabase.from('acomp_fichas').select('cliente_id, ficha'),
    ultimaRodada(),
  ]);
  if (error || errFichas) return res.status(500).json({ erro: (error || errFichas).message });

  const aluno = new Map((fichas || []).map(f => [f.cliente_id, {
    nome: f.ficha?.aluno?.primeiro_nome ?? '—',
    trilha: f.ficha?.trilha?.principal ?? null,
    cadencia: f.ficha?.trilha?.cadencia_dias ?? null,
  }]));

  res.json({
    config: {
      habilitado: config.acompanhamento.habilitado,
      dryRun: config.acompanhamento.dryRun,
      tetoDiario: config.acompanhamento.tetoDiario,
      prescrevUrl: config.acompanhamento.prescrev.url,
      temSegredo: !!config.acompanhamento.prescrev.segredo,
    },
    rodada: rodada ? { ...rodada.valor, quando: rodada.quando } : null,
    linhas: (linhas || []).map(l => ({ ...l, aluno: aluno.get(l.cliente_id) ?? null })),
  });
}));

router.post('/api/acompanhamento/ensaio', exigirAdmin, rota(async (req, res) => {
  try {
    res.json(await rodarEnsaio({ origem: `painel:${req.usuario.nome}` }));
  } catch (err) {
    logger.error('[acompanhamento] Ensaio pelo painel falhou:', err.message);
    res.status(500).json({ erro: err.message });
  }
}));

// Os encaminhamentos ao professor (A4b) e quem ativou o EQUIPE. Em teste, os
// da régua ficam 'simulado'; só o envio de teste sai, com aluno fictício.
router.get('/api/acompanhamento/encaminhamentos', exigirAdmin, rota(async (req, res) => {
  const [encaminhamentos, ativados] = await Promise.all([listarEncaminhamentos({ dias: 30 }), ativadosComHorario()]);
  res.json({
    encaminhamentos,
    ativados,
    tetoBriefing: config.acompanhamento.briefingTetoDiario,
  });
}));

// O simulador da Leia no acompanhamento (A3): quem testa escreve como o
// aluno; as ferramentas registram e não fazem nada (simulador.js).
router.get('/api/acompanhamento/simulador', exigirAdmin, rota(async (req, res) => {
  const [alunos, sessao] = await Promise.all([simuladorAcomp.alunosParaSimular(), simuladorAcomp.sessao(req.usuario)]);
  res.json({ alunos, sessao });
}));

router.post('/api/acompanhamento/simulador/iniciar', exigirAdmin, rota(async (req, res) => {
  const clienteId = String(req.body?.clienteId || '');
  if (!clienteId) return res.status(400).json({ erro: 'Escolha o aluno.' });
  try {
    res.json(await simuladorAcomp.iniciar(req.usuario, clienteId));
  } catch (err) {
    res.status(400).json({ erro: err.message });
  }
}));

router.post('/api/acompanhamento/simulador/mensagem', exigirAdmin, rota(async (req, res) => {
  const mensagem = String(req.body?.mensagem || '').trim();
  if (!mensagem) return res.status(400).json({ erro: 'Mensagem vazia.' });
  if (mensagem.length > MAX_CHARS) return res.status(400).json({ erro: `Mensagem muito longa (máximo ${MAX_CHARS} caracteres).` });
  // Cada turno gasta crédito de API, com raciocínio alto: o mesmo intervalo do simulador de vendas.
  const agora = Date.now();
  if (agora - (ultimaMsgPorUsuario.get(req.usuario.id) || 0) < INTERVALO_MIN_MS) {
    return res.status(429).json({ erro: 'Espere um instante entre as mensagens.' });
  }
  ultimaMsgPorUsuario.set(req.usuario.id, agora);
  try {
    res.json(await simuladorAcomp.responder(req.usuario, mensagem));
  } catch (err) {
    logger.error('[acompanhamento] Simulador:', err.message);
    res.status(400).json({ erro: err.message });
  }
}));

router.post('/api/acompanhamento/briefing-teste', exigirAdmin, rota(async (req, res) => {
  const profileId = String(req.body?.profileId || '');
  if (!profileId) return res.status(400).json({ erro: 'Escolha quem recebe.' });
  // Opcional: um número que faz o papel do aluno, para testar a ponte (A5d).
  const alunoPhone = String(req.body?.alunoPhone || '').trim() || null;
  try {
    const enc = await criarTeste({ profileId, alunoPhone });
    logger.info(`[acompanhamento] Briefing de teste pelo painel (${req.usuario.nome}) para ${enc.destinatario_nome}: ${enc.status}`);
    res.json({ ok: true, id: enc.id, destinatario: enc.destinatario_nome, status: enc.status, enviar_em: enc.enviar_em });
  } catch (err) {
    res.status(400).json({ erro: err.message });
  }
}));

// ──────────────────────────────────────────────
// Gerência — admin
//
// O que está parado do nosso lado, as aulas experimentais, os desfechos e
// os avisos por WhatsApp ao gerente e à coordenação (ver gerencia.js).
// ──────────────────────────────────────────────

router.get('/api/gerencia', exigirAdmin, rota(async (req, res) => {
  res.json(await gerencia.painel({ dias: req.query.dias }));
}));

router.put('/api/gerencia/config', exigirAdmin, rota(async (req, res) => {
  const config = await gerencia.salvarConfig(req.body?.config, req.usuario);
  res.json({ ok: true, config });
}));

router.post('/api/gerencia/baixa', exigirAdmin, rota(async (req, res) => {
  try {
    const baixa = await gerencia.darBaixa(req.body?.chave, req.usuario, { desfazer: req.body?.desfazer === true });
    res.json({ ok: true, baixa });
  } catch (err) {
    res.status(400).json({ erro: err.message });
  }
}));

router.post('/api/gerencia/teste', exigirAdmin, rota(async (req, res) => {
  try {
    const r = await gerencia.enviarTeste();
    logger.info(`[gerencia] Aviso de teste pelo painel (${req.usuario.nome}): ${r.resultado.filter(x => x.ok).length} enviado(s)`);
    res.json({ ok: true, ...r });
  } catch (err) {
    res.status(400).json({ erro: err.message });
  }
}));

// ──────────────────────────────────────────────
// Consultores — admin
// ──────────────────────────────────────────────

router.get('/api/usuarios', rota(async (req, res) => {
  const { data, error } = await supabase
    .from('crm_users')
    .select('id, name, email, role, active, last_login_at, created_at')
    .order('name');

  if (error) return res.status(500).json({ erro: error.message });
  // As chaves de cada um (a aba do número oficial): o administrador tem todas.
  const concedidas = await conversasNumero.permissoesConcedidas();
  res.json((data || []).map(u => ({ ...u, permissoes: permissoesDoUsuario(u.role, concedidas[String(u.id)]) })));
}));

router.post('/api/usuarios', exigirAdmin, rota(async (req, res) => {
  const { nome, email, senha, papel } = req.body || {};
  if (!nome || !email || !senha) {
    return res.status(400).json({ erro: 'nome, email e senha são obrigatórios.' });
  }
  if (String(senha).length < 8) {
    return res.status(400).json({ erro: 'A senha precisa de pelo menos 8 caracteres.' });
  }

  const { data, error } = await supabase
    .from('crm_users')
    .insert({
      name: nome,
      email: String(email).trim().toLowerCase(),
      password_hash: await hashSenha(senha),
      role: papel === 'admin' ? 'admin' : 'consultor',
    })
    .select('id, name, email, role, active')
    .single();

  if (error) {
    if (error.code === '23505') return res.status(409).json({ erro: 'Já existe consultor com este e-mail.' });
    return res.status(500).json({ erro: error.message });
  }

  logger.info(`[crm] ${req.usuario.nome} criou o consultor ${data.email}`);
  res.status(201).json(data);
}));

router.patch('/api/usuarios/:id', exigirAdmin, rota(async (req, res) => {
  const update = {};
  if (req.body.nome !== undefined) update.name = req.body.nome;
  if (req.body.ativo !== undefined) update.active = !!req.body.ativo;
  if (req.body.papel !== undefined) update.role = req.body.papel === 'admin' ? 'admin' : 'consultor';
  if (req.body.senha) {
    if (String(req.body.senha).length < 8) {
      return res.status(400).json({ erro: 'A senha precisa de pelo menos 8 caracteres.' });
    }
    update.password_hash = await hashSenha(req.body.senha);
  }

  // As chaves além do papel moram em `crm_controle`, não em `crm_users`.
  const mudaPermissoes = Array.isArray(req.body.permissoes);
  if (!Object.keys(update).length && !mudaPermissoes) return res.status(400).json({ erro: 'Nada para atualizar.' });

  // Sempre sobra um administrador ativo. Tirar o último — inclusive a si
  // mesmo — trancaria o painel: ninguém mais cria consultor, redefine senha
  // nem devolve o papel de volta.
  const { data: alvo } = await supabase
    .from('crm_users').select('id, name, role, active').eq('id', req.params.id).maybeSingle();
  if (!alvo) return res.status(404).json({ erro: 'Consultor não encontrado.' });

  const deixaDeSerAdmin = alvo.role === 'admin' && alvo.active
    && (update.role === 'consultor' || update.active === false);
  if (deixaDeSerAdmin) {
    const { count } = await supabase
      .from('crm_users').select('id', { count: 'exact', head: true })
      .eq('role', 'admin').eq('active', true).neq('id', alvo.id);
    if (!count) {
      return res.status(400).json({ erro: `${alvo.name} é o único administrador ativo. Promova outra pessoa antes.` });
    }
  }

  let data = alvo;
  if (Object.keys(update).length) {
    const r = await supabase
      .from('crm_users')
      .update(update)
      .eq('id', req.params.id)
      .select('id, name, email, role, active')
      .single();

    if (r.error) return res.status(500).json({ erro: r.error.message });
    data = r.data;
  }

  if (update.role && update.role !== alvo.role) {
    logger.info(`[crm] ${req.usuario.nome} mudou ${alvo.name} de ${alvo.role} para ${update.role}`);
  }

  let permissoes;
  if (mudaPermissoes) {
    permissoes = await conversasNumero.gravarPermissoes(alvo.id, req.body.permissoes);
    logger.info(`[crm] ${req.usuario.nome} deixou ${alvo.name} com as permissões: ${permissoes.join(', ') || 'nenhuma'}`);
  }
  res.json({ ...data, ...(permissoes ? { permissoes: permissoesDoUsuario(data.role, permissoes) } : {}) });
}));

export default router;
