/**
 * src/config.js
 * Carrega e valida variáveis de ambiente.
 */
import 'dotenv/config';

function env(key, fallback = '') {
  return process.env[key] ?? fallback;
}

export const config = {
  port: parseInt(env('PORT', '3100'), 10),

  // Evolution API (WhatsApp)
  evolution: {
    url: env('EVOLUTION_API_URL', 'http://evolution:8080'),
    apiKey: env('EVOLUTION_API_KEY', ''),
    instance: env('EVOLUTION_INSTANCE', 'apacademia'),

    // Instância do NÚMERO ALTERNATIVO — o das pesquisas. Vazio = não existe,
    // e é o padrão: nada do que depende dele inicia.
    //
    // É outra instância na mesma Evolution, com outro chip. Trocar o chip
    // (número banido, por exemplo) pede outro NOME aqui: a rampa de
    // aquecimento é contada por instância, e um número novo começa do zero.
    instanciaAlt: env('EVOLUTION_INSTANCE_ALT', '').trim(),
  },

  // API OFICIAL do WhatsApp (Cloud API, direto com a Meta) — ENSAIO de
  // 27/11/2026, primeiro passo da Fase 4 do PLANO_API_OFICIAL.md. Tudo vazio
  // é o padrão, e com tudo vazio nada muda: o script `npm run oficial` recusa
  // o envio e `/webhook/meta` recusa toda requisição. O atendimento não lê
  // nada daqui.
  whatsappOficial: {
    // Token de acesso. O da tela "Configuração da API" vale ~24 h; o
    // permanente é de um usuário do sistema, no portfólio empresarial.
    token: env('WA_OFICIAL_TOKEN', '').trim(),
    // "Identificação do número de telefone" — o id, e não o número.
    // Só os dígitos, nos dois ids: copiados da tela da Meta eles trazem um
    // caractere invisível de direção de texto (U+2069) no fim, que o `trim`
    // não tira, e a Meta responde "Object with ID … does not exist".
    numeroId: env('WA_OFICIAL_PHONE_ID', '').replace(/\D/g, ''),
    // "Identificação da conta do WhatsApp Business". Só para listar modelos.
    contaId: env('WA_OFICIAL_WABA_ID', '').replace(/\D/g, ''),
    // A versão que aparece no `curl` de exemplo da tela da Meta.
    // Em minúscula: com "V25.0" a Meta não reconhece a versão e lê o resto
    // do endereço como caminho ("Unknown path components", erro 2500).
    versao: env('WA_OFICIAL_GRAPH_VERSAO', 'v23.0').trim().toLowerCase(),
    graphUrl: env('WA_OFICIAL_GRAPH_URL', 'https://graph.facebook.com').trim().replace(/\/+$/, ''),

    // RECEBIMENTO (`routes/webhook-meta.js`). O token de verificação é uma
    // frase nossa, digitada igual na tela de webhook da Meta. O segredo do
    // app (Configurações do app → Básico) assina cada aviso; sem ele a rota
    // recusa tudo.
    // O informativo do número novo à equipe (`informativo-equipe.js`): uma
    // vez a cada um, dentro do horário de trabalho. Nasce DESLIGADO.
    informativo: env('WA_OFICIAL_INFORMATIVO', 'false') === 'true',

    verifyToken: env('WA_OFICIAL_VERIFY_TOKEN', '').trim(),
    appSecret: env('WA_OFICIAL_APP_SECRET', '').trim(),
  },

  whatsapp: {
    // O número de atendimento, como se escreve para uma pessoa. O número
    // alternativo não atende ninguém: quem escreve para ele é apontado para
    // este, e é ele que a mensagem de abertura cita para a pessoa conferir
    // que a pesquisa é mesmo da academia.
    numeroPrincipal: env('WHATSAPP_NUMERO_PRINCIPAL', '11 94071-5006'),
    // O segundo número, o da API oficial: é por ele que o acompanhamento
    // fala com o aluno quando ACOMPANHAMENTO_CANAL=oficial, e é o que vai no
    // QR code do relatório do Prescrev.
    numeroAcompanhamento: env('WHATSAPP_NUMERO_ACOMPANHAMENTO', '11 98222-6548'),

    // Intervalo (min) do vigia da sessão. 0 desliga.
    //
    // O container pode estar de pé e a Evolution responder 200 com a sessão
    // morta — foi o que aconteceu em 28/08/2026, e ficou 2h30 sem ninguém
    // notar, com a ENTRADA parada junto. Dois minutos é barato: uma
    // chamada local a cada sondagem, sem token nenhum.
    monitorMinutos: parseInt(env('WHATSAPP_MONITOR_MINUTOS', '2'), 10),
  },

  // Regulagem de envio do NÚMERO — o teto e o ritmo que valem para todo
  // mundo, acima dos tetos de cada subsistema.
  //
  // Existe porque em 31/08/2026 a Meta restringiu a conta por disparo
  // automático. A causa não foi um subsistema: foi a SOMA de três, cada um
  // com o seu próprio teto e nenhum sabendo do outro — campanha (40/dia),
  // régua de silêncio (15 por varredura, de hora em hora) e follow-up de
  // venda (sem teto). Mais de cem aberturas de conversa por dia saindo de
  // um número Baileys, e a rajada das 9h por cima.
  envio: {
    // Teto de conversas NOVAS por dia, para o número inteiro. Conta
    // follow-up e tudo que sai pela fila; resposta a mensagem recebida não
    // entra (a própria Meta libera responder). 0 desliga o teto.
    //
    // 30 é o valor de recomeço depois de uma restrição, não o valor de
    // regime. A conta vinha operando acima de 100. Suba devagar — uma
    // semana em 30, e só então 40, 50 — e olhando `crm_supressoes`: o que
    // derruba número é a soma de volume com gente marcando spam.
    tetoDiario: parseInt(env('ENVIO_TETO_DIARIO', '30'), 10),

    // O RECOMEÇO depois de uma restrição (`recomeco.js`): o teto de cada dia
    // contado do dia em que o número volta, um valor por dia. Enquanto ele
    // está fora, o teto é zero; depois do último degrau vale o teto de
    // regime acima, e o degrau nunca passa dele. Vazio desliga a rampa.
    //
    // Existe desde 16/11/2026, a segunda restrição em três dias: o número
    // voltou num domingo, a segunda-feira correu no teto de regime (38) e
    // ele caiu de novo às 17h57. Baixar o teto depois de uma restrição
    // dependia de alguém lembrar de editar o `.env`. Agora a queda fica
    // gravada e a rampa entra sozinha.
    //
    // Os três zeros são três dias sem follow-up: o dia da volta e os dois
    // seguintes. Vale para o follow-up e a fila (campanha). O acompanhamento
    // e os avisos da avaliação saem desde a reconexão (decisão de
    // 16/11/2026): só esperam enquanto o número está fora do ar, e o
    // acompanhamento segue no teto de regime sem gastar o degrau. Mensagem
    // à equipe e resposta a quem escreveu não entram.
    recomecoRampa: env('ENVIO_RECOMECO_RAMPA', '0,0,0,5,10,15,20,25')
      .split(',').map(v => v.trim()).filter(v => v !== '').map(Number)
      .filter(v => Number.isFinite(v) && v >= 0).map(Math.floor),

    // Intervalo MÉDIO entre dois envios automáticos, em segundos. O valor
    // real de cada intervalo sai com ±40% de folga aleatória — cadência de
    // relógio é o que denuncia robô, e 1 mensagem por segundo cravada era
    // o que a fila fazia.
    espacamentoSeg: parseInt(env('ENVIO_ESPACAMENTO_SEG', '75'), 10),

    // A PISTA do número (`lib/pista-envio.js`): todo envio, de qualquer
    // origem, sai um de cada vez por ela. Vale inclusive para a resposta a
    // quem escreveu, que não entra no teto diário nem no espaçamento acima.
    //
    // Existe desde 15/11/2026: na reconexão de 14/11 o WhatsApp entregou
    // 104 mensagens represadas e a Leia respondeu 23 conversas em 36 s. Em
    // 30 dias de operação normal o máximo tinha sido 6 respostas num minuto
    // — é daí que sai o teto. O piso é curto porque o "digitando" (até 15 s,
    // já serializado) é o que espaça de verdade. 0 desliga cada um.
    pistaIntervaloSeg: parseFloat(env('ENVIO_PISTA_INTERVALO_SEG', '4')),
    pistaMaxPorMinuto: parseInt(env('ENVIO_PISTA_MAX_POR_MINUTO', '6'), 10),

    // O PORTÃO DAS ABERTURAS (`evolution.js`): intervalo médio, em segundos,
    // entre duas conversas que a MÁQUINA inicia, de qualquer origem —
    // follow-up, avisos da avaliação, acompanhamento, fila. Sai com ±40%
    // (75 → de 45 a 105 s), contado do fim do envio anterior. Resposta a
    // quem escreveu e consultor não passam por ele. 0 desliga.
    //
    // Desde 16/11/2026: cada caminho espaçava só os seus (20 a 40 s nos
    // avisos e no acompanhamento), e juntos saíam a até 6 por minuto.
    aberturaIntervaloSeg: parseFloat(env('ENVIO_ABERTURA_INTERVALO_SEG', '75')),

    // Confere no WhatsApp se o número existe antes de gerar e enviar.
    //
    // Duas coisas de uma vez: número morto é sinal pesado no detector de
    // spam (uma lista fria de inativos de 2024–2025 vem cheia deles), e a
    // checagem acontece ANTES da chamada ao modelo, que é onde o dinheiro
    // é gasto. Uma chamada local à Evolution por envio.
    conferirExistencia: env('ENVIO_CONFERIR_EXISTENCIA', 'true') !== 'false',

    // Tempo de "digitando" antes de cada mensagem sair, em ms. Proporcional
    // ao tamanho do texto, entre o piso e o teto. Toda mensagem saía com
    // zero — ninguém escreve três linhas instantaneamente.
    digitacaoMinMs: parseInt(env('ENVIO_DIGITACAO_MIN_MS', '1200'), 10),
    digitacaoMaxMs: parseInt(env('ENVIO_DIGITACAO_MAX_MS', '15000'), 10),
    digitacaoMsPorChar: parseInt(env('ENVIO_DIGITACAO_MS_POR_CHAR', '45'), 10),
  },

  // Regulagem do NÚMERO ALTERNATIVO — teto e ritmo próprios, à parte dos
  // do número principal. Um não consome o do outro: são contas diferentes
  // para a Meta, e o que sai por lá fica em `wa_alt_mensagens`, não em
  // `wa_messages`.
  //
  // Pode mais que o principal porque o risco é outro: se cair, a academia
  // perde a pesquisa, não o atendimento. Mas número NOVO é o que a Meta
  // derruba mais fácil — ninguém o tem salvo, e ele não tem histórico. Por
  // isso o teto cheio só vale depois da rampa.
  envioAlt: {
    // Teto de pessoas ABORDADAS por dia (a mensagem de abertura). O link
    // que vai depois, na conversa já aberta, não conta. O código corta em
    // 150, seja o que for escrito aqui (`TETO_MAXIMO`, pesquisa-regras.js).
    tetoDiario: parseInt(env('ENVIO_ALT_TETO_DIARIO', '80'), 10),

    // Teto dos primeiros dias de uso da instância, um valor por dia; depois
    // do último vale o teto cheio. Vazio desliga a rampa.
    rampa: env('ENVIO_ALT_RAMPA', '25,40,60')
      .split(',').map(v => parseInt(v, 10)).filter(v => Number.isFinite(v) && v >= 0),

    // Piso entre duas aberturas, em minutos, na hora de espalhar o dia. O
    // principal usa 8. A pista da fila ainda segura 60% disto entre duas
    // aberturas, aconteça o que acontecer — é o que impede o acumulado de
    // uma queda sair em rajada na reconexão.
    intervaloMinimoMin: parseFloat(env('ENVIO_ALT_INTERVALO_MIN', '4')),

    // Com um máximo acima do piso, o intervalo entre duas aberturas é
    // SORTEADO entre os dois, uniforme, desde a abertura da janela até o
    // fim dela ou o teto do dia — em vez de o teto ser espalhado pelo dia.
    // Quem manda no volume passa a ser o intervalo: 3–5 min dá ~15 por hora
    // e enche o teto de 150 num dia útil. 0 desliga (espalha, como antes).
    //
    // Pedido do responsável em 15/10/2026, depois da restrição de 14/10, com
    // a faixa de 3–5 min. Naquela manhã as aberturas saíram a cada 2,2–3,3
    // min (~22 por hora); no primeiro dia, que passou, a ~9 por hora.
    intervaloMaximoMin: parseFloat(env('ENVIO_ALT_INTERVALO_MAX', '0')),

    // Intervalo médio entre dois envios quaisquer da pista (±40%), em
    // segundos. Vale para o link, que é a segunda mensagem de uma conversa.
    espacamentoSeg: parseInt(env('ENVIO_ALT_ESPACAMENTO_SEG', '45'), 10),

    // Quanto a RESPOSTA a quem escreveu — o link do "sim", o esclarecimento,
    // o agradecimento — leva para sair, sorteado entre os dois, em segundos.
    // Inclui o "digitando". Pedido do responsável em 15/10/2026.
    respostaMinSeg: parseFloat(env('ENVIO_ALT_RESPOSTA_MIN_SEG', '10')),
    respostaMaxSeg: parseFloat(env('ENVIO_ALT_RESPOSTA_MAX_SEG', '20')),
  },

  // Fila de saída (`wa_message_queue`) — campanha e apps irmãos.
  fila: {
    // Quantas mensagens por ciclo. Era 10, a 1 por segundo: dez disparos
    // em dez segundos, e o poll voltava cinco segundos depois. ~40 por
    // minuto sustentado, que é perfil de disparo em massa.
    lote: parseInt(env('FILA_LOTE', '3'), 10),

    // A fila respeita a janela de contato (seg–sex 9h–20h30, sáb 9h–13h,
    // domingo nunca)? O que estiver vencido fora da janela é REAGENDADO
    // para a próxima abertura, não descartado.
    //
    // Isto não existia: um lote enfileirado às 2h saía às 2h. Vale
    // inclusive para os apps irmãos — cobrança e NFS-e também são
    // mensagem de WhatsApp para a Meta, e o número é o mesmo.
    respeitaJanela: env('FILA_RESPEITA_JANELA', 'true') !== 'false',

    // Quanto tempo a fila se cala depois de bater o teto diário, em
    // minutos. Sem isso ela refaria a contagem a cada poll de 5s até a
    // meia-noite.
    pausaTetoMin: parseInt(env('FILA_PAUSA_TETO_MIN', '20'), 10),

    // Quanto uma ABERTURA de campanha pode atrasar e ainda sair, em
    // minutos. Passou disso ela não sai mais: volta para a campanha, que a
    // reagenda espalhada pelo resto do dia. 0 desliga.
    //
    // Atraso é acúmulo — sessão que caiu, teto batido, a noite —, e acúmulo
    // que sai de uma vez é rajada. A folga de 45 min na abertura da janela
    // (31/08) desmancha o monte do mesmo segundo, mas não um monte grande:
    // em 14/10/2026 as 56 aberturas que sobraram de um dia saíram na manhã
    // seguinte uma a cada ~2,8 min, e o número alternativo foi restringido
    // na 26ª. Link e resposta não entram: são conversa que já existe.
    atrasoMaximoAberturaMin: parseInt(env('FILA_ATRASO_MAXIMO_ABERTURA_MIN', '20'), 10),
  },

  // Anthropic (Claude) — cérebro do agente
  anthropic: {
    apiKey: env('ANTHROPIC_API_KEY', ''),
  },

  // Supabase — projeto dedicado ao APAC-IA SALES, separado do AQUAP.
  // Nenhuma tabela wa_* referencia tabela do AQUAP: o vínculo com aluno é
  // wa_contacts.evo_member_id, que aponta para a API do EVO.
  //
  // SEM valor padrão de propósito. Um default aqui já apontou para um projeto
  // que depois foi deletado, e o sintoma disso é confuso — melhor falhar no
  // boot dizendo que a variável falta.
  supabase: {
    url: env('SUPABASE_URL', ''),
    serviceRoleKey: env('SUPABASE_SERVICE_ROLE_KEY', ''),
  },

  // EVO / W12
  evo: {
    dns: env('EVO_API_DNS', 'APACADEMIA'),
    token: env('EVO_API_TOKEN', ''),
    baseUrl: 'https://evo-integracao-api.w12app.com.br',

    // Hosts aceitos no `ApiCallback` que vem dentro do webhook do EVO.
    //
    // Precisa ser lista, e não o host de `baseUrl`: o EVO **chama de volta
    // por outro domínio**. Nós consultamos `evo-integracao-api`, e o
    // webhook manda `evo-integracao` (sem o "-api"). Comparar com o
    // `baseUrl` fazia a guarda anti-SSRF rejeitar TODO callback legítimo —
    // e o sintoma era mudo: a venda chegava, o detalhe nunca era buscado, e
    // o lead simplesmente não fechava como ganho.
    //
    // Continua sendo allowlist, e de propósito não vem do .env: seguir URL
    // arbitrária vinda de webhook é SSRF, e este processo alcança a rede
    // interna do Docker. Ampliar isto é decisão de código, revisada.
    callbackHosts: [
      'evo-integracao-api.w12app.com.br',
      'evo-integracao.w12app.com.br',
    ],

    // Filial. 1 = AP ACADEMIA - PIRITUBA, confirmado em /api/v1/prospects.
    idBranch: parseInt(env('EVO_ID_BRANCH', '1'), 10),

    // Teto de chamadas por minuto à API do EVO, para a conta inteira.
    //
    // O EVO tem DUAS cotas. A de rajada (5 por segundo) é a que o 429
    // anuncia primeiro, e o espaçamento de 250ms em `evo-client` cuida
    // dela. Esta é a outra, que só aparece em laço sustentado: "The request
    // limit of 40 requests per minute has been reached". 32 é 80% de 40 —
    // a mesma folga que 4/s tem sob 5/s.
    chamadasPorMinuto: parseInt(env('EVO_CHAMADAS_POR_MINUTO', '32'), 10),

    // Como o lead vindo da Leia aparece no relatório de origem do EVO.
    // O campo é usado de verdade na conta (INDICAÇÃO, WEBSITE / GOOGLE,
    // INSTAGRAN...), então vale entrar com um valor próprio em vez de cair
    // no "-NÃO INFORMADO", que hoje é 42% dos cadastros.
    canalMarketing: env('EVO_CANAL_MARKETING', 'WHATSAPP / LEIA'),

    // Guarda de ensaio: com true, nenhuma escrita sai daqui — cadastro de
    // prospect, agendamento e venda só são registrados no log e devolvem
    // { dryRun: true }. Serve para percorrer o fluxo do painel inteiro sem
    // sujar o sistema de produção da academia. Leitura continua real.
    dryRun: env('EVO_DRY_RUN', 'false') === 'true',

    // Depois de quantos meses sem contrato um ex-aluno volta a ser lead.
    //
    // O EVO não faz esse caminho de volta: uma vez `member`, sempre `member`,
    // mesmo sem contrato desde 2021. Como a academia trata quem sumiu há mais
    // de 3 meses como oportunidade nova — e é assim que o painel opera —,
    // quem passa deste prazo volta a receber o fluxo de lead, incluindo aula
    // experimental.
    mesesReativacao: parseInt(env('EVO_MESES_REATIVACAO', '3'), 10),

    // Por quantas horas vale a resposta "este telefone não é aluno".
    //
    // A varredura de silêncio pergunta isso ao EVO para cada candidato, de
    // hora em hora. Como quase nenhum lead é aluno, é a mesma pergunta com
    // a mesma resposta: ~840 requisições por dia em 12/09/2026, quando o
    // levantamento foi feito.
    //
    // 24h é seguro porque a resposta só muda num sentido — virar aluno —, e
    // esse é um FATO que chega por outros dois caminhos em tempo real: os
    // webhooks `CreateMember`/`NewSale` e o poller de conversão. O cache
    // atrasa, no pior caso, uma reclassificação que já teria acontecido.
    //
    // 0 desliga o cache e volta a perguntar toda vez.
    membroChecagemHoras: parseInt(env('EVO_MEMBRO_CHECAGEM_HORAS', '24'), 10),

    // Intervalo do worker que reconcilia o funil com o EVO. Existe porque
    // o EVO não emite evento de mudança de prospect: sem esta varredura,
    // o que o consultor faz dentro do EVO não chega ao painel.
    // 0 desliga.
    syncMinutos: parseInt(env('EVO_SYNC_MINUTOS', '15'), 10),
  },

  // Campanha ativa de vendas.
  //
  // Aqui a academia é quem começa a conversa, com gente da base do EVO que
  // nunca falou com a Leia. Isso inverte o risco: disparo ativo por
  // WhatsApp não-oficial é o padrão que mais gera bloqueio de número, e o
  // número é um só — o principal da academia.
  //
  // Por isso os dois interruptores abaixo nascem no modo seguro. Ligar a
  // campanha é uma decisão consciente, não um efeito colateral de deploy.
  campanha: {
    // Chave geral. Com false, o worker nem inicia.
    habilitada: env('CAMPANHA_HABILITADA', 'false') === 'true',

    // Ensaio: gera o texto de cada mensagem e grava no alvo, mas NÃO
    // enfileira nada. Serve para ler o que sairia e conferir a distribuição
    // dos horários antes de qualquer coisa chegar a um cliente. Mesmo
    // espírito do EVO_DRY_RUN.
    dryRun: env('CAMPANHA_DRY_RUN', 'true') === 'true',

    // Intervalo do worker que agenda os disparos do dia. 0 desliga.
    minutos: parseInt(env('CAMPANHA_MINUTOS', '10'), 10),

    // Carência entre campanhas, em dias, para quem recebeu e não respondeu.
    //
    // Não responder não é recusa — quem recusa entra em `crm_supressoes`, e
    // isso é permanente. É outra coisa: a pessoa viu e não quis agora, e
    // insistir cedo demais transforma oferta em incômodo. A carência deixa
    // ela voltar a ser público, só que não na semana seguinte.
    //
    // 0 desliga (todo mundo volta a ser elegível assim que a campanha
    // anterior encerra).
    carenciaDias: parseInt(env('CAMPANHA_CARENCIA_DIAS', '30'), 10),

    // O limiar da guarda de supressão da PESQUISA, por patamar de contatos
    // avaliados: "a partir de N:percentual", separados por vírgula. Na
    // campanha de venda vale o `limiar_supressao` dela.
    //
    // Um limiar só, de 3%, em amostra pequena é falso positivo: 1 SAIR em
    // 20 já passava. Decisão do responsável em 15/10/2026: 10% no começo, 8%
    // ao acumular 100, 5% a partir de 150. O mínimo para avaliar continua
    // sendo o `minimo_para_avaliar` da campanha (20). Vazio volta ao limiar
    // da campanha.
    guardaPesquisa: env('CAMPANHA_GUARDA_PESQUISA', '0:10,100:8,150:5')
      .split(',').map(p => p.split(':').map(Number))
      .filter(([n, pct]) => Number.isFinite(n) && n >= 0 && Number.isFinite(pct) && pct > 0)
      .map(([aPartirDe, pct]) => ({ aPartirDe, limiar: pct / 100 }))
      .sort((a, b) => a.aPartirDe - b.aPartirDe),
  },

  // Acompanhamento dos alunos avaliados no Prescrev (PLANO_ACOMPANHAMENTO.md,
  // no repositório do Prescrev). O Prescrev publica a ficha de cada aluno e
  // os modelos; a régua roda aqui.
  //
  // Até a A5c (09/10/2026) a régua só rodava em ENSAIO: decidia e gravava,
  // todo dia, o que sairia para cada aluno e por quê, sem enviar. Desde a
  // A5c, DRY_RUN=false é o envio real (`envio.js`): a régua manda a quem
  // tem inscrição ativa, até o sub-teto do dia. O uso real começou em
  // 29/10/2026, por decisão do responsável (PLANO_ACOMPANHAMENTO.md).
  acompanhamento: {
    // Chave geral do worker diário. Com false ele nem inicia; o painel
    // ainda roda o ensaio à mão (Acompanhamento → "Rodar o ensaio de hoje").
    habilitado: env('ACOMPANHAMENTO_HABILITADO', 'false') === 'true',

    // Ensaio por padrão: só deixa de ser quando alguém escrever false.
    dryRun: env('ACOMPANHAMENTO_DRY_RUN', 'true') !== 'false',

    // Por qual número o acompanhamento fala COM O ALUNO (28/11/2026, decisão
    // do responsável depois da terceira restrição do número principal):
    //   evolution  o número principal, pela Evolution (como era)
    //   oficial    o segundo número, pela API oficial da Meta — só vale com
    //              as WA_OFICIAL_* preenchidas; sem elas, cai no principal.
    // O que vai à EQUIPE (briefing, ponte, agendas) segue no principal.
    canal: env('ACOMPANHAMENTO_CANAL', 'evolution').trim().toLowerCase(),

    // Por qual número sai o que vai À EQUIPE (briefing, ponte, agendas, PA,
    // gerência, retorno da aula): `oficial` passa tudo ao segundo número. É
    // chave separada da do aluno para a equipe poder ir primeiro.
    canalEquipe: env('EQUIPE_CANAL', 'evolution').trim().toLowerCase(),
    // Ensaio da equipe no oficial (01/12/2026): com telefones aqui (vírgula),
    // só eles saem pelo oficial; o resto da equipe segue no principal. Vazia,
    // vale para a equipe inteira.
    canalEquipeSoPara: env('EQUIPE_CANAL_SO_PARA', '')
      .split(',').map(t => t.replace(/\D/g, '').slice(-8)).filter(t => t.length === 8),

    // O informativo da mudança de número a quem JÁ ativou o acompanhamento
    // (`informativo-alunos.js`): uma vez a cada inscrição ativa, na janela
    // de contato. Nasce DESLIGADO, e só roda com o canal do aluno no oficial.
    informativoAlunos: env('ACOMPANHAMENTO_INFORMATIVO_ALUNOS', 'false') === 'true',

    // O GATILHO (02/12/2026): o nome de um modelo da Meta. Enquanto ele não
    // estiver APROVADO, o aluno segue como estava — pelo número principal e
    // com o envio pausado —, mesmo com ACOMPANHAMENTO_CANAL=oficial e
    // ACOMPANHAMENTO_ENVIO_ALUNOS=true. Na primeira vez em que a Meta o
    // mostra aprovado, o gatilho dispara e fica disparado (`crm_controle`,
    // `oficial:gatilho_alunos`): daí em diante valem as duas chaves. Vazio =
    // sem gatilho, valem as chaves (`acompanhamento/canal.js`).
    gatilhoModelo: env('ACOMPANHAMENTO_GATILHO_MODELO', '').trim(),

    // PAUSA do que a máquina manda ao aluno por iniciativa própria: régua,
    // relatório, convite e lembrete de encontro, lembrete dos testes. Com
    // false nada disso sai, por nenhum dos dois números. Responder a quem
    // escreveu (ATIVAR, a Leia) e os avisos à equipe continuam.
    envioAlunos: env('ACOMPANHAMENTO_ENVIO_ALUNOS', 'true') !== 'false',

    // Intervalo em que o worker confere se o ensaio do dia já rodou. 0 desliga.
    minutos: parseInt(env('ACOMPANHAMENTO_MINUTOS', '30'), 10),

    // Hora de São Paulo a partir da qual o ensaio do dia roda — antes da
    // janela de contato abrir, para a prévia do dia estar pronta às 9h.
    hora: parseInt(env('ACOMPANHAMENTO_HORA', '7'), 10),

    // Sub-teto do acompanhamento, dentro do teto do número (D5 do plano).
    // Era uma fatia do teto do número principal (Baileys); 0 desliga. Na VPS
    // está em 0 desde 03/12/2026 (decisão do responsável): pelo número
    // oficial o limite é o da Meta, e a proteção é por aluno (uma por dia,
    // a cadência, a parada depois de três sem resposta).
    tetoDiario: parseInt(env('ACOMPANHAMENTO_TETO_DIARIO', '8'), 10),

    // Teto próprio dos briefings à equipe, FORA do teto do número (D5): é
    // mensagem para quem é da casa e abriu a conversa com o código EQUIPE.
    briefingTetoDiario: parseInt(env('ACOMPANHAMENTO_BRIEFING_TETO_DIARIO', '20'), 10),

    // Encaminhamentos de VERDADE: o briefing sai para o professor. Com false
    // (o padrão, a fase de teste — decisão de 08/10/2026), os da régua e os
    // da Leia abrem como 'simulado', com o texto e o horário em que sairiam.
    // O envio de teste do painel sai sempre.
    encaminhamentosReais: env('ACOMPANHAMENTO_ENCAMINHAMENTOS_REAIS', 'false') === 'true',

    // De quantos em quantos minutos o worker solta a fila dos encaminhamentos
    // (o que esperava o começo do turno de quem recebe) e confere os prazos.
    // Curto de propósito: o prazo de "hoje" é de 2 horas de trabalho.
    encaminhamentosMinutos: parseInt(env('ACOMPANHAMENTO_ENCAMINHAMENTOS_MINUTOS', '5'), 10),

    // O aviso ao responsável quando a rodada de sessões de domingo do AQUAP
    // falha (decisão 20 de 28/10/2026, PLANO_MODELOS.md do Prescrev §2.11):
    // mensagem de operação, sai também em ensaio. Vazio desliga.
    avisoSessoes: {
      telefone: env('ACOMPANHAMENTO_AVISO_SESSOES_TELEFONE', '5511982592538'),
    },

    // A agenda de testes do dia no WhatsApp de cada professor (05/11/2026,
    // decisão do responsável: ligada). Mensagem de operação à equipe, no
    // horário de quem recebe. Com false, não sai.
    agendaTestes: {
      habilitado: env('ACOMPANHAMENTO_AGENDA_TESTES', 'true') === 'true',
    },

    // Os encontros de meta pelo WhatsApp (06/11/2026, Prescrev 063): o convite
    // 3 dias antes da semana do encontro, a marcação pela Leia (com a sessão
    // reservada no EVO), a agenda do dia ao professor e o lembrete da véspera.
    // Nasce DESLIGADO: liga com ACOMPANHAMENTO_ENCONTROS=true, depois de o
    // responsável conferir as frases e a tabela de horários.
    encontros: {
      habilitado: env('ACOMPANHAMENTO_ENCONTROS', 'false') === 'true',
    },

    // O lembrete de aferir a PA no dia da sessão (25/11/2026, Prescrev 070):
    // a quem dá a aula, ou a um professor do Prescrev no turno, que repassa.
    // Nasce DESLIGADO: liga com ACOMPANHAMENTO_PA=true, depois de o
    // responsável conferir os textos.
    pa: {
      habilitado: env('ACOMPANHAMENTO_PA', 'false') === 'true',
    },

    // A entrada pela troca de treino (03/12/2026, migration 024): o convite
    // com o link do questionário a quem está com o treino de musculação
    // vencendo em até 7 dias e ainda não está no Prescrev; o aviso ao
    // professor quando o formulário chega (crítico ou não); a oferta do
    // encontro no início do treino. Nasce DESLIGADA, em dois degraus:
    // `habilitado` liga o levantamento, e cada convite vira 'simulado' (o
    // texto que sairia, sem ir ao WhatsApp); `envio` manda de verdade — só
    // pelo número oficial e com o modelo de abertura (`aviso_venc_treino`) aprovado COMO
    // UTILIDADE (aprovado como marketing, espera a decisão do responsável).
    // Liga depois de o responsável revisar as frases. Com `envio` ligado e o
    // modelo em análise, fica ARMADO: sai sozinho quando a Meta aprovar.
    trocaTreino: {
      habilitado: env('ACOMPANHAMENTO_TROCA_TREINO', 'false') === 'true',
      envio: env('ACOMPANHAMENTO_TROCA_TREINO_ENVIO', 'false') === 'true',
      // Convites por dia: cada um abre um encontro na agenda do professor.
      tetoDiario: parseInt(env('ACOMPANHAMENTO_TROCA_TREINO_TETO', '10'), 10),
    },

    prescrev: {
      url: env('PRESCREV_URL', 'https://prescrev.apacademia.com.br'),
      // O mesmo valor do ACOMPANHAMENTO_SECRET no .env do Prescrev.
      segredo: env('ACOMPANHAMENTO_SECRET', ''),
    },
  },

  // Os avisos da avaliação física (03/11/2026, `avaliacao-avisos.js`): o
  // link do questionário e o preparo na compra do "AF E CONSULTORIA", e o
  // lembrete 3 dias antes e na véspera, pelas automações do CRM do EVO.
  // A carteira de treinos de musculação (migration 023): o worker lê o
  // treino de cada aluno da segmentação do EVO, uma vez por dia. 0 desliga.
  carteiraTreinos: {
    minutos: parseInt(env('CARTEIRA_TREINOS_MINUTOS', '30'), 10),
    porCiclo: parseInt(env('CARTEIRA_TREINOS_POR_CICLO', '120'), 10),
  },

  avaliacao: {
    // Com false nada é registrado: a venda e a automação passam como antes.
    habilitado: env('AVALIACAO_AVISOS_HABILITADO', 'true') === 'true',

    // Por qual número os avisos saem: `oficial` ou `evolution`. Vazio segue o
    // canal do aluno (ACOMPANHAMENTO_CANAL). Separada em 30/11/2026: o modelo
    // da avaliação foi aprovado como utility e ela vai ao número oficial antes
    // do resto do acompanhamento, sem levar junto a ponte e a régua.
    canal: env('AVALIACAO_CANAL', '').trim().toLowerCase(),

    // Envio de VERDADE. Com false (o padrão), cada aviso chega à hora dele
    // como 'simulado', com o texto que sairia — para conferir antes de ligar.
    envio: env('AVALIACAO_AVISOS_ENVIO', 'false') === 'true',

    // Minutos entre os ciclos do worker. 0 desliga o worker.
    minutos: parseInt(env('AVALIACAO_AVISOS_MINUTOS', '5'), 10),

    // O questionário (Google Forms) que o Prescrev recebe.
    linkQuestionario: env('AVALIACAO_QUESTIONARIO_URL', 'https://forms.gle/XMhpT7G6eceFKewW9'),

    // O serviço vendido quando a avaliação é comprada (o id no EVO). O nome
    // "AF E CONSULTORIA" vale de rede, se o id mudar.
    servicos: env('AVALIACAO_SERVICOS_EVO', '83').split(',').map(s => Number(s.trim())).filter(Number.isFinite),

    // As atividades da agenda em que a avaliação se marca. A 9 é a
    // "AVALIAÇÃO E CONSULTORIA AVULSA": a única com sessão desde setembro.
    atividades: env('AVALIACAO_ATIVIDADES_EVO', '9').split(',').map(s => Number(s.trim())).filter(Number.isFinite),

    // O nome das automações do CRM do EVO (o `eventLabel`) precisa ter isto.
    rotuloAutomacao: env('AVALIACAO_ROTULO_AUTOMACAO', 'avalia'),
  },

  // Transcrição de áudio recebido no WhatsApp.
  //
  // O Claude não aceita áudio, então isto exige um serviço de fora — não é
  // escolha, é a única via. O Groq foi escolhido por velocidade: transcreve
  // 30s de áudio em 1 a 2 segundos, o que cabe dentro da conversa. A opção
  // local foi medida e descartada (20 a 40s nesta VPS, disputando RAM com
  // o container que atende).
  //
  // SEM a chave, a transcrição fica desligada e o áudio recebe a mesma
  // resposta de sempre: pedir que a pessoa escreva. Nada quebra.
  transcricao: {
    apiKey: env('GROQ_API_KEY', ''),
    modelo: env('GROQ_MODELO_AUDIO', 'whisper-large-v3-turbo'),
    // Teto de tamanho. Áudio muito longo quase sempre é gravação acidental,
    // e é o que mais custa tempo. 8 MB de Opus são ~25 minutos de fala.
    maxBytes: parseInt(env('TRANSCRICAO_MAX_MB', '8'), 10) * 1024 * 1024,
    // Curto de propósito: se passar disto, é melhor pedir texto do que
    // deixar a pessoa esperando sem resposta.
    timeoutMs: parseInt(env('TRANSCRICAO_TIMEOUT_MS', '25000'), 10),
  },

  // Imagem recebida — descrição em texto, gravada na mensagem (15/11/2026).
  //
  // É o caminho do áudio: a mídia vira texto uma vez, na chegada, e o
  // histórico da Leia e o painel passam a saber o que era a foto (o painel
  // não mostra a imagem). Vale para imagem e figurinha parada. NÃO muda quem
  // responde: imagem continua sem abrir turno da Leia. Ver
  // `descricao-imagem.js`.
  imagem: {
    habilitada: env('IMAGEM_DESCRICAO', 'true') !== 'false',
    // O teto da API é 5 MB por imagem. Foto de WhatsApp fica bem abaixo.
    maxBytes: parseFloat(env('IMAGEM_MAX_MB', '4')) * 1024 * 1024,
    timeoutMs: parseInt(env('IMAGEM_TIMEOUT_MS', '45000'), 10),
  },

  // Agente — agrupamento de mensagens antes de responder.
  //
  // No WhatsApp ninguém escreve um parágrafo: escreve "oi", "quero saber de
  // natação", "pro meu filho" em três balões seguidos. Sem agrupar, cada
  // balão dispara um turno completo do agente — três vezes o custo do
  // prefixo, e a primeira resposta sai antes de a pessoa terminar de
  // perguntar.
  //
  // `debounceSegundos` é quanto se espera por mais um balão depois do
  // último. `debounceTetoSegundos` é o tempo máximo que a primeira mensagem
  // pode ficar esperando — sem ele, quem digita sem parar nunca é
  // respondido. 0 no debounce desliga o agrupamento.
  //
  // `vezDoConsultorHoras`: por quanto tempo, depois da última fala de um
  // consultor, a resposta do cliente é dele — mesmo com a conversa
  // devolvida à Leia. Ver `consultor-regras.js`. 0 desliga.
  agente: {
    debounceSegundos: parseInt(env('AGENTE_DEBOUNCE_SEGUNDOS', '12'), 10),
    debounceTetoSegundos: parseInt(env('AGENTE_DEBOUNCE_TETO_SEGUNDOS', '45'), 10),
    vezDoConsultorHoras: parseFloat(env('AGENTE_VEZ_DO_CONSULTOR_HORAS', '6')),

    // Mensagem que chega ATRASADA: escrita há mais de `atrasoMin` minutos.
    // É o que o WhatsApp entrega de uma vez quando a sessão volta de uma
    // falha. A Leia responde, mas sabendo do atraso, e uma conversa de cada
    // vez: `retomadaEspacamentoSeg` (±40%) entre uma resposta e a próxima.
    // 0 em `atrasoMin` desliga (toda mensagem é tratada como nova).
    //
    // `rajadaMax`: quantos turnos da Leia podem COMEÇAR num mesmo minuto. O
    // que passar disso entra na mesma fila espaçada, mesmo sendo mensagem
    // nova. 0 desliga. Ver `resposta-regras.js`.
    atrasoMin: parseFloat(env('AGENTE_ATRASO_MIN', '10')),
    retomadaEspacamentoSeg: parseFloat(env('AGENTE_RETOMADA_ESPACAMENTO_SEG', '60')),
    rajadaMax: parseInt(env('AGENTE_RAJADA_MAX', '6'), 10),
  },

  // Follow-up de venda — a régua que recupera quem some.
  //
  // O agente só roda quando chega mensagem, então sem este worker quem
  // para de responder some em silêncio: não existe turno em que o modelo
  // possa agir. Todo envio respeita a janela de contato: 9h–20h30 em dia
  // útil, 9h–13h no sábado, e nada no domingo.
  followup: {
    // Ciclo da FILA (o que já venceu). Não custa token nenhum: é só
    // Postgres. O que ele compra é pontualidade — o `ae_lembrete_24h` sai
    // com o atraso de até um ciclo, e a reconsulta de presença também. Por
    // isso 10 min, e não 60.
    minutos: parseInt(env('FOLLOWUP_MINUTOS', '10'), 10),

    // Quantos follow-ups o ciclo envia de uma vez.
    //
    // Era 20, e saíam num laço `await` sem intervalo nenhum — o único
    // espaçamento era a latência do modelo. Como `dentroDaJanela` prende
    // no minuto exato da abertura tudo que venceu fora da janela, isso
    // virava até 20 aberturas de conversa às 9h00 de todo dia. Era o sinal
    // mais robótico do sistema.
    //
    // 5 por ciclo, espaçados por `ENVIO_ESPACAMENTO_SEG` com folga, cabem
    // com sobra nos 10 minutos do ciclo — e 30/h é muito mais do que a
    // régua precisa.
    loteCiclo: parseInt(env('FOLLOWUP_LOTE_CICLO', '5'), 10),

    // Régua de lead que parou de responder.
    //
    // Separada do ciclo da fila porque é uma VARREDURA, não uma leitura de
    // fila: percorre os leads vivos da janela e olha a última mensagem de
    // cada um. Silêncio de dois dias não muda de minuto em minuto, então
    // rodar isso a cada 10 min seria pagar o scan 6x por nada.
    silencio: {
      habilitado: env('FOLLOWUP_SILENCIO_HABILITADO', 'true') !== 'false',

      // Intervalo próprio da varredura, em minutos. 0 desliga.
      minutos: parseInt(env('FOLLOWUP_SILENCIO_MINUTOS', '60'), 10),

      // A RETOMADA ÚNICA, dentro de 24 h da última mensagem do cliente
      // (decisão do responsável em 16/11/2026; `followup.js`, seção da
      // régua do silêncio). Eram duas cutucadas, com 2 e 4 dias de
      // silêncio. Em horas, todas contadas da última mensagem DELA:
      //
      //   agendarAposHoras  só se agenda depois deste tempo de silêncio.
      //                     Quem parou há meia hora pode estar no ônibus.
      //   alvoHoras         quando a retomada sai, de preferência: quem
      //                     escreveu às 15h recebe às 12h do dia seguinte.
      //   minimoHoras       o mais cedo que ela pode sair, quando o alvo
      //                     cai fora da janela e o dia seguinte estoura o
      //                     prazo (escreveu às 9h30: sai no fim da tarde).
      //   limiteHoras       o mais tarde que se AGENDA.
      //   envioLimiteHoras  o mais tarde que se ENVIA. Passou disto, a
      //                     retomada é cancelada e o silêncio vai para o
      //                     consultor. A folga até 24 é do "digitando".
      agendarAposHoras: parseFloat(env('FOLLOWUP_RETOMADA_AGENDAR_APOS_H', '6')),
      alvoHoras: parseFloat(env('FOLLOWUP_RETOMADA_ALVO_H', '21')),
      minimoHoras: parseFloat(env('FOLLOWUP_RETOMADA_MINIMO_H', '8')),
      limiteHoras: parseFloat(env('FOLLOWUP_RETOMADA_LIMITE_H', '22.5')),
      envioLimiteHoras: parseFloat(env('FOLLOWUP_RETOMADA_ENVIO_LIMITE_H', '23.5')),

      // O REPASSE ao consultor de quem não respondeu no dia: à retomada, à
      // conversa de depois da aula, ou a ninguém, quando não houve como
      // retomar em 24 h. É um handoff sem mensagem ao cliente.
      repasse: {
        habilitado: env('FOLLOWUP_REPASSE_HABILITADO', 'true') !== 'false',

        // Teto por varredura e por dia. A fila do consultor não recebe o
        // acumulado de uma vez: no dia em que isto foi ao ar havia perto de
        // 35 leads calados à espera. O regime é de 4 a 8 por dia.
        lote: parseInt(env('FOLLOWUP_REPASSE_LOTE', '5'), 10),
        tetoDia: parseInt(env('FOLLOWUP_REPASSE_TETO_DIA', '15'), 10),

        // Minutos de sessão conectada antes de repassar alguém. Com o
        // WhatsApp fora do ar o banco não sabe quem respondeu, e logo
        // depois da reconexão ainda chegam mensagens represadas.
        esperaConexaoMin: parseInt(env('FOLLOWUP_REPASSE_ESPERA_CONEXAO_MIN', '120'), 10),
      },

      // Piso da varredura: quão para trás ela enxerga. A retomada só sai
      // em 24 h; o que a janela delimita é quem ainda é repassado ao
      // consultor. 7 dias = "os leads desta semana".
      janelaDias: parseInt(env('FOLLOWUP_SILENCIO_JANELA_DIAS', '7'), 10),

      // Teto de retomadas agendadas por varredura. O worker ainda o corta
      // pelo que resta no teto do número: retomada que não vai caber no
      // dia não é agendada, e o silêncio segue para o consultor.
      //
      // O espaçamento entre elas deixou de ser regulagem: cada retomada
      // tem a hora dela, contada da última mensagem de cada pessoa.
      lote: parseInt(env('FOLLOWUP_SILENCIO_LOTE', '15'), 10),
    },

    // Devolução do handoff que emudeceu.
    //
    // Quando o consultor assume, a conversa vira `human` e a régua de
    // silêncio para de enxergar o lead: a varredura só olha conversa
    // `active`, e o worker cancela o que estava agendado. Isso está certo
    // enquanto o atendimento está vivo — quem fala é o consultor, e a Leia
    // entrando por cima já produziu estrago antes (25/08/2026, a conversa
    // da Gisleide).
    //
    // O que faltava era o outro lado: nada devolvia a conversa quando o
    // atendimento parava. O lead ficava sem cutucada E sem encerramento,
    // porque `encerrarSemResposta` só fecha quem chegou à segunda rodada e
    // `encerrarRelacionamentosParados` só mexe na outra trilha. Em
    // 12/09/2026 eram 98 leads nesse limbo, com mediana de 8,6 dias.
    //
    // A devolução só vale quando o CLIENTE sumiu — última mensagem nossa.
    // Quando quem sumiu foi o consultor (a última é do cliente), devolver
    // para a Leia seria mandá-la responder alguém que espera uma pessoa;
    // esse caso é do cartão "aguardando resposta" do painel, não desta
    // régua.
    handoff: {
      // Nasce DESLIGADA, diferente da régua de silêncio.
      //
      // Não é timidez com a regra: é que o primeiro lote dela não é fluxo,
      // é acumulado — 54 conversas paradas há até 20 dias, represadas
      // porque nada nunca as devolveu. E entre elas há contato que nunca
      // foi classificado: a simulação de 12/09/2026 trouxe "INOVSERVICE
      // FACILITEIS" e "Mais Distribuidora" como leads de venda, porque
      // `situacaoComercial` só sabe reconhecer ALUNO pelo contrato no EVO
      // — fornecedor e convênio dependem de alguém ter marcado.
      //
      // Ligar junto com o deploy mandaria retomada de venda para uma
      // distribuidora de toalha. A ordem certa é: simular pelo endpoint,
      // classificar quem não é lead, e só então ligar. Depois disso o
      // regime permanente é ligado, e o lote de 10 por varredura basta,
      // porque o fluxo normal não produz 54 de uma vez.
      habilitado: env('FOLLOWUP_HANDOFF_HABILITADO', 'false') === 'true',

      // Dias desde a última fala NOSSA até a conversa voltar para a Leia.
      //
      // Mais folgado que os 2 dias da régua comum de propósito: o consultor
      // trabalha em dias úteis e combina retorno ("te chamo na semana que
      // vem"). Quatro dias passam por um fim de semana inteiro sem atropelar
      // ninguém.
      dias: parseInt(env('FOLLOWUP_HANDOFF_DIAS', '4'), 10),

      // Teto de devoluções por varredura. Cada uma vira candidata da régua
      // de silêncio no ciclo seguinte, e essa régua tem teto próprio — mas
      // devolver 98 conversas de uma vez enche a fila dela por dias.
      lote: parseInt(env('FOLLOWUP_HANDOFF_LOTE', '10'), 10),
    },

    // Dias sem resposta até o lead ser dado como perdido.
    //
    // Desde 16/11/2026 contam da NOSSA última fala, e só valem para quem o
    // consultor já teve (repassado pela régua ou devolvido do handoff que
    // emudeceu) e está de volta com a Leia. Quem espera na fila
    // "aguardando consultor" não é encerrado: ali quem deve é a academia.
    // Para quem recebeu as duas rodadas da régua antiga, contam do envio da
    // segunda, como antes. Curto demais dá o lead por perdido antes de ele
    // ter tido chance de ler; longo demais deixa o funil cheio de gente que
    // já decidiu não responder, e é isso que faz a conversão mentir.
    //
    // 0 desliga o encerramento automático, e aí quem move é o consultor.
    diasAtePerdido: parseInt(env('FOLLOWUP_DIAS_ATE_PERDIDO', '5'), 10),
  },

  // Painel CRM (crm.apacademia.com.br) — login por consultor.
  //
  // Diferente da /teste, que tem senha única: aqui o painel escreve venda
  // em produção no EVO, e sem autor a tabela do funil não sabe dizer quem
  // agendou nem quem vendeu.
  crm: {
    habilitado: env('CRM_HABILITADO', 'true') !== 'false',
    // Sem valor definido, o segredo é sorteado no boot e as sessões caem a
    // cada restart do container.
    sessionSecret: env('CRM_SESSION_SECRET', ''),
    sessaoHoras: parseInt(env('CRM_SESSAO_HORAS', '12'), 10),
    // Secret que o EVO devolve no header do webhook. Sem ele, /webhook/evo
    // é bloqueado (fail-closed) — o endpoint escreve no funil.
    evoWebhookSecret: env('EVO_WEBHOOK_SECRET', ''),
    // URL pública deste serviço, usada para registrar o webhook no EVO.
    urlPublica: env('CRM_URL_PUBLICA', 'https://crm.apacademia.com.br'),

    // Assina a resposta do painel com o primeiro nome do consultor.
    //
    // O aparelho já faz isso — as mensagens digitadas no celular chegam
    // como "*Shirlei:*". Pelo painel não chegavam, e o cliente via a mesma
    // conversa ora assinada ora não, sem saber se falava com pessoa ou com
    // a Leia. Numa conversa que passa por bot, consultor no painel e
    // consultor no celular, saber quem está do outro lado não é detalhe.
    assinarResposta: env('CRM_ASSINAR_RESPOSTA', 'true') !== 'false',

    // Dias sem atividade até um atendimento de RELACIONAMENTO ser dado por
    // finalizado. Só vale para a trilha que não é venda: lead parado é
    // trabalho a fazer, atendimento parado é assunto que terminou.
    //
    // Ninguém "encerra" a conversa de quem perguntou o horário da natação e
    // foi treinar — sem este prazo a coluna CONVERSAS só cresce, e um painel
    // que sempre mostra pendência é um painel que ninguém olha. 0 desliga e
    // devolve o encerramento ao botão do painel.
    diasParaFinalizar: parseInt(env('RELACIONAMENTO_DIAS_FINALIZAR', '3'), 10),
  },

  // Webhook
  webhookSecret: env('WEBHOOK_SECRET', ''),

  // Chave das rotas /admin (leitura de conversas, QR code do WhatsApp).
  // Sem fallback de propósito: se não estiver definida, /admin é bloqueado.
  adminApiKey: env('ADMIN_API_KEY', ''),

  // Página de teste (/teste) — sandbox web para o time conversar com a Leia
  // sem WhatsApp. Senha única, sem usuário: é sala de teste, não painel.
  //
  // Os tetos existem porque a página fica exposta por IP e cada resposta gasta
  // crédito de API. Ajuste-os no .env se o teste for grande; desligue a página
  // com TESTE_HABILITADO=false quando a rodada de testes terminar.
  teste: {
    habilitada: env('TESTE_HABILITADO', 'true') !== 'false',
    senha: env('TESTE_SENHA', 'Leia'),
    // Sem valor definido, o segredo é sorteado no boot e as sessões caem a
    // cada restart do container.
    sessionSecret: env('TESTE_SESSION_SECRET', ''),
    maxMensagensPorSessao: parseInt(env('TESTE_MAX_MSGS_SESSAO', '80'), 10),
    maxMensagensPorDia: parseInt(env('TESTE_MAX_MSGS_DIA', '800'), 10),
  },

  // API keys dos apps irmãos
  appKeys: {
    aquap: process.env.APP_API_KEY_AQUAP || '',
    pagtos: process.env.APP_API_KEY_PAGTOS || '',
    nfse: process.env.APP_API_KEY_NFSE || '',
  },
};
