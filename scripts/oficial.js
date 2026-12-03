/**
 * scripts/oficial.js
 * Linha de comando do ENSAIO da API oficial do WhatsApp (Cloud API).
 *
 * Só precisa de `WA_OFICIAL_TOKEN` e `WA_OFICIAL_PHONE_ID` no `.env`, e roda
 * de qualquer máquina: o envio não passa pelo backend nem pela Evolution.
 * O que CHEGA (resposta da pessoa, entregue, lida, preço) aparece no log do
 * backend, nas linhas `[oficial]`, depois de o webhook estar apontado.
 *
 * Uso:
 *
 *   npm run oficial -- status
 *       Como a Meta vê o número: nome de exibição, qualidade, limite.
 *
 *   npm run oficial -- modelo <telefone> [nome] [idioma] [campo1 campo2 …]
 *       Abre conversa com um modelo. Sem nome, o `hello_world` (en_US), que
 *       todo número de teste tem. Os campos são {{1}}, {{2}}… do corpo.
 *
 *   npm run oficial -- texto <telefone> <texto…>
 *       Texto livre. A Meta só aceita se a pessoa escreveu ao número nas
 *       últimas 24 h; fora disso volta o erro 131047 — que é parte do ensaio.
 *
 *   npm run oficial -- modelos
 *       Os modelos da conta, com estado e categoria (pede WA_OFICIAL_WABA_ID).
 *
 *   npm run oficial -- registrar <PIN de 6 dígitos>
 *       Registra na Cloud API um número de verdade, já adicionado e
 *       verificado na conta. O PIN vira o da verificação em duas etapas.
 *
 *   npm run oficial -- assinar
 *       Liga os avisos da conta ao app (pede WA_OFICIAL_WABA_ID). Só é
 *       preciso em conta nova; a de teste já vem ligada.
 *
 *   npm run oficial -- biblioteca [busca]
 *       Os modelos PRONTOS da Meta (já aprovados), em pt_BR, com o texto de
 *       cada um. Com a busca, só os que a Meta acha para ela.
 *
 *   npm run oficial -- catalogo
 *       Os modelos do acompanhamento (`acompanhamento/canal-regras.js`): o
 *       texto com os exemplos, o que a Meta recusaria e o estado na conta.
 *
 *   npm run oficial -- submeter [nome1 nome2 …]
 *       Manda à aprovação da Meta os modelos do catálogo que ainda não estão
 *       na conta, como UTILITY. Com nomes, só esses. A categoria final quem dá é ela: confira
 *       depois com `modelos`.
 *
 * Com o número de teste da Meta, o telefone tem de estar na lista de
 * destinatários da tela "Configuração da API" (até 5).
 */
import { whatsappOficial } from '../src/services/whatsapp-oficial.js';
import { IDIOMA, MODELOS, MODELOS_DA_REGUA, problemasDoModelo, textoDoModelo } from '../src/services/acompanhamento/canal-regras.js';

/** O catálogo em uso e os modelos da régua em ensaio. */
const TODOS = () => Object.values({ ...MODELOS, ...MODELOS_DA_REGUA });

const [comando = 'status', ...args] = process.argv.slice(2);

async function status() {
  const n = await whatsappOficial.infoDoNumero();
  console.log(`Número:            ${n.display_phone_number ?? '—'}`);
  console.log(`Nome de exibição:  ${n.verified_name ?? '—'} (${n.name_status ?? '—'})`);
  console.log(`Qualidade:         ${n.quality_rating ?? '—'}`);
  console.log(`Limite:            ${n.messaging_limit_tier ?? '—'}`);
  console.log(`Verificação:       ${n.code_verification_status ?? '—'}`);
}

async function modelo() {
  const [telefone, nome = 'hello_world', idioma = 'en_US', ...campos] = args;
  if (!telefone) throw new Error('uso: modelo <telefone> [nome] [idioma] [campos…]');
  const r = await whatsappOficial.enviarModelo(telefone, nome, idioma, campos);
  console.log(`Aceito pela Meta. id ${r.id}, destinatário ${r.waId}`);
  console.log('Aceito não é entregue: o "delivered" e o preço chegam pelo webhook.');
}

async function texto() {
  const [telefone, ...palavras] = args;
  if (!telefone || !palavras.length) throw new Error('uso: texto <telefone> <texto…>');
  const r = await whatsappOficial.enviarTexto(telefone, palavras.join(' '));
  console.log(`Aceito pela Meta. id ${r.id}, destinatário ${r.waId}`);
}

async function modelos() {
  const lista = await whatsappOficial.listarModelos();
  if (!lista.length) return console.log('Nenhum modelo na conta.');
  for (const m of lista) {
    const motivo = m.rejected_reason && m.rejected_reason !== 'NONE' ? `  (${m.rejected_reason})` : '';
    console.log(`${m.status.padEnd(10)} ${m.category.padEnd(14)} ${m.language.padEnd(6)} ${m.name}${motivo}`);
  }
}

async function biblioteca() {
  const lista = await whatsappOficial.bibliotecaDeModelos({ busca: args.join(' ') });
  if (!lista.length) return console.log('Nada na biblioteca para essa busca.');
  for (const m of lista) {
    console.log(`\n${m.name}  [${m.category} · ${m.topic} / ${m.usecase}]`);
    if (m.header) console.log(`  cabeçalho: ${m.header}`);
    console.log(`  ${String(m.body).replace(/\n/g, ' ⏎ ')}`);
    if (m.buttons?.length) console.log(`  botões: ${m.buttons.map(b => `${b.type}:${b.text ?? ''}`).join(' | ')}`);
  }
  console.log(`\n${lista.length} modelo(s).`);
}

