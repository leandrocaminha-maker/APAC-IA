/**
 * src/services/acompanhamento/canal-regras.js
 * O canal do acompanhamento na API oficial do WhatsApp: a parte PURA.
 *
 * Decisão do responsável em 28/11/2026, depois da terceira restrição do
 * número principal: tudo o que o acompanhamento manda AO ALUNO sai pelo
 * segundo número (11 98222-6548), que está na Cloud API da Meta.
 *
 * ## O que a API oficial impõe
 *
 * Texto livre só a quem escreveu ao número nas últimas 24 h. Fora disso, só
 * modelo aprovado pela Meta — e a categoria quem dá é ela: lembrete de
 * compromisso marcado e aviso de documento pronto são UTILIDADE; incentivo e
 * retomada tendem a MARKETING (nove vezes o preço, e é o tipo de mensagem
 * que derrubou o número principal).
 *
 * Por isso há duas formas de abrir conversa, e a régua não vira 139 modelos:
 *
 *   modelo COMPLETO   o modelo já é a mensagem: o lembrete da véspera, o
 *                     convite do encontro, a reavaliação prevista. Tem data,
 *                     hora e o compromisso da pessoa — é utilidade de fato.
 *   modelo de AVISO   um aviso curto com botão ("Ver mensagem"). O texto da
 *                     régua fica RETIDO; o toque — ou qualquer resposta —
 *                     abre a janela, e ele segue como texto livre, sem custo
 *                     e escrito na voz de sempre. Quem não toca não recebe:
 *                     a conversa passa a ser sempre aberta pelo aluno.
 *
 * O catálogo abaixo é a fonte dos modelos: é daqui que `npm run oficial --
 * submeter` os manda à Meta, e é por ele que o envio sabe o que cada um diz.
 * Regras da Meta que o texto respeita: o corpo não começa nem termina com
 * campo, não tem dois campos colados, e todo campo tem exemplo.
 */

export const CANAL_OFICIAL = 'oficial';
export const CANAL_EVOLUTION = 'evolution';
export const IDIOMA = 'pt_BR';

/** A janela de resposta da Meta, com folga: perto do fim o envio falharia no meio do caminho. */
export const JANELA_MS = 24 * 60 * 60_000;
export const FOLGA_DA_JANELA_MS = 20 * 60_000;

/** Por quanto tempo o texto retido ainda faz sentido. Depois disso o toque recebe só o aviso de que venceu. */
export const VALIDADE_DO_RETIDO_MS = 72 * 60 * 60_000;

/** Os botões têm de ser lidos na volta: o toque chega como mensagem com este texto. */
export const BOTAO = {
  ver: 'Ver mensagem',
  pausar: 'Pausar acompanhamento',
  receber: 'Receber relatório',
  comecar: 'Começar',
  confirmar: 'Confirmado',
  mudar: 'Preciso mudar',
  marcar: 'Pode marcar',
  outroHorario: 'Prefiro outro horário',
  reservar: 'Quero reservar',
  agoraNao: 'Agora não',
  combinado: 'Combinado',
  verAvisos: 'Ver avisos',
  verAgora: 'Ver agora',
  verAgenda: 'Ver agenda',
  verRelatorio: 'Ver',
  receberAvaliacao: 'Receber',
  queroTreinoNovo: 'quero treino novo',
};

/**
 * Os modelos do acompanhamento. `completo: true` = o modelo é a mensagem.
 * `campos` nomeia {{1}}, {{2}}… na ordem, e `exemplos` é o que a Meta exige
 * para analisar. Nome de modelo não se reaproveita: apagado, a Meta o
 * segura por 30 dias — texto novo é nome novo (sufixo _v2).
 */