/** O estado de cada modelo do catálogo na conta: nome → { status, category }. */
async function naConta() {
  const lista = await whatsappOficial.listarModelos();
  return new Map(lista.filter(m => m.language === IDIOMA).map(m => [m.name, m]));
}

async function catalogo() {
  const conta = await naConta().catch(() => new Map());
  for (const m of TODOS()) {
    const c = conta.get(m.nome);
    if (m.aposentado) { console.log(`\n${m.nome}  [APOSENTADO: não se usa]  ${c ? `${c.status} · ${c.category}` : 'fora da conta'}`); continue; }
    console.log(`\n${m.nome}  [${m.completo ? 'é a mensagem' : 'aviso: o conteúdo segue no toque'}]  ${c ? `${c.status} · ${c.category}` : 'não submetido'}`);
    if (m.cabecalho) console.log(`  cabeçalho: ${m.cabecalho}`);
    console.log(`  ${textoDoModelo(m, m.exemplos)}`);
    console.log(`  botões: ${m.botoes.join(' | ')}`);
    for (const p of problemasDoModelo(m)) console.log(`  ✗ ${p}`);
  }
}

async function gatilho() {
  const { config } = await import('../src/config.js');
  const { controle } = await import('../src/services/controle.js');
  const { MARCA_GATILHO } = await import('../src/services/acompanhamento/canal.js');
  const { estadoDoGatilho } = await import('../src/services/acompanhamento/canal-regras.js');
  const modelo = config.acompanhamento.gatilhoModelo;
  console.log(`Chaves:  canal do aluno = ${config.acompanhamento.canal} · envio aos alunos = ${config.acompanhamento.envioAlunos ? 'ligado' : 'PAUSADO'}`);
  if (!modelo) return console.log('Gatilho: nenhum (ACOMPANHAMENTO_GATILHO_MODELO vazio): valem as chaves.');
  const marca = (await controle.lerMarcador(MARCA_GATILHO))?.valor ?? null;
  const naMeta = (await naConta()).get(modelo);
  const aprovados = new Set(naMeta?.status === 'APPROVED' ? [modelo] : []);
  const estado = estadoDoGatilho({ modelo, marca, aprovados });
  console.log(`Modelo:  ${modelo} — na Meta: ${naMeta ? `${naMeta.status} · ${naMeta.category}` : 'não existe'}`);
  console.log({
    disparado: `Gatilho: DISPARADO em ${marca?.em}. O aluno está no número oficial.`,
    dispara: 'Gatilho: o modelo está aprovado — dispara no próximo ciclo do backend (até 5 min).',
    esperando: 'Gatilho: ESPERANDO a aprovação. O aluno segue no número principal, com o envio pausado.',
  }[estado]);
}

async function submeter() {
  const conta = await naConta();
  // Com nomes, só eles (inclusive os do ensaio); sem nomes, o catálogo em
  // uso — os modelos do ensaio da régua não voltam à Meta por engano.
  const alvo = args.length ? TODOS().filter(m => args.includes(m.nome)) : Object.values(MODELOS);
  for (const m of alvo) {
    if (m.aposentado) continue;
    // O rascunho espera a revisão do responsável: só vai pedido pelo nome.
    if (m.rascunho && !args.includes(m.nome)) { console.log(`rascunho      ${m.nome}: não enviado (passe o nome para submeter)`); continue; }
    if (conta.has(m.nome)) { console.log(`já na conta   ${m.nome} (${conta.get(m.nome).status})`); continue; }
    const problemas = problemasDoModelo(m);
    if (problemas.length) { console.log(`NÃO enviado   ${m.nome}: ${problemas.join('; ')}`); continue; }
    try {
      const r = await whatsappOficial.criarModelo({
        nome: m.nome, categoria: 'UTILITY', idioma: IDIOMA, corpo: m.corpo, exemplos: m.exemplos, botoes: m.botoes, cabecalho: m.cabecalho ?? '',
      });
      console.log(`submetido     ${m.nome} → ${r.status ?? '?'} · ${r.category ?? '?'} (id ${r.id ?? '?'})`);
    } catch (err) {
      console.log(`recusado      ${m.nome}: ${err.message}`);
    }
  }
}

async function registrar() {
  await whatsappOficial.registrarNumero(args[0]);
  console.log('Número registrado na Cloud API. Guarde o PIN: ele é exigido para desfazer.');
}

async function assinar() {
  await whatsappOficial.assinarAvisos();
  console.log('Avisos da conta ligados ao app: o webhook passa a receber deste número.');
}

const comandos = { status, modelo, texto, modelos, registrar, assinar, biblioteca, catalogo, gatilho, submeter };

if (!comandos[comando]) {
  console.error(`Comando desconhecido: "${comando}". Use status, modelo, texto, modelos, biblioteca, catalogo, submeter, registrar ou assinar.`);
  process.exit(1);
}

// `exitCode`, e não `exit()`: sair com a conexão do fetch ainda fechando
// derruba o Node no Windows com uma falha de asserção.
comandos[comando]().catch(err => {
  console.error(`Falhou: ${err.message}`);
  if (err.codigo === 131047) console.error('→ Fora da janela de 24 h: a pessoa precisa escrever ao número, ou use um modelo.');
  if (err.codigo === 131030) console.error('→ O telefone não está na lista de destinatários do número de teste.');
  if (err.codigo === 190) console.error('→ Token vencido ou inválido: gere outro na tela "Configuração da API".');
  process.exitCode = 1;
});