export const MODELOS = {
  aviso: {
    nome: 'acomp_mensagem_do_programa',
    completo: false,
    corpo: 'Oi, {{1}}! Tem uma mensagem nova do seu acompanhamento na AP Academia. ' +
      `Toque em *${BOTAO.ver}* ou responda por aqui para receber.`,
    campos: ['nome'],
    exemplos: ['Fernanda'],
    botoes: [BOTAO.ver, BOTAO.pausar],
  },
  relatorio: {
    nome: 'acomp_relatorio_pronto',
    completo: false,
    corpo: 'Oi, {{1}}! O seu {{2}} da avaliação na AP Academia está pronto, em PDF. ' +
      `Toque em *${BOTAO.receber}* ou responda por aqui que eu te envio.`,
    campos: ['nome', 'documento'],
    exemplos: ['Fernanda', 'relatório inicial'],
    botoes: [BOTAO.receber],
  },
  ativacao: {
    nome: 'acomp_ativacao_confirmada',
    completo: false,
    corpo: 'Oi, {{1}}! A equipe da AP Academia confirmou o seu número, e o acompanhamento que você pediu está ativo. ' +
      `Toque em *${BOTAO.comecar}* ou responda por aqui para receber as informações.`,
    campos: ['nome'],
    exemplos: ['Fernanda'],
    botoes: [BOTAO.comecar],
  },
  lembreteEncontro: {
    nome: 'acomp_lembrete_encontro',
    completo: true,
    corpo: 'Oi, {{1}}! Amanhã às {{2}} tem o seu encontro de meta com {{3}}, na {{4}} da AP Academia. ' +
      'A sessão já está reservada, porque também vai ter treino. Se precisar mudar, me conta por aqui.',
    campos: ['nome', 'hora', 'professor', 'atividade'],
    exemplos: ['Fernanda', '18h30', 'Rafael', 'musculação'],
    botoes: [BOTAO.confirmar, BOTAO.mudar],
  },
  conviteEncontro: {
    nome: 'acomp_convite_encontro',
    completo: true,
    corpo: 'Oi, {{1}}! Tá chegando o seu encontro de meta com {{2}}, na AP Academia: uma conversa rápida pra combinar ' +
      'o próximo passo do seu programa. Fica bom {{3}} às {{4}}, na {{5}}? Já reservo a sessão, que dá pra treinar no mesmo horário.',
    campos: ['nome', 'professor', 'dia', 'hora', 'atividade'],
    exemplos: ['Fernanda', 'Rafael', 'quinta, 12/11', '18h30', 'musculação'],
    botoes: [BOTAO.marcar, BOTAO.outroHorario],
  },
  lembreteTestes: {
    nome: 'acomp_lembrete_testes',
    completo: true,
    corpo: 'Oi, {{1}}! Amanhã às {{2}} você faz os testes da sua avaliação com {{3}}, na sala de musculação da AP Academia. ' +
      'Vem com roupa de treino. Se precisar mudar o horário, me conta por aqui.',
    campos: ['nome', 'hora', 'professor'],
    exemplos: ['Fernanda', '18h30', 'Rafael'],
    botoes: [BOTAO.confirmar, BOTAO.mudar],
  },
  reavaliacao: {
    nome: 'acomp_reavaliacao_prevista',
    completo: true,
    corpo: 'Oi, {{1}}! A sua reavaliação na AP Academia tá prevista pra {{2}}, e é nela que a gente vê o que mudou ' +
      'desde a primeira. Quer que eu avise a equipe pra reservar um horário?',
    campos: ['nome', 'data'],
    exemplos: ['Fernanda', '21/11'],
    botoes: [BOTAO.reservar, BOTAO.agoraNao],
  },
  resultado: {
    nome: 'acomp_resultado_reavaliacao',
    completo: true,
    corpo: 'Oi, {{1}}! O resultado da sua reavaliação na AP Academia ficou pronto. ' +
      'No próximo treino, pede pra equipe te mostrar o que mudou e o próximo passo.',
    campos: ['nome'],
    exemplos: ['Fernanda'],
    botoes: [BOTAO.combinado],
  },
};

Object.assign(MODELOS, {
  // À EQUIPE: um aviso abre a janela, e os textos (briefing, agenda, PA,
  // gerência) seguem livres. {{2}} é a primeira linha do que espera.
  avisoEquipe: {
    nome: 'equipe_aviso_novo',
    completo: false,
    corpo: 'Oi, {{1}}! Tem aviso novo da AP Academia pra você: {{2}}. ' +
      `Toque em *${BOTAO.verAvisos}* ou responda por aqui para receber.`,
    campos: ['nome', 'assunto'],
    exemplos: ['Rafael', 'agenda de testes de hoje'],
    botoes: [BOTAO.verAvisos],
  },
  // A quem comprou a avaliação física: a consultora avisa pessoalmente que a
  // mensagem chega por este número e que é preciso tocar para receber o link.
  avaliacao: {
    nome: 'avaliacao_orientacoes',
    completo: false,
    corpo: 'Oi, {{1}}! Aqui é da AP Academia. Tenho {{2}} da sua avaliação física pra te enviar. ' +
      `Toque em *${BOTAO.receberAvaliacao}* ou responda por aqui que eu mando.`,
    campos: ['nome', 'assunto'],
    exemplos: ['Fernanda', 'o questionário e as orientações de preparo'],
    botoes: [BOTAO.receberAvaliacao],
  },
  // A quem JÁ ativou o acompanhamento no número principal: a mudança.
  numeroNovo: {
    nome: 'acomp_numero_novo',
    completo: true,
    corpo: 'Oi, {{1}}! Aqui é a Leia, do acompanhamento da AP Academia. A partir de agora, as mensagens do seu ' +
      'acompanhamento e os seus relatórios chegam por este número. Salva ele nos seus contatos e toca em ' +
      `*${BOTAO.combinado}* pra confirmar. O atendimento da academia continua no número de sempre.`,
    campos: ['nome'],
    exemplos: ['Fernanda'],
    botoes: [BOTAO.combinado, BOTAO.pausar],
  },
});

Object.assign(MODELOS, {
  // O aviso da RÉGUA, no texto do responsável (29/11/2026). Substitui o
  // `acomp_mensagem_do_programa`, que levava só o nome e a Meta classificou
  // como marketing: este diz o pedido da pessoa (a inscrição), com quem, e
  // sobre o quê é a atualização.
  atualizacao: {
    nome: 'acomp_atualizacao_do_programa',
    completo: false,
    cabecalho: 'Acompanhamento de atividades AP',
    corpo: 'Olá, {{1}}, conforme você pediu ao se inscrever no programa de acompanhamento com {{2}}, ' +
      'há uma nova atualização sobre {{3}}. Deseja ver agora?',
    campos: ['nome', 'professor', 'tipo_acomp'],
    exemplos: ['Fernanda', 'Rafael', 'a sua rotina de treinos'],
    botoes: [BOTAO.verAgora, BOTAO.pausar],
  },
});
// Fica na conta da Meta, em análise como marketing: não se usa nem se submete.
MODELOS.aviso.aposentado = true;

Object.assign(MODELOS, {
  // O aviso à EQUIPE, no texto do responsável (29/11/2026). Substitui o
  // `equipe_aviso_novo`, que a Meta classificou como marketing: este é da
  // agenda de trabalho de quem recebe, com a saudação do turno, o dia e o
  // primeiro assunto que espera.
  agendaEquipe: {
    nome: 'equipe_agenda_e_solicitacoes',
    completo: false,
    cabecalho: 'Compromissos da agenda',
    corpo: 'Olá, {{1}}! Tenha {{2}}. Chegou para você na AP Academia, em {{3}}: {{4}}. ' +
      'Deseja ver sua agenda e solicitações?',
    campos: ['nome', 'saudacao', 'dia', 'assunto'],
    exemplos: ['Rafael', 'um ótimo dia de trabalho', 'segunda, 30/11', 'Agenda de testes de hoje'],
    botoes: [BOTAO.verAgenda],
  },
});
MODELOS.avisoEquipe.aposentado = true;

Object.assign(MODELOS, {
  // O INÍCIO do acompanhamento (30/11/2026, pedido do responsável: priorizar
  // relatório, testes, encontros e início). Relatório, testes, encontros,
  // reavaliação e ativação já tinham modelo utility; o início caía no aviso
  // geral da régua, que a Meta classificou como marketing. Escritos pelo
  // padrão do que ela manteve utility: o fato concreto de um serviço que a
  // pessoa contratou, sem chamada para vir, sem elogio, sem ausência.
  //
  // primeira_ida: o programa ficou pronto e a pessoa ainda não foi. O texto
  // da régua ("qual dia fica mais fácil pra você vir?") é convite; o modelo
  // diz só que está pronto e como começa.
  programaPronto: {
    nome: 'acomp_programa_pronto',
    completo: true,
    corpo: 'Oi, {{1}}! O seu programa de treino com {{2}} está pronto na AP Academia. ' +
      'No primeiro treino, é só procurar a equipe, que a gente te orienta.',
    campos: ['nome', 'professor'],
    exemplos: ['Fernanda', 'Rafael'],
    botoes: [BOTAO.combinado],
  },
  // As primeiras semanas (boas-vindas fora da janela, lembrete de agendar e
  // a rotina da adesão): um aviso que diz DE QUE são as orientações, no
  // molde do `avaliacao_orientacoes`, que a Meta manteve utility.
  orientacoesInicio: {
    nome: 'acomp_orientacoes_inicio',
    completo: false,
    corpo: 'Oi, {{1}}! Separei as orientações {{2}} do seu programa com {{3}} na AP Academia. ' +
      `Toque em *${BOTAO.receberAvaliacao}* ou responda por aqui que eu te mando.`,
    campos: ['nome', 'assunto', 'professor'],
    exemplos: ['Fernanda', 'da semana', 'Rafael'],
    botoes: [BOTAO.receberAvaliacao],
  },
});

/** {{2}} do aviso do início, por situação. */
export const ORIENTACAO_DO_INICIO = {
  boas_vindas: 'do começo',
  lembrete_agendamento: 'da semana',
  rotina: 'da semana',
};

/**
 * O modelo do INÍCIO para uma situação, ou null (segue o aviso geral).
 * `primeirasSemanas` é a ficha dizendo que o aluno está nas 3 primeiras
 * semanas (`fase.lembrete_agendamento`): só aí a rotina é "do início". PURA.
 */
export function pedidoDoInicio({ nome, professor, situacao, primeirasSemanas = false }) {
  const n = String(nome ?? '').trim();
  if (!n) return null;
  const prof = String(professor ?? '').trim() || SEM_PROFESSOR;
  if (situacao === 'primeira_ida') return { modelo: MODELOS.programaPronto, campos: [n, prof] };
  if (situacao === 'rotina' && !primeirasSemanas) return null;
  const assunto = ORIENTACAO_DO_INICIO[situacao];
  return assunto ? { modelo: MODELOS.orientacoesInicio, campos: [n, assunto, prof] } : null;
}

const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

/** Os campos do aviso à equipe: o nome, a saudação do turno, o dia (em São Paulo) e o assunto. PURA. */
export function camposDaEquipe({ nome, texto, agora = new Date() }) {
  const sp = new Date(agora.getTime() - 3 * 3_600_000);
  const hora = sp.getUTCHours();
  const saudacao = hora < 12 ? 'um ótimo dia de trabalho' : hora < 18 ? 'uma ótima tarde de trabalho' : 'uma ótima noite de trabalho';
  const dia = `${SEMANA[sp.getUTCDay()]}, ${String(sp.getUTCDate()).padStart(2, '0')}/${String(sp.getUTCMonth() + 1).padStart(2, '0')}`;
  return [String(nome ?? '').trim() || 'equipe', saudacao, dia, assuntoDoAviso(texto)];
}

/** Sem professor na ficha, o programa é "com a equipe da AP". */
export const SEM_PROFESSOR = 'a equipe da AP';

/**
 * {{3}} do aviso da régua: sobre o que é a atualização, por situação. Diz o
 * assunto de verdade — é o que a Meta lê para decidir se é utilidade, e o
 * que o aluno lê antes de tocar.
 */
export const TIPO_DE_ACOMPANHAMENTO = {
  rotina: 'a sua rotina de treinos',
  boas_vindas: 'o início do seu acompanhamento',
  primeira_ida: 'o seu primeiro treino',
  lembrete_agendamento: 'o agendamento dos seus treinos da semana',
  reavaliacao: 'a sua reavaliação',
  resultado_reavaliacao: 'o resultado da sua reavaliação',
  ausencia: 'os seus treinos',
  porta_aberta: 'os seus treinos',
  retorno: 'a sua volta aos treinos',
  sem_agendamento: 'as modalidades do seu programa',
  ciclo_em_risco: 'o seu ciclo de musculação',
  minimo_cumprido: 'o seu ciclo de musculação',
  nao_marca_app: 'o registro dos seus treinos no app',
  treino_novo: 'o seu treino de musculação',
  treino_vencendo: 'o seu treino de musculação',
  ponte: 'uma mensagem de quem acompanha você',
};

Object.assign(MODELOS, {
  // A abertura da RÉGUA desde 02/12/2026 (decisão do responsável): o modelo
  // do relatório da agenda de atividades, criado por ele no painel da Meta e
  // aprovado como utilidade. O que a régua tem a dizer sobre presença, treinos
  // feitos, meta e ausência chega em resposta ao toque em "Ver", como
  // conversa livre na janela de 24 h.
  //
  // O corpo é cópia do que está na Meta (o responsável corrigiu "agernda"
  // em 02/12, e a correção voltou à análise): é o que a pessoa recebe, e é o
  // que fica gravado. O campo é NOMEADO ({{nome}}): o envio manda
  // `parameter_name` (`nomeados`).
  agendaDeAtividades: {
    nome: 'relat_agenda_atividades',
    completo: false,
    corpo: 'Olá, {{1}}\n\nHá novas informações no seu relatório da agenda de atividades na AP Academia.',
    campos: ['nome'],
    nomeados: ['nome'],
    exemplos: ['Mario'],
    botoes: [BOTAO.verRelatorio],
  },
});

/**
 * O gatilho do acompanhamento do aluno no número oficial. PURA.
 *
 *   sem_gatilho  não há modelo a esperar: valem as chaves do `.env`
 *   disparado    já disparou antes, para este mesmo modelo (a marca)
 *   dispara      a Meta mostra o modelo aprovado agora: grava a marca
 *   esperando    ainda não: o aluno segue como estava
 *
 * Disparado, não volta atrás: se a Meta pausar o modelo depois, o número do
 * QR code e o canal não ficam indo e voltando.
 */
export function estadoDoGatilho({ modelo, marca, aprovados }) {
  if (!modelo) return 'sem_gatilho';
  if (marca?.modelo === modelo && marca.em) return 'disparado';
  return aprovados?.has(modelo) ? 'dispara' : 'esperando';
}

Object.assign(MODELOS, {
  // O treino de musculação (02/12/2026): os dois INFORMAM a data, e não
  // convidam — o padrão que a Meta manteve como utilidade. São a mensagem
  // inteira fora da janela; dentro dela vai o texto da trilha, do Prescrev.
  treinoNovo: {
    nome: 'acomp_treino_novo',
    completo: true,
    corpo: 'Oi, {{1}}! O seu treino novo de musculação já está no app e vale até {{2}}. ' +
      'No próximo treino, é só abrir o app e começar por ele.',
    campos: ['nome', 'validade_treino'],
    exemplos: ['Fernanda', '15/12'],
    botoes: [BOTAO.combinado],
  },
  treinoVencendo: {
    nome: 'acomp_treino_vencendo',
    completo: true,
    corpo: 'Oi, {{1}}! O seu treino de musculação atual vale até {{2}}. ' +
      'Depois dessa data, a equipe da AP Academia te apresenta o treino novo.',
    campos: ['nome', 'validade_treino'],
    exemplos: ['Fernanda', '15/12'],
    botoes: [BOTAO.combinado],
  },
  // A entrada pela troca de treino (03/12/2026), a quem AINDA NÃO está no
  // Prescrev: o aviso do treino perto de vencer, e o questionário, que segue
  // no toque. Desde 04/12/2026 a abertura é o modelo `aviso_venc_treino`, que
  // o responsável criou no painel da Meta (UTILITY): o `acomp_troca_treino`,
  // de texto aprovado por ele em 03/12, a Meta aprovou como MARKETING. O
  // corpo abaixo é cópia do que está na conta (o espaço antes de "Para"
  // inclusive): é o que se grava na conversa. Não o edite aqui sem editar lá.
  trocaTreino: {
    nome: 'aviso_venc_treino',
    completo: false,
    corpo: 'Olá, {{1}}\n\nSeu treino aqui na AP Academia vence em {{2}}.\n Para avisar prof. {{3}}, basta clicar no botão.',
    campos: ['nome', 'validade_treino', 'professor'],
    exemplos: ['Julia', '10/12/2026', 'João'],
    botoes: [BOTAO.queroTreinoNovo],
  },
});

/**
 * Os campos da abertura do convite da troca de treino (PURO): o primeiro nome,
 * a validade por extenso (dd/mm/aaaa, como no exemplo aprovado) e o professor
 * — o que responde por aquele treino no Prescrev, senão o do EVO, senão "da
 * musculação" (o modelo diz "prof. {{3}}", e campo vazio a Meta recusa).
 */
export function camposDoConviteDaTroca({ nome, validade, professorDoPrescrev = null, professorDoEvo = null }) {
  const [a, m, d] = String(validade ?? '').slice(0, 10).split('-');
  const data = a && m && d ? `${d}/${m}/${a}` : String(validade ?? '');
  const professor = String(professorDoPrescrev ?? '').trim() || String(professorDoEvo ?? '').trim() || 'da musculação';
  return [nome, data, professor];
}

/**
 * Da lista de modelos da conta: os APROVADOS no idioma, e, entre eles, os que
 * a Meta mantém como UTILIDADE. A categoria é da Meta, e muda sem aviso — na
 * submissão e depois da aprovação —, por isso se lê a cada consulta.
 * @param {Array<{name: string, status: string, category: string, language: string}>} lista
 */
export function aprovadosDaConta(lista, idioma = IDIOMA) {
  const ok = (lista ?? []).filter(m => m.status === 'APPROVED' && m.language === idioma);
  return {
    nomes: new Set(ok.map(m => m.name)),
    utilidade: new Set(ok.filter(m => m.category === 'UTILITY').map(m => m.name)),
  };
}

/**
 * O envio que só sai como UTILIDADE (o convite da troca de treino, decisão do
 * responsável em 03/12/2026): 'sai' com o modelo aprovado e de utilidade;
 * 'outra_categoria' quando a Meta o aprovou em outra (marketing) — espera a
 * decisão do responsável, e não sai; 'esperando' enquanto não há aprovação.
 */
export function estadoSoUtilidade({ nome, nomes, utilidade }) {
  if (utilidade?.has(nome)) return 'sai';
  return nomes?.has(nome) ? 'outra_categoria' : 'esperando';
}

/** O pedido das situações do treino: o modelo com a data. Sem nome ou sem a data, null. */
export function pedidoDoTreino({ nome, situacao, valores }) {
  const n = String(nome ?? '').trim();
  const validade = String(valores?.validade_treino ?? '').trim();
  const modelo = { treino_novo: MODELOS.treinoNovo, treino_vencendo: MODELOS.treinoVencendo }[situacao];
  return modelo && n && validade ? { modelo, campos: [n, validade] } : null;
}

/** O pedido da abertura da régua: o relatório da agenda de atividades. Sem nome, não há aviso. */
export function pedidoDaAgenda({ nome }) {
  const n = String(nome ?? '').trim();
  return n ? { modelo: MODELOS.agendaDeAtividades, campos: [n] } : null;
}

/** O pedido do aviso da régua para uma situação. Sem nome, não há aviso. */
export function pedidoDaAtualizacao({ nome, professor, situacao }) {
  if (!String(nome ?? '').trim()) return null;
  return { modelo: MODELOS.atualizacao, campos: [
    String(nome).trim(), String(professor ?? '').trim() || SEM_PROFESSOR, TIPO_DE_ACOMPANHAMENTO[situacao] ?? 'o seu programa',
  ] };
}

/** O que o aviso da avaliação diz que tem para enviar, por etapa. */
export const ASSUNTO_DA_AVALIACAO = {
  venda: 'o questionário e as orientações de preparo',
  tres_dias: 'o lembrete e as orientações',
  vespera: 'o lembrete e as orientações',
};

/**
 * O assunto do aviso à equipe: a primeira linha do texto que espera, sem
 * marcação nem emoji, curta — a Meta não aceita quebra de linha em campo.
 */
export function assuntoDoAviso(texto) {
  const linha = String(texto ?? '').split('\n').map(l => l.trim()).find(Boolean) ?? '';
  const limpa = linha.replace(/[*_~`]/g, '').replace(/[^\p{L}\p{N}\p{P}\p{Zs}]/gu, '').replace(/\s+/g, ' ').replace(/[.:;,!\s]+$/, '').trim();
  if (limpa.length < 3) return 'mensagem da equipe';
  return limpa.length > 60 ? `${limpa.slice(0, 57).trimEnd()}…` : limpa;
}

/**
 * ENSAIO de 29/11/2026, a pedido do responsável: sete mensagens da própria
 * régua submetidas como modelo, para ver quais a Meta mantém como utilidade.
 * São os textos da semente do Prescrev, com a abertura trocada (o modelo não
 * pode começar com campo). Vão da mais transacional (o ciclo, o registro no
 * app) à de incentivo puro (a primeira semana da adesão).
 *
 * NADA aqui é usado no envio: é só o que foi submetido. O que a Meta
 * aprovar como utility pode virar modelo completo da situação.
 */
export const MODELOS_DA_REGUA = {
  cicloEmRisco: {
    nome: 'regua_ciclo_em_risco', completo: true, botoes: [],
    corpo: 'Oi, {{1}}! O seu treino de musculação foi montado pra {{2}} treinos no ciclo, e ele já passou da metade ' +
      'com {{3}}. Bora encaixar os próximos? Me fala o melhor dia.',
    campos: ['nome', 'minimo_ciclo', 'treinos_ciclo'], exemplos: ['Fernanda', '12', '6'],
  },
  naoMarcaApp: {
    nome: 'regua_nao_marca_app', completo: true, botoes: [],
    corpo: 'Oi, {{1}}! Vi seus treinos de musculação na agenda, mas eles não aparecem como concluídos no app. ' +
      'Marca lá no fim do treino: assim {{2}} acompanha sua evolução e ajusta as cargas.',
    campos: ['nome', 'professor'], exemplos: ['Fernanda', 'Rafael'],
  },
  semAgendamento: {
    nome: 'regua_sem_agendamento', completo: true, botoes: [],
    corpo: 'Oi, {{1}}! Na sua agenda dessas últimas semanas ficou faltando {{2}}. Quer ajuda pra achar um horário que encaixe?',
    campos: ['nome', 'modalidade'], exemplos: ['Fernanda', 'Pilates e Hidroginástica'],
  },
  lembreteAgendamento: {
    nome: 'regua_lembrete_agendamento', completo: true, botoes: [],
    corpo: 'Oi, {{1}}! Já agendou os treinos dessa semana no app? O combinado do seu programa com {{2}} é {{3}}, e com o dia marcado fica mais fácil vir.',
    campos: ['nome', 'professor', 'frequencia'], exemplos: ['Fernanda', 'Rafael', '3 vezes por semana'],
  },
  reconhecer: {
    nome: 'regua_treinos_da_quinzena', completo: true, botoes: [],
    corpo: 'Oi, {{1}}! Foram {{2}} treinos nas últimas duas semanas, que demais! Meta da próxima quinzena: {{3}}, no seu ritmo.',
    campos: ['nome', 'presencas_quinzena', 'meta'], exemplos: ['Fernanda', '4', '5 treinos'],
  },
  ausencia: {
    nome: 'regua_pausa_nos_treinos', completo: true, botoes: [],
    corpo: 'Oi, {{1}}, tudo bem? Percebi uma pausa nos seus treinos e pedi pra {{2}} falar com você pra gente combinar os próximos.',
    campos: ['nome', 'professor'], exemplos: ['Fernanda', 'Rafael'],
  },
  primeiraSemana: {
    nome: 'regua_primeira_semana', completo: true, botoes: [],
    corpo: 'Oi, {{1}}! Começa a primeira semana do seu programa novo, e tudo ainda é novidade. ' +
      'Vem no seu ritmo: a equipe tá aqui pra te ajudar em cada treino.',
    campos: ['nome'], exemplos: ['Fernanda'],
  },
};

/**
 * Segunda rodada do ensaio (29/11/2026). Dos sete acima, cinco viraram
 * marketing — os que terminam chamando a pessoa a vir, agendar ou bater
 * meta. Estes três são os MESMOS fatos de três deles, sem o convite: se
 * ficarem utility, a linha da Meta é o convite, e não o assunto.
 */
Object.assign(MODELOS_DA_REGUA, {
  cicloSemConvite: {
    nome: 'regua_ciclo_andamento', completo: true, botoes: [],
    corpo: 'Oi, {{1}}! O seu treino de musculação foi montado pra {{2}} treinos no ciclo, e você já fez {{3}}. ' +
      'O ciclo já passou da metade.',
    campos: ['nome', 'minimo_ciclo', 'treinos_ciclo'], exemplos: ['Fernanda', '12', '6'],
  },
  quinzenaSemMeta: {
    nome: 'regua_quinzena_registrada', completo: true, botoes: [],
    corpo: 'Oi, {{1}}! Foram {{2}} treinos nas últimas duas semanas, que demais! ' +
      'Essa constância no seu programa com {{3}} é o que mais pesa no resultado.',
    campos: ['nome', 'presencas_quinzena', 'professor'], exemplos: ['Fernanda', '4', 'Rafael'],
  },
  pausaSemConvite: {
    nome: 'regua_pausa_avisada', completo: true, botoes: [],
    corpo: 'Oi, {{1}}, tudo bem? Percebi uma pausa nos seus treinos e avisei {{2}}, que acompanha você na academia.',
    campos: ['nome', 'professor'], exemplos: ['Fernanda', 'Rafael'],
  },
});

const POR_NOME = new Map(Object.values(MODELOS).map(m => [m.nome, m]));
export const modeloPeloNome = (nome) => POR_NOME.get(nome) ?? null;

/** O corpo de um modelo com os campos preenchidos — é o que fica gravado como a mensagem enviada. */
export function textoDoModelo(modelo, campos = []) {
  return modelo.corpo.replace(/\{\{(\d+)\}\}/g, (_, n) => String(campos[Number(n) - 1] ?? ''));
}

/**
 * O que a Meta recusa no texto de um modelo. PURA; devolve a lista de
 * problemas (vazia = pode submeter).
 */
export function problemasDoModelo(m) {
  const p = [];
  if (!/^[a-z0-9_]{1,512}$/.test(m.nome)) p.push('nome: só minúsculas, dígitos e sublinhado');
  const corpo = m.corpo.trim();
  if (corpo.length > 1024) p.push('corpo com mais de 1024 caracteres');
  if (/^\{\{\d+\}\}/.test(corpo) || /\{\{\d+\}\}$/.test(corpo)) p.push('o corpo começa ou termina com campo');
  if (/\{\{\d+\}\}\s*\{\{\d+\}\}/.test(corpo)) p.push('dois campos colados');
  const usados = [...new Set((corpo.match(/\{\{\d+\}\}/g) ?? []).map(c => Number(c.slice(2, -2))))].sort((a, b) => a - b);
  if (usados.some((n, i) => n !== i + 1)) p.push('os campos não estão em sequência a partir de {{1}}');
  if (usados.length !== m.campos.length) p.push(`o corpo tem ${usados.length} campo(s) e o catálogo nomeia ${m.campos.length}`);
  if (m.exemplos.length !== m.campos.length) p.push('falta exemplo de algum campo');
  // A Meta recusa modelo com campo demais para pouco texto.
  const palavras = corpo.replace(/\{\{\d+\}\}/g, '').split(/\s+/).filter(Boolean).length;
  if (usados.length && palavras < usados.length * 3) p.push('campos demais para o tamanho do texto');
  if (m.cabecalho && (m.cabecalho.length > 60 || /\{\{/.test(m.cabecalho))) p.push('cabeçalho com mais de 60 caracteres ou com campo');
  if ((m.botoes ?? []).length > 3) p.push('mais de 3 botões');
  for (const b of m.botoes ?? []) if (b.length > 25) p.push(`botão "${b}" passa de 25 caracteres`);
  if (/\n{3,}/.test(corpo) || / {4,}/.test(corpo)) p.push('linhas em branco ou espaços demais');
  return p;
}

/** A janela está aberta? `ultimaEntrada` é o instante da última mensagem da pessoa NESTE número. */
export function janelaAberta(ultimaEntrada, agora = new Date()) {
  if (!ultimaEntrada) return false;
  const idade = agora.getTime() - new Date(ultimaEntrada).getTime();
  return idade >= 0 && idade < JANELA_MS - FOLGA_DA_JANELA_MS;
}

/**
 * O instante da última mensagem da pessoa, pela hora em que ela ESCREVEU. PURA.
 * A Meta pode entregar o aviso com mais de 24 h de atraso (01/12/2026), e a
 * janela dela conta da hora da mensagem, não da chegada. Reação não conta:
 * na dúvida, sai o modelo.
 */
export function horaDaUltimaEntrada(linhas) {
  let ultima = null;
  for (const l of linhas ?? []) {
    if (l.content_type === 'reaction') continue;
    const em = Date.parse(l.metadata?.enviada_em ?? l.created_at);
    if (Number.isFinite(em) && (ultima === null || em > ultima)) ultima = em;
  }
  return ultima === null ? null : new Date(ultima).toISOString();
}

/**
 * O prazo de um encaminhamento venceu: anda, ou a pessoa ainda não recebeu? PURA.
 *
 *   andar      o prazo valeu ('sem_resposta'), ou a mensagem não chegou nem
 *              depois da suspensão ('nao_entregue')
 *   recontar   foi entregue depois do envio (retido): conta da entrega
 *   suspender  não chegou: dá mais um prazo, uma vez só
 *
 * @param {{msg: object|null, prazoDaEntrega: Date|null, jaSuspenso: boolean, agora: Date}} p
 */
export function destinoDoPrazo({ msg, prazoDaEntrega, jaSuspenso, agora }) {
  const naoChegou = !!msg && (msg.status === 'failed' || String(msg.evolution_msg_id ?? '').startsWith('retido:'));
  if (naoChegou) return jaSuspenso ? { acao: 'andar', porque: 'nao_entregue' } : { acao: 'suspender' };
  if (prazoDaEntrega && prazoDaEntrega > agora) return { acao: 'recontar' };
  return { acao: 'andar', porque: 'sem_resposta' };
}

/**
 * Como este envio sai pelo número oficial. PURA.
 *
 *   livre    a janela está aberta: o texto vai como está
 *   modelo   o modelo completo, aprovado: ele é a mensagem
 *   aviso    um modelo de aviso, e o conteúdo fica retido até a pessoa tocar
 *   null     não há modelo aprovado para abrir a conversa: o envio espera
 *
 * @param {object} p
 * @param {boolean} p.aberta
 * @param {{modelo: object, campos: string[]}|null} p.pedido - O modelo que o chamador propõe.
 * @param {Set<string>} p.aprovados - Nomes dos modelos aprovados na conta.
 * @param {string|null} p.nome - Primeiro nome, para o aviso.
 */
export function formaDoEnvio({ aberta, pedido, aprovados, nome }) {
  if (aberta) return { forma: 'livre' };
  if (pedido?.modelo && aprovados.has(pedido.modelo.nome) && pedido.campos.every(c => String(c ?? '').trim())) {
    return { forma: pedido.modelo.completo ? 'modelo' : 'aviso', modelo: pedido.modelo, campos: pedido.campos.map(String) };
  }
  // Sem modelo próprio aprovado, o aviso da régua serve a qualquer conteúdo
  // do acompanhamento ("atualização sobre o seu programa").
  const geral = pedidoDaAtualizacao({ nome, professor: null, situacao: null });
  if (geral && aprovados.has(MODELOS.atualizacao.nome)) return { forma: 'aviso', modelo: geral.modelo, campos: geral.campos };
  return { forma: null };
}

/** O retido de um número ainda vale? */
export function retidoVale(retido, agora = new Date()) {
  return !!retido && agora.getTime() - Date.parse(retido.em) < VALIDADE_DO_RETIDO_MS;
}

/** O toque num botão de confirmação de compromisso não pede resposta da Leia. */
export function ehToqueQueSoConfirma(texto) {
  const t = String(texto ?? '').trim().toLowerCase();
  return [BOTAO.confirmar, BOTAO.combinado, BOTAO.agoraNao].some(b => b.toLowerCase() === t);
}

/** O toque que só pede o conteúdo retido. */
export function ehToqueDeLiberar(texto) {
  const t = String(texto ?? '').trim().toLowerCase();
  return [BOTAO.ver, BOTAO.verRelatorio, BOTAO.verAgora, BOTAO.verAgenda, BOTAO.receber, BOTAO.comecar, BOTAO.verAvisos, BOTAO.receberAvaliacao, BOTAO.queroTreinoNovo].some(b => b.toLowerCase() === t);
}

/**
 * Quem recebeu aviso da avaliação pelo número oficial e escreveu de volta vai
 * à consultora (PURO)? Até 01/12/2026 recebia o aviso fixo "chama no número
 * principal", e uma pergunta de verdade ("Precisa responder hj?") ficava sem
 * resposta. Não vai: o toque num botão, nem a resposta que só pediu o que
 * estava retido ("Oi, pode mandar") — a não ser que pergunte algo.
 */
export function avaliacaoVaiAConsultora({ texto, liberouAgora = false, avisoRecente = false, conversaHumana = false }) {
  if (!avisoRecente || conversaHumana) return false;
  const t = String(texto ?? '').trim();
  if (!t || ehToqueDeLiberar(t) || ehToqueQueSoConfirma(t) || ehSaudacao(t) || /^recebi\b/i.test(t)) return false;
  if (liberouAgora && !t.includes('?')) return false;
  return true;
}

/**
 * Só um cumprimento ("Oi", "Olá!", "Bom dia 😊") — PURO. O cartão do balcão
 * (01/12/2026) pede ao aluno que salve o número e mande um "Oi": isso não é
 * pergunta para a consultora, é o número sendo salvo.
 */
export function ehSaudacao(texto) {
  const t = String(texto ?? '').trim().toLowerCase()
    .replace(/[\s!.,;~]+/g, ' ').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').trim();
  return /^(oi+e?|ol[aá]|opa|e a[ií]|bom dia|boa tarde|boa noite)( (tudo bem|td bem|tudo bom))?( (oi+|ol[aá]))?$/.test(t)
    || /^(oi+|ol[aá]) (bom dia|boa tarde|boa noite)$/.test(t);
}

/** Por quanto tempo depois do aviso da avaliação a resposta ainda é sobre ele. */
export const JANELA_DA_AVALIACAO_MS = 7 * 86_400_000;

/**
 * O número como o WhatsApp o conhece pode vir sem o nono dígito; a inscrição
 * guarda como chegou da primeira vez. As duas grafias de um celular do
 * Brasil, para procurar pelas duas.
 */
export function grafiasDoNumero(phone) {
  const d = String(phone ?? '').replace(/\D/g, '');
  const m = /^55(\d{2})(9?)(\d{8})$/.exec(d);
  if (!m) return [d];
  return [`55${m[1]}9${m[3]}`, `55${m[1]}${m[3]}`];
}
