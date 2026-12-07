# Estado do projeto — handoff

> **07/12/2026: as CONVERSAS do painel ganharam uma ABA POR NÚMERO, e a do oficial tem chave própria (`9c7fd2d`, no ar desde 11h30).** Pedido do responsável: o que anda pelo 11 98222-6548 não se mistura na tela com o número principal. A conversa continua uma por contato no banco (nada muda para a Leia nem para os workers); quem separa é o servidor, mensagem a mensagem (`conversas-numero-regras.js`, `ehDoOficial`: `metadata.canal='oficial'` ou id `wamid.…`/`retido:…` — este segundo pega o que sai pelo desvio do `evolution.js`, gravado sem a marca). `GET /crm/api/conversas?numero=oficial` e `…/mensagens?numero=oficial` pedem a chave `conversas_oficial`; sem `numero`, é a aba do principal, que não lista conversa que só tem mensagem do oficial (20 de 105 na prova) nem mostra mensagem dele. A chave fica no marcador `crm:permissoes` de `crm_controle` (sem migration; falha fechada), o administrador tem todas, e ele a concede em Ajustes → consultores (caixa "Número oficial"). A aba do oficial é SÓ LEITURA: sem resposta, sem "Devolver para a Leia", sem o briefing do handoff. **Provado** só contra o banco, em leitura (índice, exclusão, as duas abas somando o total de uma conversa mista) e nos testes; **ninguém viu a tela** nem as rotas respondendo com login (no deploy: página 200, rota sem login 401, índice lido dentro do container). O deploy foi com a fila parada (uma linha de log no minuto anterior) e `CRM_SESSION_SECRET` presente: ninguém foi deslogado. Não feito: entregue/lida do oficial, e o retido do aluno que ainda espera o toque continua invisível.
> **04/12/2026, 21h46: o aviso e o retorno da AULA EXPERIMENTAL passaram ao PROFESSOR DO HORÁRIO (`b302815`, no ar).** A coordenadora (Larissa) saiu de licença por alguns meses. Decisão do responsável: o aviso de cada aula vai ao professor que a dá, e é ele quem responde dizendo quem veio e como saiu. A escala é a que ele ditou (`aula-professores-regras.js`, pelo início da aula): piscina (nome com "natação" ou "hidro") 6h–10h30 Andreia, 10h31–12h05 Aline, 15h–21h Marcos; musculação 6h–16h45 Vanessa, 17h15–18h45 Anselmo, 19h15–21h Gustavo; **sábado inteiro, qualquer atividade, Nicholas**; demais atividades, horário fora das faixas e professor sem WhatsApp vão ao gerente, com o motivo na mensagem. O destino `coordenacao` das regras passou a significar "professor do horário" (as chaves não mudaram); o número da coordenação no painel não recebe mais aviso de aula, e ainda pode informar retorno. **WhatsApp do professor:** o cadastrado no painel (Gerência → avisos, seção nova, `avisos.professores` em `gerencia:config`) e, sem ele, o de quem ativou o EQUIPE. **Horário do envio:** o de trabalho no Prescrev, pelo primeiro nome (os sete estão lá com horário, conferido no deploy); sem horário lá, a janela dos avisos. O gerente segue em dia útil na janela. Gerente e professor têm chave própria em `gerencia:avisados` (`<chave>:professor`). O professor informa só as aulas dele, citando o aviso ou até 12 h depois de um; fora disso a mensagem segue para a porta da equipe. Os textos ao consultor dizem quem contou ("Vanessa contou: …"; retorno antigo, sem `por_nome`, segue "A coordenação"). **No deploy:** Andreia e Nicholas sem número (não ativaram o EQUIPE, nada no painel) — as aulas deles caem no gerente até o responsável cadastrar; a regra ativa é "Toda aula experimental" [véspera, sem presença, sem desfecho] → ambos, sem o evento "como foi a aula?". **Ninguém viu ainda** um aviso chegar a professor nem um retorno dado por um: nenhum saiu até 21h55.
> **04/12/2026, 21h12: o CONVITE DA TROCA DE TREINO está LIGADO, pelo modelo `aviso_venc_treino` (`9fea053`, no ar).** A Meta aprovou `acomp_troca_treino` como marketing; o responsável criou `aviso_venc_treino` (utilidade) e mandou usar como abertura. `ACOMPANHAMENTO_TROCA_TREINO_ENVIO=true` desde 03/12; a trava "só como utilidade" segue, sobre o modelo novo. **O teto de 10 convites por dia foi MANTIDO por decisão dele** (viu a simulação: cerca de 97 convites até 18/12, e o teto só segura a fila até 09/12) — não é resíduo da Evolution, é carga de encontros dos professores; não tirar sem pedido. Primeiros envios reais em 05/12, 9h: ninguém viu ainda o toque no botão entregar o link. Em 03/12: gatilho do aluno disparado, sub-teto da régua desligado e nome completo no encaminhamento à equipe. Detalhes na seção do número oficial, abaixo.
> **03/12/2026, à tarde: troca de treino — o grupo levantado recebe mesmo vencido, e os VENCIDOS entram sem convite (`df8098f` e o commit seguinte; sem deploy até o responsável pedir).** Decisões dele: (1) quem entrou na semana da troca recebe o convite mesmo que o treino vença enquanto a Meta analisa o modelo, e os 'simulado' saem quando o envio ligar; (2) a quem já estava vencido (há 1 a 60 dias, sem o seguinte) o convite NÃO sai: o professor manda o link, e a linha nasce 'convidado' com `texto` nulo e o motivo "o link vai pelo professor" (`registrarVencidos`), só para o formulário que chegar seguir o mesmo caminho — aviso ao professor, marca e oferta do encontro. Fica de fora quem o Prescrev já tem como avaliado ou troca de treino e quem tem linha em `aval_avisos` nos últimos 60 dias. O formulário conta desde o vencimento do treino (`desdeQuandoConta`). O teto diário conta só convite enviado (`texto` não nulo). O simulado está LIGADO na VPS desde 14h41 (`ACOMPANHAMENTO_TROCA_TREINO=true`, envio false).
> **03/12/2026: a ENTRADA PELA TROCA DE TREINO está ESCRITA, SEM COMMIT e DESLIGADA (`ACOMPANHAMENTO_TROCA_TREINO=false`, `ACOMPANHAMENTO_TROCA_TREINO_ENVIO=false`).** Decisão do responsável: a agenda de consultas lotou, e o aluno ativo entra no Prescrev sem consulta, na semana da troca do treino de musculação. `troca-treino.js` (regras puras em `troca-treino-regras.js`, 19 testes): a carteira (023) dá quem está com o treino vencendo em até 7 dias sem o seguinte; o Prescrev diz quem recebe (`/api/acompanhamento/troca-de-treino`, `TROCA_VERSAO_LIDA=1`); o convite sai com o link do questionário pelo modelo `acomp_troca_treino` (corpo aprovado pelo responsável e **submetido à Meta em 03/12, PENDING · UTILITY**, id 1883949702621489; a categoria se confere de novo depois de 30 min); quando o formulário chega, o professor do treino no EVO (ou a coordenação) é avisado no turno, com o crítico da triagem ou não, e o aluno recebe a oferta de um horário para o encontro; "sim" marca no Prescrev e reserva a sessão no EVO, e outra resposta vira recado ao professor (gancho em `entrada-oficial.js`, antes dos toques que só confirmam). Só sai pelo número OFICIAL. **Falta:** rodar a migration `024_troca_treino.sql`; a Meta aprovar o modelo (as frases, que moram no Prescrev em `src/lib/troca-de-treino`, foram aprovadas por ele em 03/12); ligar primeiro só `ACOMPANHAMENTO_TROCA_TREINO=true` (cada convite vira 'simulado', para conferir quem receberia) e depois o envio. O Prescrev precisa estar no ar com a rota antes. A frase do "recebi o seu questionário", fora da janela de 24 h, sai pelo aviso genérico do acompanhamento: sem modelo próprio.
> **02/12/2026: o ACOMPANHAMENTO DO ALUNO está ENGATILHADO para o número oficial — passa sozinho, e sai da pausa, quando a Meta aprovar o modelo `relat_agenda_atividades` (em análise depois de uma correção). A régua abre por esse modelo e segue como conversa na janela de 24 h. O informativo da mudança aos alunos sai junto, e a régua de cada um volta no dia seguinte ao dele (primeira seção).**
> **02/12/2026, 10h45: treino de aluno com contrato ativo não vira mais aula experimental (deploy de `395f415`).** A Denise (lead 1452) comprou o AQUA ANUAL no balcão em 10/11, a Leia a rebaixou de aluna para lead em 11/11 (resposta automática do consultório dela, "na dúvida, é lead"), e de 19/11 a 02/12 cada treino do plano foi lido como experimental remarcada: um lembrete e três "como foi a aula?". No código: `conferirAulaNoEvo` não lê a agenda do cadastro de aluno com contrato ativo e passa o atendimento para o relacionamento (`{ aluno: true }`; a exceção é `metadata.aula_vendida`); `situacaoDaAula` com `comContrato` mantém a aula conhecida e só remarca para sessão por vir da MESMA atividade; `definir_tipo_atendimento` consulta o EVO antes de a Leia marcar como lead quem tem cadastro de aluno; `tipo_contato='aluno'` chega à Leia como aluno matriculado. No banco, à mão: os leads 1452, 279, 1240, 1354, 1468, 1710 e 1747 (os 7 alunos ativos entre 174 abertos na venda) foram para o relacionamento. Não medido: atendimentos já encerrados que passaram pelo mesmo defeito. Não coberto: aluno ativo sem `evo_id_member` no lead só é reconhecido pela varredura do silêncio.
> **02/12/2026: a janela de 24 h passou a contar da hora em que a pessoa ESCREVEU (`metadata.enviada_em`), e não da chegada.** A Meta entregou toques com mais de 24 h de atraso e 3 textos à equipe foram recusados depois de aceitos (131047), um deles um encaminhamento urgente. Agora: reação não abre janela; toque atrasado não solta retido; recusa tardia de texto da equipe vira retido com aviso (`recuperarRecusada`; mídia e ponte não); prazo de encaminhamento não entregue ganha mais um prazo UMA vez e depois anda como "não recebeu"; retido entregue conta o prazo da entrega. Não cobre a recusa tardia do que vai ao aluno.
> **01/12/2026, 10h46: a EQUIPE está no número oficial (`EQUIPE_CANAL=oficial` no `.env` da VPS, cópia em `.env.bak-equipe-oficial-2026-12-01`; código `d9464b4`).** Agenda dos testes, briefing, gerência, PA e retorno da aula saem pelo 11 98222-6548 com o modelo `equipe_agenda_e_solicitacoes` (utility). Ensaio às 10h42 com o número do responsável: aviso entregue, toque em "Ver agenda" liberou o retido. `EQUIPE_CANAL_SO_PARA` (telefones, vírgula) restringe o desvio a alguns números — serve para devolver alguém ao principal. O ACOMPANHAMENTO continua PAUSADO e com o canal no principal (`ACOMPANHAMENTO_CANAL` vazia): **trocar o canal antes de tirar a pausa**, senão a régua volta ao principal. Avisos da avaliação no oficial desde 30/11 (`AVALIACAO_CANAL=oficial`). Medida no principal (conversas frias por dia útil): ~30 entre 23 e 27/11, 19 em 30/11 (um dia só, acompanhamento pausado e número na rampa: não mede a transferência). Parte vem de pessoas, sem teto; 6 das 19 de 30/11 não têm registro no banco e a origem não está provada.
> **29/11/2026, 0h57: ALUNO, EQUIPE e avisos da avaliação no número oficial estão NO AR e DESLIGADOS (`539f7b8`), e o envio ao aluno está PAUSADO (`ACOMPANHAMENTO_ENVIO_ALUNOS=false`) até confirmar o informativo à equipe de segunda, 30/11. 11 modelos em análise na Meta — o aviso da régua voltou como MARKETING (primeira seção).**
> **28/11/2026: o segundo número (11 98222-6548) saiu da Evolution e está na API OFICIAL do WhatsApp (Cloud API) desde 27/11. Envio, recebimento e modelo aprovado funcionam; o informativo à equipe está LIGADO e sai a partir de segunda, 30/11, no turno de cada um. Próximo passo, decidido pelo responsável: transferir o ACOMPANHAMENTO para este número — a sessão seguinte parte da pasta do Prescrev (primeira seção). A pesquisa `satisfacao-2026` está PAUSADA e não tem mais por onde sair.**
> **25/11/2026: o lembrete de aferir a PA no dia da sessão (Prescrev 070) está no ar desde 11h30 (deploy de `7bdd51c`), DESLIGADO até `ACOMPANHAMENTO_PA=true` — falta o ensaio com um aluno real (primeira seção). No deploy, a fila estava vazia e o recomeço da restrição de 24/11 no dia 1 de 8.**
> **🚨 16/11/2026, 17h57: a Meta restringiu o número principal de novo (a segunda vez em três dias). A sessão está `close`, à espera de a restrição cair no celular para parear. O recomeço automático está no ar desde 19h16 (deploy de `2e54b75`): a queda está gravada e a máquina não inicia conversa até o número voltar e passar os três primeiros dias da rampa (primeira seção).**
> **16/11/2026, à noite: a régua de follow-up mudou por decisão do responsável — uma retomada em menos de 24 h da última mensagem do cliente, e sem resposta no dia a conversa vai para o consultor (primeira seção). Não há mais segunda cutucada nem sondagem atrás da conversa de depois da aula. Acompanhamento e avaliação saem desde a reconexão, fora da rampa. No ar desde 19/11/2026 às 22h26 (deploy de `4ee3d7d`, com o portão das aberturas).**
> **19/11/2026: a academia NÃO abre no sábado 21/11 (ponte do feriado de 20/11).** Aviso temporário na base da Leia (`informacoes-gerais.md`, `grade-horaria.md`) e 21/11 em `RECESSOS` (`feriados.js`), no ar com o mesmo deploy. **Remover depois de 21/11.** No deploy, a sessão estava conectada e o recomeço no dia 3 de 8.
> 16/11/2026: o retorno da coordenação sobre a aula experimental está no ar desde 16h36 (deploy de `b800141`).
> **Snapshot de 15/11/2026: número principal restringido pela Meta em 14/11; todo envio passa pela pista do número e resposta a mensagem atrasada sai espaçada.** Em 14/11: a Evolution roda numa imagem própria, com a stanza `<status>` confirmada (deploy de `d72e2bf` às 11h54). Antes disso, em 10/11: o repasse da experimental marcada pela Leia e a aula conferida no EVO (deploy de `7e2ef12`).
> Documento de continuidade: descreve onde o projeto parou e o que a próxima sessão deve fazer.
> Para o plano original, ver [implementation_plan.md](implementation_plan.md).
> Para os achados de prompt e base — aplicados e pendentes — ver
> [REVISAO-PROMPT.md](REVISAO-PROMPT.md).

## O gatilho do aluno e a régua como conversa (02/12/2026) — ARMADO desde 12h04 (`3a556b2`)

**Deploy em 02/12/2026 às 12h04.** No `.env` da VPS: `ACOMPANHAMENTO_CANAL=oficial`,
`ACOMPANHAMENTO_ENVIO_ALUNOS=true` (era `false`) e
`ACOMPANHAMENTO_GATILHO_MODELO=relat_agenda_atividades`; cópia anterior em
`.env.bak-gatilho-alunos-2026-12-02`. Conferido no container: o modelo estava
`PENDING · UTILITY`, o gatilho ESPERANDO, e o efeito era o de antes — aluno no
número principal e envio pausado; equipe e avisos da avaliação seguem no
oficial. O Prescrev foi publicado no mesmo dia (`8adb1157`), e o APAC já lia
de lá os textos novos. Na hora havia 29 inscrições ativas e 8 disparos da
régua pendentes do dia.

**Conferir depois:** `docker compose exec backend npm run oficial -- gatilho`,
e no log a linha `🔔 GATILHO DISPARADO`.

**O treino novo e o treino perto de vencer, ao aluno (02/12/2026, à tarde).**
Pedido do responsável: até aqui o vencimento do treino só ia ao professor
(`treino_vencendo` e `treino_vencido`, em `avisos_equipe`). Duas situações
novas na régua do aluno, lidas dos treinos do EVO (carga diária, e por isso
fora da espera da rodada semanal das sessões):

| Situação | Quando | Uma vez por |
|---|---|---|
| `treino_novo` (`treinoNovo`) | treino de musculação começado há até 3 dias (`TREINO_NOVO_DIAS`), do SEGUNDO do programa em diante, ainda válido | treino |
| `treino_vencendo` (`treinoVencendoDoAluno`) | até 3 dias antes da validade (`TREINO_VENCE_ALUNO_DIAS`), sem treino seguinte no EVO | treino |

O marcador é `{validade_treino}` (dd/mm), nos `valores` do disparo. Os textos
moram no Prescrev (por trilha no treino novo; um só no vencimento). Fora da
janela de 24 h saem os modelos completos `acomp_treino_novo` e
`acomp_treino_vencendo` (`pedidoDoTreino`), submetidos à Meta em 02/12; sem
eles aprovados, o envio cai na abertura da agenda e o texto segue no toque.
Prioridade: o treino novo logo depois da reavaliação; o vencimento, depois do
lembrete de agendamento. Em 02/12, dos 29 alunos ativos, 25 tinham treino no
EVO: 4 começados há até 3 dias, nenhum a 3 dias de vencer, 4 já vencidos (são
do aviso ao professor). O `treino_vencendo` do ALUNO e o do PROFESSOR têm o
mesmo nome e vivem em lugares diferentes (situação da régua × código do aviso
à equipe).

`npm run oficial -- submeter` sem nomes manda só o catálogo em uso; os
modelos do ensaio da régua (`MODELOS_DA_REGUA`) só vão com o nome escrito.


**Decisões do responsável em 02/12.** Ele criou no painel da Meta o modelo
`relat_agenda_atividades` ("Olá, {{nome}} — Há novas informações no seu
relatório da agenda de atividades na AP Academia", botão *Ver*, campo
NOMEADO), aprovado como utilidade; corrigiu um erro de digitação nele e a
correção voltou à análise. O que a régua diz sobre presença, treinos, meta e
ausência chega em resposta a essa abertura, como conversa livre na janela de
24 h. E pediu: "deixe engatilhado para entrar em atividade após o modelo
ficar ativo novamente".

**O gatilho** (`ACOMPANHAMENTO_GATILHO_MODELO`, `canal.js`: `conferirGatilho`,
`estadoDoGatilho` em `canal-regras.js`). Com o nome de um modelo na chave, o
ALUNO segue como estava — número principal e envio pausado — até a Meta
mostrar o modelo APROVADO, mesmo com `ACOMPANHAMENTO_CANAL=oficial` e
`ACOMPANHAMENTO_ENVIO_ALUNOS=true`. O worker confere na subida e a cada ciclo
dos encaminhamentos (5 min). Na primeira vez em que vê aprovado, grava a marca
(`crm_controle`, `oficial:gatilho_alunos`) e avisa no log (`🔔 GATILHO
DISPARADO`). Disparado, não volta: se a Meta pausar o modelo depois, o canal e
o número do QR não ficam indo e voltando. Falha fechada: sem ler a marca ou a
Meta, segue esperando. `npm run oficial -- gatilho` mostra o estado.

**O que passa a valer quando ele dispara** (tudo de uma vez):

- régua, relatório em PDF, convite e lembrete de encontro, lembrete dos
  testes e a confirmação de ativação saem pelo 11 98222-6548;
- o QR code do Relatório 1 passa a apontar para esse número
  (`/acompanhamento/numero`);
- a mensagem do professor ao aluno pela ponte também vai por lá;
- os avisos da avaliação seguem o canal do aluno, se `AVALIACAO_CANAL`
  estiver vazia.

No dia do disparo saem os disparos da régua que já estavam pendentes e na
hora (até o sub-teto de 8 por dia) e os relatórios publicados durante a pausa.

**O gatilho disparou em 03/12/2026, às 10h58** (a Meta aprovou
`relat_agenda_atividades`, `acomp_treino_novo` e `acomp_treino_vencendo`).
Conferido no banco à tarde: informativo aos 31 inscritos, 8 avisos de
relatório (7 PDFs entregues no toque), 2 convites de encontro, nenhuma falha,
qualidade GREEN. A régua do dia não mandou: esperava o informativo.

**O sub-teto da régua está DESLIGADO na VPS desde 03/12/2026, 16h38**
(`ACOMPANHAMENTO_TETO_DIARIO=0`, decisão do responsável; cópia do `.env` em
`.env.bak-teto-acomp-2026-12-03`). Os 8 por dia eram a fatia da régua no teto
do número principal (D5 do plano), e tinham ficado na migração sem motivo
próprio da API oficial. Vale a partir da rodada de 04/12; a de 03/12 já
tinha marcado 11 como bloqueados pelo sub-teto. O convite da troca de treino
tem o teto dele (`ACOMPANHAMENTO_TROCA_TREINO_TETO`), que não mudou.

**O convite da troca de treino está ARMADO desde 03/12/2026, à tarde, e só
sai como UTILIDADE** (decisão do responsável: "sim, só se utilidade").
`ACOMPANHAMENTO_TROCA_TREINO_ENVIO=true` na VPS; o modelo `acomp_troca_treino`
estava PENDING e a Meta já o mostrava como MARKETING (de manhã, na submissão,
era utility). `enviarConvites` lê `estadoSoUtilidade` (`canal-regras.js`,
sobre `modelosPorCategoria` de `canal.js`): aprovado como utilidade, os
convites saem sozinhos em até 10 min (os 'simulado' inclusive, 10 por dia);
aprovado em outra categoria, ESPERAM, e o log diz uma vez (`A Meta aprovou …
fora de UTILIDADE`) — aí a decisão é dele: pagar marketing ou mexer no texto,
que ele aprovou e não se reescreve sem pedido. Vale também depois: modelo
reclassificado para marketing para os convites. Conferir:
`npm run oficial -- modelos` e o log `[troca-treino]`.

**A abertura do convite da troca de treino é o modelo `aviso_venc_treino`
(04/12/2026).** A Meta aprovou `acomp_troca_treino` como MARKETING, e o
responsável criou no painel `aviso_venc_treino` (UTILITY, posicional): "Olá,
{{1}} … Seu treino aqui na AP Academia vence em {{2}}. Para avisar prof.
{{3}}, basta clicar no botão.", botão "quero treino novo". `MODELOS.trocaTreino`
aponta para ele; o toque (`BOTAO.queroTreinoNovo`, em `ehToqueDeLiberar`) solta
o convite retido, que é a frase do Prescrev com o link do questionário. Os
campos saem de `camposDoConviteDaTroca`: primeiro nome, validade em
dd/mm/aaaa e o professor — o usuário do Prescrev ligado ao professor do EVO
(`professor_do_treino`, da rota de situação com `professor_evo`: os treinos do
Rogério saem como Vanessa), senão o do EVO, senão "da musculação". A regra do
"só como utilidade" continua, agora sobre esse modelo. `acomp_troca_treino`
ficou na conta, sem uso.

**O encaminhamento à equipe leva o NOME COMPLETO do aluno (03/12/2026,
pedido dos professores).** A ficha do Prescrev ganhou `aluno.nome_completo`
(a versão da ficha continua 4: campo a mais), e `nomeParaAEquipe`
(`render.js`) o põe no `aluno` do encaminhamento — a linha "Aluno(a)" do
briefing, o "Anotado: …" e o cabeçalho das mensagens da ponte ao professor.
Ficha de antes do campo cai no primeiro nome, e o encaminhamento já aberto
fica com o nome com que nasceu. As agendas (testes, encontros), a PA, os
avisos da avaliação e o aviso da troca de treino já levavam o nome completo.
Ao ALUNO nada muda: primeiro nome. O `{nome}` no texto da conduta continua o
primeiro nome (é prosa; quem identifica é a linha "Aluno(a)").

**O informativo da mudança a quem já ativou está LIGADO junto**
(`ACOMPANHAMENTO_INFORMATIVO_ALUNOS=true`, decisão do responsável em 02/12, à
tarde). Ele segue o gatilho: só sai com o aluno no número oficial.

- Vai UMA vez a cada inscrição ativa de ANTES do disparo do gatilho
  (`ehDeAntesDaMudanca`): quem ativar depois já ativa pelo número novo, e o
  aceite diz. Até 40 por ciclo, na janela de contato.
- **A régua de cada aluno espera o informativo dele** e só volta no dia
  seguinte (`reguaEsperaOInformativo`, `esperaOInformativo` em
  `informativo-alunos.js`, lido no laço de `envio.js`): o disparo segue
  pendente, e o do dia que passou é cancelado como sempre. É para o aluno não
  receber duas aberturas de um número desconhecido no mesmo dia. Relatório e
  lembrete de encontro e de testes têm data, e NÃO esperam.
- Então, no dia do disparo: sai o informativo aos 29 (os de 02/12) e o que tem
  data; a régua começa no dia seguinte.

**A abertura da régua** (`pedidoDaSituacao`, `envio.js`): depois do início
(que tem os modelos `acomp_programa_pronto` e `acomp_orientacoes_inicio`),
toda situação abre por `relat_agenda_atividades` (`pedidoDaAgenda`); sem ele
aprovado, cai no aviso geral `acomp_atualizacao_do_programa`. O envio de
modelo aceita campo nomeado (`corpoDoModelo`, `parameter_name`). O toque em
*Ver* só libera o retido.

**Os textos** foram reescritos no Prescrev (`modelos.ts` e a rotina sem
degrau: 112 de 139) para a conversa na janela — sem cumprimentar de novo,
"vi na sua agenda", verbo em toda frase, português daqui sem tradução direta
— e valem depois do deploy de lá. O prompt da Leia do acompanhamento ganhou
as duas regras, fora do trecho copiado de `vendas.md`.

**Para desarmar antes de disparar:** apagar `ACOMPANHAMENTO_GATILHO_MODELO`
E voltar `ACOMPANHAMENTO_ENVIO_ALUNOS=false` e `ACOMPANHAMENTO_CANAL=evolution`
(sem o gatilho, valem as chaves), e recriar o backend.

## Aluno, equipe e avisos da avaliação no número oficial (28/11/2026) — no ar, DESLIGADO, com o envio ao aluno PAUSADO (`539f7b8`)

**Deploy em 29/11/2026 à 0h57** (`git pull` e `docker compose up -d --build
--no-deps backend`; fila espaçada vazia nos 30 min anteriores). No `.env` da
VPS entrou só `ACOMPANHAMENTO_ENVIO_ALUNOS=false` (cópia anterior em
`.env.bak-pausa-alunos-2026-11-29`). Conferido no container: `envioAlunos
false`, canal do aluno e da equipe em `evolution`, informativo dos alunos
desligado, informativo à equipe ligado. Subiu uma vez, sem erro no log, e
`/webhook/meta` responde. **Enquanto a pausa durar, régua, relatório,
encontros e lembrete dos testes não saem por número nenhum.**


Decisões do responsável em 28/11: tudo o que a máquina manda ao ALUNO
(régua, relatório em PDF, encontros, lembrete dos testes, reavaliação,
ativação), à EQUIPE (briefing, ponte, agendas, PA, gerência, retorno da
aula) e a quem COMPROU A AVALIAÇÃO (questionário e lembretes) sai pelo
segundo número (11 98222-6548, Cloud API). No principal ficam a Leia de
vendas, o follow-up, a fila, a campanha e o painel dos consultores.

### As chaves (todas nascem sem mudar nada)

| `.env` | Padrão | O que faz |
|---|---|---|
| `ACOMPANHAMENTO_CANAL` | `evolution` | `oficial` passa o aluno e os avisos da avaliação para o número novo. Muda também o número de `/acompanhamento/numero` — o do QR code do Relatório 1 do Prescrev |
| `EQUIPE_CANAL` | `evolution` | `oficial` passa tudo o que vai à equipe. Separada para a equipe poder ir primeiro |
| `ACOMPANHAMENTO_ENVIO_ALUNOS` | `true` | `false` PAUSA o que a máquina inicia com o aluno (régua, relatório, encontros, lembrete dos testes), nos dois números. ATIVAR, a Leia respondendo, a equipe e os avisos da avaliação continuam |
| `ACOMPANHAMENTO_INFORMATIVO_ALUNOS` | `false` | `true` manda UMA vez, a cada inscrição ativa, o informativo da mudança de número (`acomp_numero_novo`). Só com o canal do aluno no oficial; não depende da pausa |
| `WHATSAPP_NUMERO_ACOMPANHAMENTO` | `11 98222-6548` | o número do QR e do cartão de contato |

As quatro só valem com as `WA_OFICIAL_*` preenchidas.

### O código

| Arquivo | O que faz |
|---|---|
| `acompanhamento/canal-regras.js` | PURO. O catálogo dos modelos (`MODELOS`), as regras da Meta para o texto (`problemasDoModelo`), a janela de 24 h, a forma do envio (`formaDoEnvio`), os botões, o assunto do aviso à equipe |
| `acompanhamento/canal.js` | `enviarAoAluno` (as frentes do aluno e da avaliação: escolhe o número, manda e grava); `enviarRoteado` e `destinoOficial` (o desvio do que sai pelo `evolution.js`); os retidos (`soltarRetidos`, `descartarRetidos`); `modelosAprovados` (lista da Meta, 10 min) |
| `evolution.js` | `sendText`, `sendMediaBase64`, `sendAudio` chamam `enviarRoteado` antes da pista; `sendReaction` vai à Meta quando o id é `wamid.` |
| `acompanhamento/entrada-oficial.js` | O que CHEGA ao número oficial: grava em `wa_messages` (`metadata.canal='oficial'`, `midia_id`), entrega os retidos, e passa às mesmas portas do principal — retorno da aula, EQUIPE, 1/2/3, ponte, SAIR, ATIVAR/PAUSAR, a Leia do acompanhamento (12 s de espera dos balões) |
| `transcricao.js` | `baixarMidia` busca na Meta a mídia de mensagem `wamid.` (áudio transcrito, mídia da ponte) |
| `acompanhamento/informativo-alunos.js` | O informativo da mudança a quem já ativou (marcador `oficial:informativo_alunos`, 20 por ciclo, na janela de contato) |
| `whatsapp-oficial.js` | + `enviarMidia`, `enviarDocumento`, `enviarReacao`, `enviarContato`, `baixarMidia`, `bibliotecaDeModelos` |
| `scripts/oficial.js` | + `biblioteca [busca]`, `catalogo`, `submeter` |

**O roteamento (`destinoOficial`).** Nenhuma frente da equipe foi reescrita:
todas seguem chamando `sendText` e gravando como antes. O desvio é pelo
DESTINATÁRIO:

- `equipe` (com `EQUIPE_CANAL=oficial`): quem está em `acomp_equipe`, quem
  tem papel na gerência (gerente, coordenação, consultor) e o telefone dos
  avisos de operação;
- `aluno` (com `ACOMPANHAMENTO_CANAL=oficial`): inscrição ativa que NÃO
  escreveu ao principal nas últimas 24 h — é a ponte do professor. Quem está
  conversando pelo principal é respondido lá.

As listas ficam 5 min em memória. O consultor escrevendo pelo painel a
alguém da equipe também desvia.

**Como sai fora da janela de 24 h.** Modelo COMPLETO quando o modelo é a
mensagem (lembrete da véspera, convite, reavaliação, resultado, o
informativo da mudança). Senão, um AVISO com botão, e o conteúdo fica RETIDO
em `crm_controle` (`oficial:retidos`), numa lista por número, 72 h:

- a mensagem da régua substitui a anterior (chave `mensagem`); relatório e
  cada etapa da avaliação têm chave própria;
- os da equipe ACUMULAM e saem todos, na ordem, no toque. O aviso à equipe
  não se repete enquanto o anterior espera (8 h);
- o item roteado é gravado por quem chamou com id provisório `retido:<uuid>`;
  na entrega o id vira o da Meta, para a citação (1/2/3, ponte) achar a linha.

Sem modelo aprovado, o envio ESPERA (`err.semModelo`): não conta como falha.
**Para a equipe isso é erro de envio** — o briefing trata como falha comum.
Não ligar `EQUIPE_CANAL` antes de `equipe_aviso_novo` estar aprovado.

**O que sai pelo oficial não conta no teto do principal** nem passa pelo
portão e pelo espaçamento. O sub-teto do acompanhamento continua.

### Os modelos — 11 submetidos em 28/11 (23h30 e 00h10), em análise

| Modelo | Categoria que a Meta mostrou |
|---|---|
| `acomp_mensagem_do_programa` (o aviso da régua) | **MARKETING** — pedido como utility, reclassificado ainda em análise |
| `acomp_relatorio_pronto`, `acomp_ativacao_confirmada`, `acomp_lembrete_encontro`, `acomp_convite_encontro`, `acomp_lembrete_testes`, `acomp_reavaliacao_prevista`, `acomp_resultado_reavaliacao`, `acomp_numero_novo` | utility |
| `equipe_aviso_novo`, `avaliacao_orientacoes` | utility |

A régua inteira (rotina, incentivo, ausência) depende do aviso que voltou
como marketing: R$ 0,3217 por envio contra R$ 0,035. **Decisão do
responsável, em aberto.** Não reescrevi o aviso para parecer transacional:
dizer que é "atualização do programa" para um texto de incentivo é o que faz
a Meta pausar modelo. Conferir com `npm run oficial -- modelos`.

**A biblioteca de modelos prontos existe** (`GET /message_template_library`,
na raiz da Graph API, e não na conta): 186 em pt_BR, quase tudo de pedido,
pagamento e banco. Os de compromisso (`appointment_reminder_2`,
`appointment_reschedule_1`, `appointment_cancellation_1`) servem de
referência, mas o texto é fixo, em português de tradução, e exigem botão de
link. Nenhum foi copiado.

### Para ligar, nesta ordem

1. Commit e deploy com `ACOMPANHAMENTO_ENVIO_ALUNOS=false`: pausa o envio ao
   aluno e põe a entrada do número oficial no ar (o "Recebi" da equipe na
   segunda passa a ser gravado e abre a janela).
2. Segunda, 30/11: conferir o informativo à equipe nas linhas `[oficial]`.
3. `equipe_aviso_novo` aprovado: ensaio com um número da casa e
   `EQUIPE_CANAL=oficial`.
4. Modelos do aluno aprovados: `ACOMPANHAMENTO_CANAL=oficial` e
   `ACOMPANHAMENTO_INFORMATIVO_ALUNOS=true` (o informativo sai primeiro), e
   depois `ACOMPANHAMENTO_ENVIO_ALUNOS=true`.
5. Prescrev: `NEXT_PUBLIC_WHATSAPP_ACOMPANHAMENTO` no `.env` e build — o link
   do código no card do cliente e o do código EQUIPE. O QR do Relatório 1
   muda sozinho com o passo 4.
6. Mudar o recado e a descrição do perfil do número: hoje dizem "Avisos… Não
   há atendimento por aqui", e a Leia do acompanhamento passa a responder ali.
7. A consultora avisa, na venda da avaliação, que a mensagem chega por outro
   número e que é preciso tocar no botão ou responder para receber o link.

### Limites, e o que não foi testado

- **Nada foi enviado de verdade por este caminho.** Os testes (489) são das
  regras puras. O envio de mídia e de documento, o cartão de contato, os
  retidos, o roteamento, a entrada, a citação pelo `context.id` e o download
  de mídia da Meta não rodaram contra a Meta. Ensaiar com um número da casa.
- **A ponte é o trecho de maior risco**: depende da citação (não testada),
  do id provisório virando o da Meta e de mídia nos dois sentidos.
- **Áudio enviado pelo oficial** sobe como `audio/ogg`; se a Meta recusar o
  arquivo que veio da Evolution, o áudio da ponte falha.
- **Quem já ativou não escreveu ao número novo**: o informativo chega de um
  número desconhecido. O perfil e o nome de exibição ("AP Academia", em
  análise) é que dizem quem é.
- **O comprador da avaliação que responde além do toque** recebe o aviso
  fixo com o número de atendimento: não há Leia para ele no número novo.
- **Handoff da Leia do acompanhamento** põe a conversa em modo humano, e o
  consultor responde pelo painel — que envia pelo principal.
- **Cada `sendText` do principal passa a consultar o roteamento** (listas em
  memória; para aluno com inscrição ativa, uma consulta a mais). Não medido.
- **Teto de gasto** não existe.
- Os filtros `metadata->>canal` (teto e janela) não foram conferidos contra
  o banco.
- `fila-espacada.test.js` falhou uma vez em seis rodadas, com e sem esta
  mudança: é de tempo.

## O segundo número na API oficial do WhatsApp (27 e 28/11/2026) — no ar (`dd1ea23`)

Plano completo, com preços e como desfazer: [PLANO_API_OFICIAL.md](PLANO_API_OFICIAL.md).
Esta seção é o estado de fato, para quem vai transferir o acompanhamento.

### O que existe

| Item | Valor |
|---|---|
| Número | **+55 11 98222-6548**, o antigo "número alternativo" (pesquisa). Registrado na Cloud API em 27/11/2026, direto com a Meta, sem parceiro (caminho A do plano). **Não abre mais no aplicativo nem na Evolution** |
| Id do número (`WA_OFICIAL_PHONE_ID`) | `1400382326499698` |
| Id da conta do WhatsApp (`WA_OFICIAL_WABA_ID`) | `1789801748990522` |
| Token (`WA_OFICIAL_TOKEN`) | permanente, de usuário do sistema, não expira; permissões `whatsapp_business_messaging`, `whatsapp_business_management`, `business_management`. Está no `.env` local e no da VPS |
| Versão da Graph API | `v25.0` (`WA_OFICIAL_GRAPH_VERSAO`) |
| Webhook | `https://crm.apacademia.com.br/webhook/meta`, verificado pela Meta em 27/11, campo `messages` assinado. `WA_OFICIAL_VERIFY_TOKEN` e `WA_OFICIAL_APP_SECRET` só no `.env` da VPS |
| Forma de pagamento | cadastrada pelo responsável em 27/11. Sem ela a Meta recusa todo envio (erro 131042) |
| Perfil | gravado pela API em 27/11: foto (logo branco em fundo preto), recado "Avisos da AP Academia. Atendimento: 11 94071-5006", descrição, endereço, `pirituba@apacademia.com.br`, site, categoria Saúde |
| Nome de exibição | "AP Academia", **em análise pela Meta** (`PENDING_REVIEW`) na última consulta, 28/11 |
| PIN de duas etapas | escolhido pelo responsável no registro. É exigido para desfazer |

### O código

| Arquivo | O que faz |
|---|---|
| `src/services/whatsapp-oficial.js` | Cliente da Cloud API: `enviarModelo`, `enviarTexto`, `infoDoNumero`, `listarModelos`, `criarModelo` (corpo de texto com campos e botões de resposta rápida), `registrarNumero`, `assinarAvisos`. O erro da Meta sobe com `err.codigo`. **Sem pista, portão nem "digitando"** |
| `src/services/whatsapp-oficial-regras.js` | Puro: corpo do envio, `assinaturaConfere` (HMAC do corpo CRU), `lerAviso` (mensagem recebida; status com `cobrada` e `categoria`; falha com código). `respondeA` traz o `context.id` da mensagem citada, **não testado** |
| `src/routes/webhook-meta.js` | `GET` da verificação e `POST` dos avisos. **Só escreve no log** (`[oficial] 📩 / 📬 / ❌`): não grava em tabela, não cria contato nem conversa, não chama a Leia, não responde. `server.js` guarda o `rawBody` só para esta rota |
| `src/services/informativo-equipe.js` | O informativo do número novo à equipe (abaixo) |
| `scripts/oficial.js` | `npm run oficial -- status \| modelos \| modelo <tel> [nome] [idioma] [campos…] \| texto <tel> <texto> \| registrar <PIN> \| assinar`. Roda de qualquer máquina com o token |
| `config.whatsappOficial` | As `WA_OFICIAL_*`. Tudo vazio = tudo desligado. Os dois ids ficam só com os dígitos e a versão em minúscula (ver "O que se aprendeu") |

Testes: `whatsapp-oficial.test.js` (9, com uma Meta de mentira e a rota
inteira) e `informativo-equipe.test.js` (4).

### Modelos na conta

| Nome | Idioma | Categoria | Estado |
|---|---|---|---|
| `aviso_numero_interno` | pt_BR | utility | **aprovado** em 28/11 (submetido em 27/11, ~15h10 UTC). Corpo com `{{1}}` (o nome) e o botão "Recebi" |
| `3p_direct_integration_test_template` | en_US | utility | aprovado; é o de teste que a Meta cria. `hello_world` NÃO existe nesta conta (erro 132001) |

### O informativo à equipe — LIGADO (`WA_OFICIAL_INFORMATIVO=true` na VPS)

`enviarInformativoDaEquipe`, no ciclo dos encaminhamentos (5 min). Manda o
`aviso_numero_interno` uma vez a cada pessoa, no horário de trabalho dela
(decisão do responsável em 28/11):

- quem ativou o EQUIPE (`acomp_equipe`): o horário do Prescrev, por
  `pessoasNoTurno` — o critério da agenda de testes;
- gerente e coordenação (config do painel gerencial): dia útil, entre
  `horaInicio` e `horaFim` dos avisos do painel (10h–20h30).

Quem já recebeu fica em `crm_controle`, chave `oficial:informativo`
(`{ enviados: { telefone: quando } }`). **É o único registro do envio**: o que
sai por este número não entra em `wa_messages` nem em `wa_alt_mensagens`.

Previsto para segunda, 30/11: Anselmo 6h, Aline 7h, Vanessa 10h, Lucas
(gerente) e Larissa (coordenação) 10h, Marcos 15h30, Gustavo 17h45. O
responsável já recebeu em 28/11 (22h40) e está no marcador. **Conferir na
segunda**, nas linhas `[oficial]` do log, quem recebeu, quem leu e quem tocou
em "Recebi" ou respondeu. Depois que todos receberem, a chave pode voltar a
`false`.

### O que o ensaio mediu

| Envio | Resultado |
|---|---|
| Modelo utility fora da janela | entregue em 1–2 s; aviso `cobrada, categoria utility` |
| Texto livre depois de a pessoa escrever | entregue; aviso `sem cobrança, categoria service` (as primeiras 1.000 respostas do mês são gratuitas) |
| Mensagem recebida | chega ao webhook assinada, com telefone e nome do perfil |
| Botão de resposta rápida | o toque chega como mensagem `button` com o texto do botão, e abre a janela de 24 h |

O aviso da Meta diz se cobrou e a categoria, **não o valor**: o custo real
confere-se na fatura.

### O que se aprendeu (cada item custou uma tentativa)

- **O número de teste da Meta (+1 555…) não entrega no Brasil.** A Meta aceita
  o envio e depois falha com 130497 ("restricted from messaging users in this
  country"): é envio entre países. Com o número brasileiro o erro sumiu. A
  ligação com o número de teste é leitura minha, de fontes de terceiros.
- **"Aceito" não é "entregue".** A API devolve o id na hora; a falha (130497,
  131042) só vem depois, no aviso de status. Sem webhook não se sabe por que
  não chegou.
- **`WA_OFICIAL_GRAPH_VERSAO` em maiúscula ("V25.0")** dá o erro 2500,
  "Unknown path components". O `config.js` passa para minúscula.
- **Id copiado da tela da Meta traz um U+2069 invisível no fim**, que o
  `trim` não tira: "Object with ID … does not exist" (erro 100). O `config.js`
  aproveita só os dígitos. No `.env` da VPS o `WA_OFICIAL_PHONE_ID` tem esse
  caractere, e funciona por causa disso.
- **O botão do modelo não aparece no WhatsApp do iPad** (aparelho
  conectado); no celular aparece. Quem lê no tablet abre a janela respondendo
  por escrito — vale dizer isso no texto do modelo.
- **Número com histórico de restrição pode ser registrado.** O 98222-6548
  foi restringido duas vezes em outubro e estava com a sessão `close`; a
  Meta registrou sem objeção. Era o item 2 do que o plano não tinha confirmado.
- **No `.env`, nunca imprimir a linha para diagnosticar.** Em 28/11 a linha
  do token estava sem o `TOKEN=` (o valor no lugar do nome) e um comando que
  listava "só os nomes" imprimiu o token na sessão. O responsável decidiu
  mantê-lo. Para conferir variável: `grep -c "^NOME=."`.

### O que mudou no resto do sistema

- **A pesquisa `satisfacao-2026` está PAUSADA** desde 27/11 (396 pendentes,
  114 enviadas, 35 respostas). O número dela saiu da Evolution: reativar não
  faz sair nada. Decisão do responsável em 28/11: fica pausada por enquanto.
- **`EVOLUTION_INSTANCE_ALT=apacademia-pesquisa` continua no `.env` da VPS.**
  A pista `queue/alt` sobe e avisa no log que o número alternativo está fora
  do ar. `numero-alternativo.js` e `pesquisa.js` seguem no código, sem número.
- **Rogério saiu da equipe** e foi apagado de `acomp_equipe` em 28/11 (não
  estava mais na lista do Prescrev). O contato dele (`wa_contacts` 310)
  continua com `tipo_contato='equipe'`. Três encaminhamentos ficaram abertos
  no telefone dele (03/11 "dor ou lesão", assumido; 16/11 e 17/11 "treino de
  musculação vencendo", `sem_destino` e `na_fila`): **não mexer**, a equipe
  tem um plano de cobertura em andamento.

### Próximo passo: o acompanhamento neste número

Decisão do responsável em 28/11/2026. Muda o que o plano sugeria (lá o
acompanhamento era a última fase, num número próprio, e os avisos internos
ficavam fora da API oficial). Nada disto foi começado. O que quem for fazer
precisa saber:

**1. Hoje tudo do acompanhamento sai pelo número principal, pela Evolution.**
Cada frente chama `sendText` (e a ponte, `sendAudio`, `sendMediaBase64` e
`sendReaction`) de `evolution.js` por conta própria, grava em `wa_messages`
com o seu `sent_by`, e a resposta entra por `/webhook/evolution`. Não há um
ponto único de envio: a troca de número é frente a frente, ou por uma camada
nova atrás da mesma interface (Fase 1 do plano).

**2. As frentes, pelo que pedem da API oficial:**

| Frente | Arquivo | Para quem | Pede resposta? |
|---|---|---|---|
| Régua (disparos) | `acompanhamento/envio.js` | aluno | sim, a Leia do acompanhamento conversa |
| Ativação, relatório em PDF, lembretes de testes e de encontros, convites | `ativacao.js`, `relatorios.js`, `agenda-testes.js`, `encontros.js` | aluno | sim |
| Briefing de encaminhamento | `encaminhamentos.js` (`bot:briefing`) | professor, depois coordenador | **sim**: 1/2/3 ou citando a mensagem |
| Ponte professor–aluno | `ponte.js` (`bot:ponte`) | os dois lados | **sim**, e depende da mensagem CITADA; leva áudio, foto e vídeo |
| Porta EQUIPE (ativar, ajuda) | `equipe.js`, `webhook.js` | quem escreveu | é resposta |
| Agenda de testes, avisos da avaliação | `agenda-testes.js` (`bot:agenda_testes`) | professor no turno | não |
| Agenda de encontros | `encontros.js` (`bot:agenda_encontros`) | professor no turno | não (desligada) |
| Lembrete da PA | `pa.js` (`bot:pa`) | professor | não (desligado) |
| Falha do sync de sessões | `aviso-sessoes.js` | responsável | não (e não grava em `wa_messages`) |
| Painel gerencial e retorno da aula | `gerencia.js`, `retorno-aula.js` (`bot:gerencia`) | gerente, coordenação, consultor | **sim** (não é do acompanhamento, mas é mensagem interna) |

As quatro que só avisam a equipe são as mais simples de mudar. As que pedem
resposta exigem que `/webhook/meta` deixe de só escrever no log e entregue a
mensagem ao mesmo tratamento que hoje vem da Evolution.

**3. O que a API oficial impõe e a Evolution não:**

- **Janela de 24 h.** Texto livre só a quem escreveu ao número nas últimas
  24 h (erro 131047 fora disso). Fora da janela, só modelo aprovado. A régua
  tem **139 modelos** (106 de rotina) e quase todo disparo dela é fora da
  janela; os avisos à equipe são textos longos e variáveis. O mecanismo
  ensaiado: um modelo curto com botão ("você tem um aviso"); o toque ou a
  resposta abre a janela e o texto completo segue livre e sem custo. Ninguém
  desenhou isso para a régua do aluno.
- **Categoria é a Meta que dá.** Incentivo tende a virar marketing
  (R$ 0,3217 contra R$ 0,035 do utility). Projeção do plano para 580 adultos:
  de R$ 85 a R$ 515 por mês.
- **Limite diário de pessoas fora da janela.** A conta nova começa em 250; o
  `status` ainda mostra o limite vazio. A verificação da empresa sobe para
  2.000.
- **O aluno conhece o número principal.** O 98222-6548 é desconhecido para
  ele; a primeira mensagem tem de dizer quem é. E hoje o perfil diz "Avisos…
  Não há atendimento por aqui": se a Leia do acompanhamento for conversar por
  este número, o recado e a descrição precisam mudar.
- **Mídia recebida vem por id**, com endereço que vence em 5 minutos.
  Transcrição de áudio e descrição de imagem seguem iguais depois do download.
- **Mensagem citada**: o aviso traz `context.id` (lido como `respondeA`). A
  ponte e o briefing dependem disso, e **não foi testado**.
- **Onde gravar.** O que sai por este número hoje não vai a tabela nenhuma.
  `wa_messages` é o livro do número principal (teto, painel, histórico da
  Leia); `wa_alt_mensagens` é o do número alternativo na Evolution, por
  instância. Decidir antes de mover a primeira frente.
- **Sem pista nem portão.** O cliente oficial envia direto. O ritmo deixou
  de ser risco de restrição, mas o teto de gasto do plano (R$ 400/mês, por
  categoria, lido do aviso de entrega) não existe ainda.

**4. Não foi feito:** o ensaio de desfazer cronometrado (saída do piloto no
plano); a verificação da empresa na Meta; nenhum modelo da régua submetido.

**5. Deploy.** `git pull` e `docker compose up -d --build --no-deps backend`
em `/var/www/apac-ia-sales`. Mudou só o `.env`? `docker compose up -d
--no-deps backend` (editar o arquivo sem recriar não vale).

## O lembrete de aferir a PA no dia da sessão (25/11/2026) — no ar, desligado (`7bdd51c`)

**O que é.** Pedido da reunião de equipe do Prescrev e decisões do responsável.
No Prescrev (migration 070 de lá), a avaliação com PA de 160 ou mais na
sistólica, ou 100 ou mais na diastólica, abre o protocolo de aferir a PA nas
próximas 3 sessões em que a pessoa vier. O Prescrev guarda as aferições e
deduz o estado; aqui sai o lembrete, em `src/services/acompanhamento/pa.js`:

- a cada ciclo dos encaminhamentos (5 min), lê os protocolos em curso em
  `/api/acompanhamento/pa` (assinada; `buscarProtocolosDePa`,
  `PA_VERSAO_LIDA` = 1) e, para cada aluno ainda não avisado hoje, as sessões
  do dia no EVO (`sessoesDaPessoa`), SEM guardar a leitura: muita gente agenda
  em cima da hora, e o agendamento precisa aparecer no ciclo seguinte;
- a sessão pede o lembrete de 1 hora antes do início até 30 minutos depois
  dele (`ANTECEDENCIA_MS`, `TOLERANCIA_MS`). Já começada, o pedido é aferir
  ainda nesta sessão;
- vai a quem dá a aula, se o instrutor do EVO é do time do Prescrev
  (`mesmoProfessor`, pelo nome), ativou o EQUIPE e está no turno. Senão, a um
  professor do Prescrev que esteja no turno agora e na hora da sessão, pedindo
  que avise quem dá a aula — o que recebeu menos lembretes no dia;
- um lembrete por aluno e dia (marcador `acomp:pa`). Sem ninguém no turno, não
  sai e tenta no ciclo seguinte. Aferido no dia, o Prescrev tira o aluno da
  lista. É mensagem de operação à equipe (`bot:pa`): fora da régua e do teto.

**Desligado.** `config.acompanhamento.pa.habilitado` nasce `false`; liga com
`ACOMPANHAMENTO_PA=true` no `.env` e a recriação do backend. Testes:
`pa.test.js` (10), puros.

**Antes de ligar.**

1. Ensaio com um aluno real: o código supõe `statusID` 0 para a reserva de pé
   e lê o nome da atividade de `name` nas sessões do EVO, e isso não foi
   conferido contra uma sessão de verdade.
2. O responsável ler os dois textos (direto e repasse), escritos no tom do
   guia de voz do Prescrev, sem a revisão dele.

**Como foi ao ar (25/11, 11h30).** `git pull` e
`docker compose up -d --build --no-deps backend`: só o backend foi recriado.
Nos 30 minutos anteriores o log não tinha resposta na fila espaçada. O backend
subiu com o worker do acompanhamento e os encaminhamentos a cada 5 min.

## Uma retomada em 24 h, e depois o consultor (16/11/2026) — no ar desde 19/11

**Acompanhamento e avaliação fora da rampa** (decisão do responsável, mesma
noite). As mensagens do acompanhamento (régua, convites e lembretes de
encontro, lembrete dos testes, relatório) e os avisos da avaliação saem
desde a reconexão. Só esperam enquanto o número está fora do ar. O
acompanhamento usa `limiteEnvio.podeIniciarAcompanhamento()`: teto de regime,
e a rampa passa a contar só follow-up e fila (`AUTOMATICOS_DA_RAMPA`), para o
acompanhamento não comer o degrau. A rampa de zero vale agora só para o
follow-up e a campanha.

**O portão das aberturas** (`evolution.js`, `ENVIO_ABERTURA_INTERVALO_SEG`,
padrão 75 s ±40%: de 45 a 105 s). Toda conversa que a máquina inicia —
follow-up, avisos da avaliação, acompanhamento (régua, encontros, lembrete
dos testes, relatório), fila — espera o portão, que as espaça entre si,
seja qual for a origem. Antes cada caminho espaçava só os seus (20 a 40 s
nos avisos e no acompanhamento) e, rodando em paralelo, saíam até 6 por
minuto. Resposta a quem escreveu e consultor não passam por ele. Fica em
memória, como a pista: um restart perde o que esperava (o envio falha e o
caminho tenta de novo no ciclo seguinte). E a régua do acompanhamento passou
a ESPERAR quando não há cota (número fora do ar, teto batido): o disparo
segue pendente e sai no mesmo dia; antes era cancelado.

**Deploy em 19/11/2026 às 22h26** (`4ee3d7d`: `48dd2a8`, `d607ece` e
`7a51a85` juntos, mais o aviso da ponte de 21/11). A VPS já tinha o código
puxado, mas o container rodava `2e54b75` desde 16/11. Fila vazia e `.env`
válido antes de subir; só o backend recriado (`--no-deps`). Na subida: sessão
conectada, recomeço no dia 3 de 8 (a máquina não inicia conversa), régua de
silêncio com uma retomada a ~21 h (nunca depois de 23,5 h), portão de ~75 s.
O efeito previsto é cancelar as retomadas pendentes da régua antiga (não
conferido no banco).

**Decisão do responsável**, na noite da segunda restrição: "Apenas 1 sondagem
ou cutucada com menos de 24 hrs. Sem resposta no dia, transfere para
consultor." Substitui as duas rodadas da régua de silêncio (2 e 4 dias) e as
duas sondagens de depois da aula.

**De onde veio.** 646 follow-ups enviados em 45 dias, resposta em 72 h:

| Follow-up | Enviados | Responderam |
| --- | --- | --- |
| Lembrete da aula | 31 | 77% |
| Depois da aula | 32 | 53% |
| Sondagem, 1ª | 17 | 41% |
| Silêncio, 1ª | 303 | 39% |
| Silêncio, 2ª | 252 | 15% |
| Sondagem, 2ª | 11 | 9% |

As segundas tentativas eram 41% do volume e traziam 19% das respostas. E toda
cutucada saía com mais de 24 h de silêncio: conversa reaberta por nós. Das 49
conversas reabertas em 16/11, 48 eram com gente que já tinha escrito ao
número; o que as separa não é ser desconhecido, é responder ou não.

**A regra** (`followup.js`: `decisaoDoSilencio`, `horarioDaRetomada`).

- O silêncio é a NOSSA última fala sem resposta, com a conversa na mão da
  Leia. As 24 h contam da última mensagem DELA.
- **Uma retomada por silêncio.** Sai de preferência 21 h depois da mensagem
  dela; se cair fora da janela de contato, na abertura seguinte (quando cabe
  em 22,5 h) ou no fim da janela anterior (com pelo menos 8 h de silêncio).
  Quem escreveu às 15h recebe às 12h do dia seguinte; às 11h, às 9h; às 10h,
  por volta das 20h do mesmo dia; sexta às 16h30, sábado perto das 12h30.
  **Sábado ao meio-dia e véspera de feriado não têm horário: não há retomada.**
- O roteiro é o de sempre (`silencio_1`), e o da sondagem (`sondagem_1`) para
  quem já fez a aula. Os roteiros de despedida saíram, e o `followup.md` diz
  à Leia para não se despedir.
- **Na hora do envio** a retomada é conferida de novo: passou de 23,5 h da
  mensagem dela (o teto do número segurou, o número caiu), é cancelada.
- **Sem resposta no dia** (a janela do dia seguinte abriu), a conversa vai
  para o consultor. Vale para a retomada, para a conversa de depois da aula
  (`ae_pos_aula`: não há mais sondagem atrás dela) e para quem não pôde ser
  retomado em 24 h.
- Quem responde e some de novo abre outro silêncio, com retomada própria, até
  o teto de 4 retomadas na vida do lead.

**O repasse** (`repassarAoConsultor`). É um handoff como o da Leia, **sem
mensagem ao cliente**: conversa em modo humano, lead em "Aguardando
consultor" (quem já passou dessa etapa fica onde está e aparece na fila pelo
handoff aberto), próxima ação para agora e o briefing no fio da conversa
(`[follow-up] Não respondeu à retomada da Leia (enviada em 25/11 às 12h00).
Última mensagem do cliente: … A Leia não escreve de novo nesta conversa:
decidir se liga, escreve ou encerra.`). Evento `repasse_followup`. Tetos: 5
por varredura e 15 por dia (`FOLLOWUP_REPASSE_LOTE`, `_TETO_DIA`), do
silêncio mais antigo para o mais novo.

**O fim de linha** (`encerrarRepassadosSemResposta`). O lead ganha a marca
`metadata.followup_consultor_em` no repasse e na devolução do handoff que
emudeceu. Com a marca, a conversa de volta com a Leia e a nossa última fala
há `FOLLOWUP_DIAS_ATE_PERDIDO` (5) dias sem resposta, vira **perdido**. Quem
está em "Aguardando consultor" não é encerrado: ali ninguém pegou. A
devolução do handoff mudo não manda mais o lead de volta ao consultor. Quem
recebeu as duas rodadas da régua antiga segue fechando por
`encerrarSemResposta`.

**O que para a varredura.**

- **WhatsApp fora do ar:** não roda. Sem a sessão o banco não sabe quem
  respondeu, e todo lead parece calado. O repasse ainda espera 120 min de
  sessão conectada (o relógio zera a cada restart do backend).
- **Teto do número batido, ou recomeço:** nenhuma retomada é agendada (o
  lote é o que resta da cota). O que não coube não vira o monte do dia
  seguinte: passadas as 24 h, vai para o consultor.
- **Retomada pendente fora do prazo** (e as agendadas pela régua antiga, e as
  segundas tentativas): `expirarRetomadas` as cancela a cada ciclo.

**Sem migration.** Configuração nova, toda com padrão:
`FOLLOWUP_RETOMADA_{AGENDAR_APOS,ALVO,MINIMO,LIMITE,ENVIO_LIMITE}_H` e
`FOLLOWUP_REPASSE_{HABILITADO,LOTE,TETO_DIA,ESPERA_CONEXAO_MIN}`. Saíram
`FOLLOWUP_SILENCIO_DIAS` e `FOLLOWUP_SILENCIO_INTERVALO_MIN`. O endpoint
`POST /crm/api/followups/varredura` perdeu o `dias` e devolve `acao` por
lead (`cutucar` ou `repassar`) e `repasses`.

Testes: 22 novos em `followup.test.js` (453 no total). A varredura, o repasse
e o encerramento foram simulados de ponta a ponta com banco falso, fora do
projeto: 11 leads, um em cada situação.

**O acumulado, medido em 16/11 à noite** (80 conversas de venda com a Leia):
11 com a 1ª cutucada sem resposta, 6 calados há mais de 24 h sem cutucada, 4
de depois da aula, e 13 ainda dentro das 24 h que vão passar delas com o
número fora. Perto de 35 repasses nos primeiros dias, a 15 por dia. Outros 24
já tinham recebido as duas rodadas e fecham pela regra antiga.

**Leituras minhas da decisão, para o responsável conferir.**

1. **Depois da aula não há sondagem para quem não respondeu.** A conversa de
   depois da aula já é a mensagem da Leia; sem resposta no dia, consultor. A
   sondagem só sai para quem respondeu e parou depois, em menos de 24 h.
2. **O repasse cala a Leia** (modo humano), como todo handoff: se a pessoa
   responder à noite, quem atende é o consultor, de manhã.
3. **Quem não pôde ser retomado em 24 h vai direto ao consultor:** sábado
   depois das 9h, véspera de feriado, teto batido, recomeço.
4. **O acumulado vai para a fila dos consultores**, e não para "perdido".

**Limites.**

- A retomada perto das 20h (quem escreveu de manhã cedo) sai com 10 a 11 h
  de silêncio. Subir `FOLLOWUP_RETOMADA_MINIMO_H` a troca por repasse.
- "Aguardando consultor" que ninguém pega não fecha sozinho; quem cobra é o
  aviso de handoff parado da gerência.
- O painel não tem cartão próprio para o repasse da régua: ele entra na fila
  de consultor, com o briefing `[follow-up]`.
- A API oficial (retomada depois de 24 h como modelo pago) segue em aberto.

## 🚨 A segunda restrição em três dias, e o recomeço (16/11/2026) — no ar desde 19h16 (`2e54b75`)

**O que aconteceu.** O número voltou da restrição de 14/11 no domingo, 15/11,
às 17h01 (pareamento novo). Na segunda, 16/11, às 17h57:31, a Evolution
recebeu de novo `stream:error 401 conflict/device_removed`, e o celular mostra
a conta restrita. Foram 25 horas no ar.

**Desta vez não foi rajada.** A pista segurou: o máximo foi de 4 envios num
minuto, e a fila espaçada não chegou a ser usada. O que houve foi um dia de
regime inteiro no primeiro dia útil depois de uma restrição:

| Medida de 16/11 | Valor |
| --- | --- |
| Mensagens de iniciativa da máquina (`wa_messages`) | 47: follow-up 31 (27 da régua de silêncio), acompanhamento 7, avaliação 3, agenda de testes 3, gerência 2, briefing 1 |
| O que o teto do número enxergou | 38 de 38, batido às 13h35 (follow-up + acompanhamento) |
| Conversas "frias": envio a quem não escrevia havia mais de 24 h (tabela `Message` da Evolution) | 50 no dia, 25 delas entre 9h e 10h |
| Último envio antes da queda | 17h56:59, aviso da compra da avaliação (725 caracteres e o link do questionário) a um contato criado naquele minuto. A queda veio 32 s depois |
| Pedido de SAIR no dia | 1, às 11h |

Em 35 dias, 50 conversas frias é o segundo maior dia do número. O maior foi
13/11, com 52: a véspera da primeira restrição. Antes disso o teto prático
era 46 (03/11 e 11/11), e outubro rodava perto de 25. O volume subiu em
novembro porque cada frente nova (acompanhamento em 29/10, gerência em 30/10,
avaliação em 03/11, agenda de testes em 05/11, encontros em 07/11) entrou
fora do teto ou por cima dele, e o teto foi de 30 para 38 em 29/10. É a
lição de 31/08 outra vez: a soma. A leitura da rajada de 14/11 continua
válida, mas não explica sozinha: sem rajada nenhuma, o número caiu de novo.

O número da pesquisa caiu do mesmo jeito em outubro, segundos depois de uma
abertura (14/10 na 26ª, 15/10 na 51ª, 19/10 por volta da 51ª). São poucos
casos, e a Meta não diz o critério: o que os dados sustentam é que número
recém-saído de restrição não aguenta um dia de regime.

**Por que nada segurou.** O valor de recomeço (30, "uma semana em 30 e só
então 40") estava escrito no `config.js` desde 31/08 como instrução para
alguém lembrar. Ninguém baixou o teto ao parear no domingo, e na segunda a
régua de silêncio agendou a semana como sempre.

**O que mudou (deploy de `2e54b75`, 16/11 às 19h16).** A restrição virou um
fato gravado, e o teto do dia passou a sair dela:

- **`recomeco.js` / `recomeco-regras.js`.** A queda sem volta (401, 402, 403,
  406: os códigos em que a Evolution não reconecta) é gravada em
  `crm_controle`, chave `whatsapp_restricao` (`em, codigo, voltou_em,
  encerrado_em`). Chega pelo `connection.update` (`statusReason`) e é
  conferida pelo vigia a cada mudança de estado, inclusive na subida do
  backend, contra o registro da própria Evolution (`disconnectionReasonCode`
  e `disconnectionAt` da instância). A volta é a primeira vez que a sessão
  fica `open` depois da queda. **Sem migration.**
- **A rampa** (`ENVIO_RECOMECO_RAMPA`, padrão `0,0,0,5,10,15,20,25`): o teto
  de cada dia corrido contado do dia da volta. Zero enquanto o número está
  fora; depois do último degrau vale `ENVIO_TETO_DIARIO`; o degrau nunca
  passa dele; outra queda no meio recomeça do zero. Vazio desliga.
- **`limite-envio.cota()`** devolve o menor entre o regime e o degrau. Tudo
  que já consultava o teto obedece sem mudança: follow-up, fila, campanha,
  acompanhamento, relatórios, encontros, o lembrete dos testes ao aluno.
- **Avisos da avaliação:** continuam fora do TETO (decisão de 03/11), mas nos
  dias de degrau zero esperam como `pendente`; o que passar do prazo é
  cancelado como sempre.
- **Régua de silêncio:** em recomeço só agenda o que a cota do dia ainda
  deixa sair (zero nos dias de zero), para não formar o monte do dia em que
  o teto abre.
- **Não entram:** resposta a quem escreveu, consultor pelo painel, e mensagem
  à equipe (gerência, agenda de testes do professor, briefing).
- **Linha de comando:** `docker compose exec backend npm run recomeco --
  status | marcar [ISO] | voltou [ISO] | encerrar`. O backend relê o marcador
  a cada minuto. `encerrar` é para quando alguém tirou o aparelho pelo
  celular: o 401 é o mesmo, e a máquina trata como restrição.
- **Falha fechada:** sem conseguir ler o marcador, nada inicia conversa.

Testes: `recomeco-regras.test.js` (8; 438 no total). A ligação com o banco e
a Evolution foi simulada de ponta a ponta fora do projeto (`mock.module`): a
queda vista no registro da Evolution, os três dias de zero, o teto de 5 no
quarto dia, a volta ao regime, a queda no meio da rampa e o `encerrar`.

**Como foi ao ar (16/11, 19h16).** Deploy com o número ainda fora
(`docker compose up -d --build --no-deps backend`: só o backend foi recriado,
a Evolution não). Vinte segundos depois da subida o vigia leu o 401 das
17h57 no registro da Evolution e gravou a restrição sozinho. O `status`
conferido em seguida: restrição de 16/11 17h57, volta em branco, cota de hoje
0 de 0. O `.env` da VPS não foi tocado (`ENVIO_TETO_DIARIO=38`, sem
`ENVIO_RECOMECO_RAMPA`: vale o padrão). Pendentes na régua: 2 `silencio_1`
de 16/11 e os lembretes de aula de 17 e 18/11.

**O que falta, nesta ordem:**

1. Parear só depois de o celular mostrar que a restrição caiu. A sessão
   `open` grava a volta, e a rampa conta desse dia: o dia da volta e os dois
   seguintes só respondendo, e 5 conversas iniciadas no quarto dia.
2. Depois de parear, conferir: `docker compose exec backend npm run recomeco
   -- status` tem de mostrar a volta e "dia 1 de 8".
3. Se a volta ficar em branco com a sessão `open`: `npm run recomeco --
   voltou`.

**Decisões do responsável, em aberto.**

- Os degraus da rampa. O padrão são três dias só respondendo e depois 5, 10,
  15, 20, 25.
- O teto de regime. Com 38 no teto o número abriu 50 conversas frias; 30 era
  o valor escrito desde agosto.
- Se os avisos da avaliação esperam mesmo nos dias de zero (o padrão posto
  aqui) ou seguem saindo.
- A API oficial para a abordagem ativa, pendente desde 31/08.

**Limites.**

- Nos dias de zero o lembrete da aula experimental e o lembrete dos testes
  também não saem: a confirmação fica com o consultor.
- O teto conta por autor (`sent_by`), e a Meta conta conversa aberta. O que
  sai fora dele (equipe, consultor iniciando conversa pelo painel ou pelo
  celular) não é contado em lugar nenhum.
- O painel não mostra o recomeço: aparece no log (`[recomeco]`, e o motivo
  em cada ciclo interrompido) e no `status`.
- Registro de queda da Evolution com mais de 14 dias é ignorado na subida.

## O retorno da coordenação sobre a aula experimental (16/11/2026) — no ar desde 16h36 (`b800141`)

Pedido do responsável: depois da aula, a coordenação responde direto à Leia
dizendo quem veio e como saiu. A Leia trata como informação confiável,
registra no atendimento, usa na conversa pós-aula e avisa o consultor
responsável com a temperatura da venda e o empurrão para fechar a matrícula.
Até aqui a resposta de quem recebe os avisos era gravada e mais nada, e a
presença vinha só da chamada do EVO (que na virada do dia dá falta a toda
oportunidade).

- **Quem informa:** os números de coordenação e de gerente da aba Gerência,
  por texto ou áudio, respondendo a um aviso ou do nada. A porta fica no
  webhook ANTES da porta da equipe do acompanhamento (a coordenação costuma
  ser EQUIPE, e lá toda mensagem para). O que não é retorno — `EQUIPE`, o
  1/2/3, citação da ponte, cortesia, assunto qualquer — segue como antes.
- **Quem lê é o modelo** (`retorno-aula.js`, `origem = 'retorno_aula'` em
  `wa_ai_usage`): recebe as aulas dos últimos 7 dias que já começaram, a
  mensagem citada e as últimas mensagens, e devolve por aula presença,
  satisfação, temperatura (quente · morna · fria) e observação. Nome ambíguo
  ("a Luiza", com duas): a Leia pergunta em vez de chutar, e a resposta
  ("a da musculação") fecha. Ensaiado em 16/11 com 7 mensagens: 1,3–2,2 s e
  ~1.300 tokens cada, todas certas. Só roda havendo aula na janela.
- **O que grava** (sem migration): `crm_leads.metadata.retorno_aula`
  (`aula, presenca, satisfacao, temperatura, observacao, por, em,
  aviso_consultor`), o evento `retorno_coordenacao`, e a presença como fato —
  "veio" move para Experimental realizada (evento `experimental_realizada`),
  "faltou" grava `faltou` mesmo por cima de presença do EVO.
  `registrarPresencaVista` não desfaz o que a coordenação disse. A segunda
  mensagem completa a primeira; retorno de uma aula não vale para a remarcada.
- **A coordenação recebe a confirmação:** "Anotado ✅ • *Luiza*: veio à aula ·
  "amou" · venda quente → aviso para Shirlei".
- **O consultor** (dono do lead, `owner_user_id`) recebe no WhatsApp o título
  com a temperatura, o que a coordenação contou, o contato e o empurrão
  ("Shirlei, é agora: vai pra cima com a proposta fechada…"; quem faltou é
  "chama hoje para remarcar"). O número de cada consultor se cadastra na aba
  Gerência (`avisos.consultores`, por id de usuário). Sem dono ou sem número,
  vai ao gerente dizendo isso; com os avisos desligados, fica só no painel. A
  próxima ação do lead leva o mesmo recado, para AGORA (sem passar por cima
  de uma que o consultor marcou para o futuro). Só sai na janela de contato;
  fora dela fica `pendente` no retorno e o worker da gerência manda na
  abertura. Os números de consultor passam a ficar fora do funil, como os de
  gerente e coordenação.
- **A conversa pós-aula e as sondagens** (`followup-worker.js`) leem o
  retorno na hora do envio: a presença dele vale mais que a do EVO, e a
  instrução ganha o trecho "O QUE A COORDENAÇÃO INFORMOU" — comemora e leva
  ao próximo passo (quente), sonda a ressalva (morna), pisa devagar (fria).
  A Leia não repete as palavras da equipe nem fala em temperatura.
- **A Leia pergunta:** momento novo nas regras de aula, "Depois da aula:
  perguntar se veio e como foi" (`retorno`: de 1 h depois do início até 2
  dias, enquanto ninguém respondeu). Os avisos `retorno`, `sem_presenca` e
  `sem_desfecho` levam o convite a responder; `sem_presenca` não sai mais
  para aula com retorno. Vale a regra de sempre: avisos só em dia útil.
- **Painel:** em "Últimos 14 dias", os selos "veio/faltou (coordenação)", a
  temperatura e o que foi contado.
- Regras puras em `retorno-aula-regras.js` (14 testes; 430 no total).

**Para ir ao ar:** deploy, sem migration e sem `.env`. Depois, na aba
Gerência: cadastrar o WhatsApp dos consultores e ligar o momento "Depois da
aula" numa regra (botão "Como foi a aula?"). As regras já gravadas não ganham
o momento novo sozinhas — mas a resposta a `sem_presenca` já funciona.

**Limites.** O retorno só entra pelo WhatsApp (não há botão no painel). O
aviso ao consultor não repete se ele não agir — quem cobra é o alerta "aula
passou sem desfecho". A interpretação é do modelo: a confirmação devolvida à
coordenação é a conferência, e uma segunda mensagem corrige.

## Reação, figurinha e GIF com nome; imagem descrita em texto (15/11/2026)

**O problema.** O webhook conhecia texto, imagem, documento, áudio e vídeo.
O resto virava `[mensagem não suportada]` e **abria turno da Leia**. Em 30
dias: 135 mensagens assim — 83 reações, 21 edições ilegíveis, 16 figurinhas,
10 mensagens automáticas de outras empresas, contato, álbum — e em 39 delas
a Leia respondeu "sua mensagem chegou num formato que eu não consigo abrir"
(27 vezes a um ❤️ ou 👍).

**O áudio está bem:** 92 de 92 recebidos transcritos nos mesmos 30 dias, e
nenhum "não consegui ouvir esse áudio".

**O que mudou** (`mensagem-regras.js`, 13 testes; deploy de `e2edd9d`):

| Chega | Fica gravado como | `content_type` | Leia responde? |
| --- | --- | --- | --- |
| Reação | `[reagiu com ❤️]` | `reaction` | não, e não passa pela vez do consultor |
| Figurinha | `[figurinha]` + descrição se for parada | `sticker` | não |
| GIF (vídeo com `gifPlayback`) | `[gif]` ou a legenda | `gif` | não |
| Contato, localização, enquete | `[contato] Nome`, `[localização]`, `[enquete]` | `contact`, `location`, `poll` | não |
| Modelo, lista, botões (robô de empresa) | `[mensagem automática de empresa] texto` | `automated` | não |
| Edição ilegível, fixar, voto, cabeçalho de álbum, reação retirada | nada | — | não |
| O que ainda não se conhece | `[mensagem não suportada]` | `unknown` | sim, como antes |

A foto de um álbum vem embrulhada (`associatedChildMessage`) e agora é lida
como imagem. A resposta a botão ou lista (o toque da pessoa) continua texto.

**Imagem descrita** (`descricao-imagem.js`). Como o áudio: na chegada, a
imagem é baixada pela Evolution, descrita pelo modelo do agente e o texto é
gravado na própria mensagem — `[imagem] Comprovante de transferência Pix do
Nubank, de 13 NOV 2026, no valor de R$ 289,00…`, com a legenda da pessoa na
frente quando há. O painel (que não mostra a foto) e o histórico da Leia
passam a saber o que era. Roda por fora do webhook, uma de cada vez.
**Não muda quem responde:** imagem continua sem abrir turno da Leia (decisão
do responsável: o comprovante é para o consultor ver). Medido em 4 mídias
reais: 1,6–2,9 s e US$ 0,004–0,010 cada (`origem = 'imagem'` em
`wa_ai_usage`). `IMAGEM_DESCRICAO=false` desliga.

**Limites.** Figurinha animada e GIF ficam só com o nome (o GIF é um MP4, e
o container não tem `ffmpeg` para tirar um quadro). PDF não é lido. Se a
pessoa manda a foto e escreve em seguida, a descrição costuma chegar antes
do turno (2–3 s contra 12 s de agrupamento), mas não há garantia. As
mensagens antigas não foram redescritas.

## A rajada de respostas na reconexão, e a pista do número (15/11/2026)

**O que aconteceu em 14/11.** A Meta restringiu o número principal. Na
reconexão das 11h54 o WhatsApp entregou 104 mensagens represadas, escritas de
16 a 28 horas antes, e a Leia respondeu **23 conversas em 36 segundos**
(11h55:13–11h55:49), com 20 chats "digitando" ao mesmo tempo. Em 30 dias de
operação normal o máximo tinha sido 6 respostas num minuto e 20 em dez.

**Por que as proteções não seguraram.** Nenhuma estava no caminho:

| Proteção | Onde mora | Vale para a resposta da Leia? |
| --- | --- | --- |
| Teto diário (`limite-envio.js`) | fila, follow-up, acompanhamento | não, de propósito ("responder segue liberado") |
| Espaçamento de 75 s | dentro do laço de cada worker | não |
| Janela de contato, atraso máximo de abertura | fila e follow-up | não |
| "Digitando" proporcional ao texto | `sendText` | sim, mas por mensagem: 20 chats digitavam juntos |
| Agrupamento de 12 s | webhook, **por conversa** | sim, e é só isso: cada conversa respondia sem saber das outras |

E duas coisas faltavam: o webhook não lia o `messageTimestamp` (toda mensagem
era tratada como escrita naquele segundo), e a falha de envio caía no mesmo
`catch` da falha da IA, que manda uma frase de desculpas — um segundo envio
por cima do que falhou (38 tentativas num minuto às 12h03, com a sessão
caindo).

**O que mudou.** Três camadas, da mais geral para a mais específica:

1. **A pista do número** (`lib/pista-envio.js`, ligada em `evolution.js`).
   Todo envio — Leia, follow-up, fila, painel, ponte — sai **um de cada vez**,
   com piso de ~4 s entre um e outro e teto de 6 por minuto
   (`ENVIO_PISTA_INTERVALO_SEG`, `ENVIO_PISTA_MAX_POR_MINUTO`). Fica no único
   ponto por onde todo envio passa, pela mesma lição da cota do EVO: throttle
   por chamador não sabe do outro. O consultor pelo painel tem prioridade.
   A chamada à Evolution ganhou prazo (digitando + 60 s), para uma Evolution
   travada não segurar a pista.
2. **Mensagem atrasada** (`resposta-regras.js`). O webhook lê a hora do
   WhatsApp e grava em `metadata.enviada_em`. Escrita há mais de
   `AGENTE_ATRASO_MIN` (10) minutos é atrasada: o turno entra na **fila
   espaçada** (`lib/fila-espacada.js`), uma resposta a cada
   `AGENTE_RETOMADA_ESPACAMENTO_SEG` (60 s ±40%), e a Leia recebe no contexto
   "MENSAGEM QUE CHEGOU ATRASADA" (pede desculpas, não devolve o "boa tarde"
   de ontem, confere datas). O que se segura é o **turno**, não a mensagem
   pronta: na vez dela a conversa é relida, e se um consultor assumiu, a Leia
   não responde. Quem escreve de novo agora sai da fila e é respondido já. A
   fila para enquanto a sessão estiver `close`/`connecting`.
3. **Rajada de mensagens novas.** Mais de `AGENTE_RAJADA_MAX` (6) turnos
   começando no mesmo minuto: o excedente vai para a mesma fila.

E a falha de **envio** virou handoff sem segundo envio ("A resposta da Leia
não saiu pelo WhatsApp…").

Com isto, os 23 turnos de 14/11 levariam ~30 min em vez de 36 s. Testes:
`pista-envio.test.js`, `fila-espacada.test.js`, `resposta-regras.test.js`.

**Limites conhecidos.**

- Pista e fila vivem em memória, como os buffers: um restart perde as
  respostas que esperavam (as mensagens recebidas ficam gravadas, sem
  handoff). Com fila grande, não faça deploy; o log diz o tamanho
  (`vai pela fila espaçada … N na fila`).
- As respostas fixas do webhook (SAIR, ATIVAR, "não consegui ouvir o áudio",
  o "sim" da campanha) não passam pela fila espaçada, só pela pista: no pior
  caso saem a 6 por minuto.
- A Leia do acompanhamento não recebe o aviso de atraso (o turno é espaçado
  do mesmo jeito).
- O webhook responde à Evolution em no máximo 20 s e segue tratando
  (`tratarSemPrenderAEvolution`): ela desiste em 30 s e reentrega.

## A queda da Evolution a cada 50 min (14/11/2026)

**Sintoma.** Instância `open` no painel, mas a cada 50 min e ~1 s a Evolution
caía e reconectava sozinha (`stream errored out`), sem QR. As recebidas só
chegavam ao backend numa rajada logo depois de cada reconexão, e nenhuma
enviada ganhava `SERVER_ACK` desde 13/11 de manhã. Foi o que aconteceu em
06/11 e em 12–13/11; parear de novo pareceu resolver da primeira vez, mas não
resolve.

**Causa.** O WhatsApp passou a mandar o status (story) dos contatos como uma
stanza `<status>` de primeiro nível. O Baileys 7.0.0-rc.9 da Evolution 2.3.7
não tem tratador para ela e nunca a confirma. O servidor segura tudo o que
viria depois e, 50 min após a conexão, derruba o stream com
`<stream:error><ack class="status" type="media|text" id=…/></stream:error>`.
Os ids se repetiam de uma queda para outra: era o mesmo status reentregue.
Bug conhecido: Baileys #2858 (PR #2866) e evolution-api #2778 (PR #2785),
ambos abertos e sem imagem oficial com a correção em 14/11.

**Correção.** `docker/evolution/`: a mesma 2.3.7 que rodava, fixada pelo
digest, mais `patch-status-ack.cjs`, que registra `ws.on('CB:status')` e
responde com o ack simples (`sendMessageAck`, sem código de erro), como no PR
upstream. O compose deixou de usar `evoapicloud/evolution-api:latest`, que já
aponta para outra versão: um `pull` trocaria a Evolution sem ninguém decidir.

- **Para atualizar a Evolution:** troque o digest no Dockerfile e rode
  `docker compose build evolution`. O patch confere a versão do Baileys e
  **derruba o build** se ela mudou. Aí, veja se a versão nova já trata
  `CB:status`: se tratar, apague o patch; se não, ajuste a âncora.
- **`Bad MAC` em massa** (3.091 linhas em 30 h) cai nos minutos de reconexão:
  é efeito da reentrega, não uma segunda falha.

**A fila acumulada.** Na primeira conexão com o patch (11h54), o servidor
soltou o que segurava desde 13/11 ~15h30: 69 recebidas em 1 min, várias de
ontem ("boa tarde" ao meio-dia), e a Leia respondeu ~20 delas em 30 s. O
webhook não guarda o `messageTimestamp` do WhatsApp, então ela não sabe que a
mensagem é velha. Depois, a fila offline andou a **1 mensagem por minuto**:
cada mensagem de grupo que falha ao decifrar ("No session found") trava 60 s
(o timeout de query do Baileys), e enquanto a fila não esvazia nada chega ao
vivo nem os acks das enviadas. Ligado `groupsIgnore=true` na instância às
12h01 (`POST /settings/set/apacademia`): o backend já descartava `@g.us`
(`webhook.js`), e a Evolution passa a recusar grupo sem tentar decifrar.

**🚨 12h03: o aparelho foi removido.** A fila destravou (25 recebidas em
1 min) e as falhas de decifrar subiram de ~1/min para 74 em 40 s — cada uma
manda pedido de reenvio ao remetente e ao celular. Às 12h03:20 o servidor
mandou `stream:error code=401 conflict type=device_removed`, e a instância
foi a `close`. **Era a Meta restringindo o número** (confirmado pelo
responsável em 15/11). O que ela viu antes disso: as 23 respostas da Leia em
36 s às 11h55 e a rajada de pedidos de reenvio. A fila de envio
(`wa_message_queue`) estava vazia; 9 conversas viraram handoff por "Falha
técnica" no instante da queda. A correção do lado do envio está na seção
acima.

**Para voltar:** parear pelo QR do painel com o celular do número. Pareamento
novo começa com sessões Signal limpas (as antigas estavam corrompidas: os
`Bad MAC` incluíam mensagens sincronizadas do próprio celular) e sem a fila
offline de 20 h, que fica só no celular, como em 06/11. Antes, conferir no
celular se a conta não está **restrita** (14/10). Depois de parear, a prova
de que o patch resolveu é passar dos 50 min sem `stream errored out`:
`docker logs -f evolution-api | grep "stream errored"`.

**Pendências.**

- O `whatsapp-monitor.js` só olha `state` e não vê este caso. Sinal barato:
  `connection.update` indo a `connecting` e voltando a `open` mais de uma vez
  em 2 h, ou enviada da Leia sem `SERVER_ACK` depois de alguns minutos.
- Ao atualizar o Baileys de verdade (rc13+), conferir se o upstream já
  incorporou a correção e tirar o patch.

## O repasse da experimental marcada pela Leia (10/11/2026)

Decisão do responsável: todo agendamento da Leia passa a um consultor, que
confirma a aula e segue a venda; a Leia fica na cobertura. Até aqui ela marcava
e não repassava (o prompt dizia "não transfere"): de 10/09 a 10/11, 41 pessoas
com experimental marcada por ela, 23 sem consultor antes da aula, 13 sem
mensagem de gente nenhuma. Caso de partida: Luciana, (11) 95438-1997, 30/10 —
escolheu a Assinatura, ganhou aula na terça, não veio, e a primeira mensagem
de consultor saiu em 09/11.

- **Não é handoff comum.** `transferir_para_humano` cala a Leia, e conversa
  calada perde a régua da aula (lembrete e pós-aula). O repasse é uma linha em
  `wa_human_handoffs` com prefixo `[experimental]` e a conversa **ativa**:
  a Leia segue respondendo até um consultor falar.
- **Onde nasce:** `agendar_aula_experimental` (`ai-tools.js`), depois de o EVO
  aceitar, por `atendimento.repassarExperimental`. A tool ganhou o argumento
  obrigatório `resumo_para_consultor`, que vai no briefing. Aula que "já
  estava" não repassa de novo; aula remarcada substitui o repasse anterior.
- **Onde aparece:** terceiro cartão do painel, "Experimental — falta o
  consultor" (`experimentaisParaConfirmar`), e o briefing no fio da conversa.
  Sai sozinho quando um consultor escreve na conversa (painel ou aparelho) ou
  o lead fecha; o botão "Já confirmei" tira quem foi confirmado por ligação ou
  no balcão (`POST /crm/api/atendimento/repasses/:id/resolver`). Janela de 14
  dias. Regras puras em `repasse-regras.js` (10 testes; 353 no total).
- **Achado no caminho, corrigido junto:** handoff de quem já passou de
  "Aguardando consultor" (com experimental marcada, ou "Com consultor")
  **não aparecia em cartão nenhum** — `aoAbrirHandoff` só avança a etapa, e a
  fila é pela etapa. 35 casos desde 10/09 só com aula marcada (cancelar,
  remarcar, "URGENTE, aula é hoje"), 10 sem resposta. `filaDeConsultor` agora
  soma os handoffs abertos com a conversa calada e sem fala de consultor
  depois (`handoffsSemConsultor`). No dia da mudança, 2 apareceram: o recado
  do festival da natação infantil (07/11) e a Nilza procurando a Shirlei.
- **Prompt:** `vendas.md`, seções "Próximo passo" e "Agendamento de aula
  experimental" — a Leia avisa que alguém da equipe vai falar para confirmar e
  não chama `transferir_para_humano` por isso.

**No ar desde 10/11/2026:** deploy de `7e2ef12` às 9h54 e prompt publicado às
9h55 (backup em `data/backups/prompt-vendas-2026-11-10T12-55-50-013Z.md`). O
banco tinha exatamente a versão de 25/10 antes. Sem migration. O alerta de gerência `handoff_parado` continua pela etapa: não
avisa repasse parado nem os handoffs que só agora aparecem no cartão.

### Aula remarcada no balcão e lembrete da aula de hoje (10/11/2026)

- **Remarcação que o sistema não via.** A Gabrielly ((11) 99375-3764, lead
  1268) faltou à experimental de 31/10 — "Falta" no EVO —, e a Catia remarcou
  para 14/11 no mesmo dia. Remarcar é só reservar outra sessão (a aula já foi
  vendida), e reserva não tem webhook (`ActivityEnroll` nunca chegou, e a
  remarcação não gera `NewSale`): o lead ficou com 31/10, e o gerente recebeu
  "Aula feita sem desfecho" em 03/11.
- **A aula é conferida no EVO nos momentos em que importa** (decisão do
  responsável, no lugar de uma varredura periódica):
  `evoSync.conferirAulaMarcada`, regra pura `situacaoDaAula` em
  `aula-regras.js`.
  - antes do lembrete e da conversa pós-aula (`followup-worker.js`,
    `enviarUm`);
  - no horário da aula (`conferirAulasNaHora`, no ciclo de 10 min do
    follow-up, das que começam em 20 min às que começaram há 30, uma vez
    cada; fora da janela de contato também — é leitura);
  - antes de qualquer aviso de aula à equipe (`gerencia.avisar`: o alerta
    "aula passou sem desfecho" e os avisos de aula, só os que vão mesmo para
    alguém).
  Uma chamada `GET /api/v2/activities/member/sessions` por cadastro do lead;
  a busca pelo celular (até 3 cadastros) só antes de dar a aula por
  cancelada — a aula do filho fica no cadastro dele. EVO fora: tudo segue
  como antes.
  - **mantida** → nada. Se a aula já passou e há outra marcada depois, a
    régua passa para a próxima (a segunda experimental).
  - **remarcada** → a régua da aula velha sai, a nova é registrada com a
    régua dela, e o aviso daquela aula não sai.
  - **cancelada** (a sessão sumiu, ou levou falta antes de começar — é como
    o EVO mostra a reserva desfeita) → a régua sai,
    `experimental_status = 'cancelada'` (sem migration: a coluna é texto e
    já previa o valor), evento `experimental_cancelada`, e a próxima ação do
    consultor vira "combinar outra data". Aula cancelada não conta como
    "tem aula por vir" (`temAulaPorVir`) e não gera alerta nem aviso.
  - Registrar aula nova (`aoAgendarExperimental`) passou a cancelar a régua
    da anterior — lembrete velho e sondagem de "o que falta decidir".
  Conferido só lendo em 10/11, com as 22 aulas de ±14 dias: 20 mantidas, 2
  remarcadas (a Gabrielly para 14/11 11h e o Guilherme, lead 1168, para
  Funcional Kids 10/11 16h25), nenhum cancelamento falso. **Os dois não
  foram corrigidos à mão** (a gravação foi bloqueada). O do Guilherme acertou
  sozinho às 10h04 de 10/11, na conferência antes do aviso à equipe: o lead
  passou para Funcional Kids 10/11 16h25, a pós-aula da natação foi
  cancelada, a nova ficou para 11/11 10h, e nada foi enviado a ele. A
  Gabrielly não tem mais nenhum momento pendente (régua da aula de 31/10
  encerrada, avisos já dados): o lead dela só muda com uma conferência à mão
  (`conferirAulaMarcada(1268)`) — daqui para a frente, a pós-aula ou o aviso
  de "sem presença" pegariam a remarcação.
- **A presença voltou a ser lida da sessão do EVO**, com as regras do
  responsável: presença em aula finalizada (à mão ou automática) = veio;
  falta vista antes das 22h = não veio; falta vista depois = indeterminado
  (a virada do dia dá falta a toda oportunidade). Ver "A presença da aula
  experimental", mais abaixo. A conversa pós-aula usa o roteiro de falta
  ("ofereça remarcar") quando a falta foi vista a tempo.
- **O alerta não diz mais "aula feita" sem presença.** "Aula feita sem
  desfecho" virou "Aula passou sem desfecho", e o detalhe diz "presença
  registrada", "falta registrada" ou "presença não confirmada"
  (`presencaDaAula`); os avisos de aula `sem_presenca` e `sem_desfecho` da
  coordenação idem, e o painel ganhou os selos "faltou" e "cancelada no EVO".
- **Lembrete não sai no mesmo dia da marcação** (`lembreteNecessario` em
  `followup.js`) — nem para a aula de hoje, nem para a de amanhã cujo
  lembrete cairia ainda hoje. Seis casos no histórico: a Joyce (lead 1421),
  marcada às 7h25 para as 19h15, recebeu o lembrete às 9h08; os outros cinco
  eram aula do dia seguinte (ex.: marcada às 14h38, lembrete às 19h45 do
  mesmo dia). Os 4 lembretes pendentes em 10/11 caem em outro dia e não
  mudam. Testes: 375 no total.

## Os encontros de meta pelo WhatsApp (06–07/11/2026) — no ar e ligados

Decisões do responsável (Prescrev 062 e 063): o encontro de meta é uma
conversa de 10 minutos com o professor responsável, durante a sessão de
musculação ou de natação adulto, e se marca aqui, sem passar pelo professor.

- **A grade** (`grade-sessoes.js`, rota assinada `/acompanhamento/grade`): a
  agenda do EVO das próximas duas semanas, de segunda a sexta, uma aula por
  dia da semana e início, com capacidade e instrutor. O Prescrev monta dela a
  tabela "Horários de encontro de meta", em que a coordenação diz quais
  horários podem ter encontro e com quem.
- **O convite** (`encontros.js`, `convidarParaEncontros`): 3 dias antes da
  semana do encontro, uma vez por aluno e semana, só inscrição ativa, na
  janela de contato e com cota no teto. O texto vem pronto do Prescrev
  (`/api/acompanhamento/encontros-aluno?tipo=convites`, lida no máximo uma vez
  por hora), com o horário em que o aluno costuma treinar. Sai como
  `bot:acompanhamento`: a resposta vai à Leia.
- **A Leia marca** (`horarios_do_encontro`, `marcar_encontro`,
  `desmarcar_encontro` em `ferramentas.js`, executadas por
  `ferramentaDoEncontro`): o Prescrev confere a vaga e grava; depois a sessão
  do EVO se reserva com `reservarEmSessao(..., origem: 6)`. A origem 6 é a
  única que passa da janela de 48 h do app (testado em 06/11 no cadastro
  14622: de 0 a 5, "Activity out of booking hours"). Remarcar cancela no EVO
  a sessão da marcação anterior; a sessão que o aluno já tinha marcado
  sozinho não se reserva nem se cancela. A cópia da ficha passa a dizer o
  marcado até o próximo carregamento. Seção "O encontro de meta: você marca"
  no prompt.
- **Cancelar no EVO** (`cancelarReservaEmSessao`): `change-status` com status
  2 libera a vaga, mas a reserva fica como "Falta" nas sessões do membro. O
  Prescrev registra o cancelamento (`acao=evo`) e não conta essa falta.
- **O professor** (`avisarAgendaDeEncontros`): os encontros do dia no começo
  do turno, e o que entrou ou saiu depois, como a agenda de testes
  (`bot:agenda_encontros`). **A véspera** (`lembrarVesperaDosEncontros`): o
  lembrete ao aluno.

Liga e desliga com `ACOMPANHAMENTO_ENCONTROS` (padrão `false`; `true` no `.env`
do VPS desde 07/11/2026). Testes: `encontros.test.js` e `grade-sessoes.test.js`
(343 no total); casos `encontro_*` na `scripts/bateria-acompanhamento.js`,
rodados com o modelo em 06/11. Formato da rota do Prescrev:
`ENCONTROS_VERSAO_LIDA` (1), junto com `ENCONTROS_VERSION` de lá.

## Os avisos da avaliação física (03/11/2026) — em simulação

Decisão do responsável: quem compra a avaliação recebe pelo WhatsApp o link
do questionário e o preparo; 3 dias antes, o horário e o preparo (o link só
se o questionário não chegou ao Prescrev); na véspera, o lembrete com o
preparo e até quando desmarcar sem a taxa de não comparecimento, de R$ 30
(12 h antes; até 03/11 o cartaz a chamava de "remarcação"). Sem a
palavra "anamnese".

**De onde vem cada coisa.** O EVO não avisa o agendamento: `ActivityEnroll`
nunca chegou, e a sessão de avaliação é avulsa (`idConfiguration: 0`), fora da
grade da API — só aparece nas sessões da pessoa. Então:

- **A compra:** o webhook `NewSale` com o serviço "AF E CONSULTORIA" (id 83,
  quase sempre R$ 0, 2 unidades; 56 vendas até 03/11). A "REMARCAÇÃO AF E
  CONSULTORIA" não conta. Venda guardada há mais de 2 dias (reprocessamento)
  não avisa; uma compra por pessoa a cada 30 dias.
- **A data:** duas automações do CRM do EVO, com envio por webhook para
  `/webhook/evo`, em relação à data agendada da atividade "AVALIAÇÃO E
  CONSULTORIA AVULSA" (id 9): 3 dias antes e 1 dia antes. **O nome da
  automação precisa ter "avaliacao"** (`AVALIACAO_ROTULO_AUTOMACAO`, sem
  acento conta igual). A automação traz a pessoa; a sessão (dia, hora,
  professor) sai de `sessoesDaPessoa`. A dos 3 dias já marca a véspera.
- **O questionário:** a rota assinada nova do Prescrev
  `/api/acompanhamento/questionario` (`questionarioRecebido`), pelo cadastro
  vinculado ou pelo e-mail, nos 60 dias antes da avaliação, na hora do envio.

**Quando sai.** Na janela de contato. A véspera é o `horarioDoLembrete` da
aula experimental com 13 h de antecedência (ganhou o parâmetro
`antecedenciaMinMs`; sem ele, o de sempre): a de segunda recua para o sábado,
porque segunda de manhã o prazo de desmarcar já passou. Na hora de sair,
confere de novo: prazo, supressão, a sessão ainda na agenda no mesmo horário
(remarcada é outra sessão, e a automação a anuncia), o da compra há menos de
24 h (o dos 3 dias cai). Com consultor na conversa, **não espera** (decisão de
03/11): a resposta do cliente continua com ele, em modo humano. Sai como `bot:avaliacao`, **fora do teto do número** (decisão de
03/11, no dia em que 34 follow-ups represados bateram o teto às 10h17: o
lembrete da véspera esperaria atrás deles), e
o contato novo vira `tipo_contato: 'aluno'`.

- Código: `avaliacao-avisos-regras.js` (puro: textos, quando, reconhecer),
  `avaliacao-avisos.js` (grava e envia), `avaliacao-worker.js` (5 min), ganchos
  em `evo-sync.js` (`NewSale` e `processarAutomacaoDoCrm`).
- Tabela `aval_avisos` (migration **022**): uma linha por aviso, com o texto
  e o motivo de quem não saiu.
- Base: `operacional-adulto.md` ganhou o preparo, o link, o prazo de
  desmarcar e as mensagens automáticas; `acompanhamento.md`, desmarcar
  avaliação na lista do que vai ao consultor.
- Testes: `avaliacao-avisos-regras.test.js` (23; 313 no total).

**Para ir ao ar:** rodar a 022; deploy do Prescrev (a rota nova), depois
daqui. Nasce em **simulação** (`AVALIACAO_AVISOS_ENVIO=false`): cada aviso
chega à hora como `simulado`, com o texto em `aval_avisos.texto`. Criar as
duas automações no CRM do EVO. Ligar o envio é decisão do responsável:
`AVALIACAO_AVISOS_ENVIO=true` no `.env`.

## Feriados, recesso e avisos da gerência só em dia útil (01/11/2026, à noite)

Reclamação do responsável: a Leia mandou o painel para a gerência no fim de
semana. E não havia feriado em lugar nenhum — 02/11 (Finados) teria
follow-up, campanha e acompanhamento como numa segunda comum.

- **`src/lib/feriados.js`** (novo): nacionais (com 20/11), Carnaval (segunda
  e terça — a academia não abre), Sexta-feira Santa, 09/07, 25/01, Corpus
  Christi, e `RECESSOS` — **21/12/2026 a 03/01/2027**. Extras pontuais em
  `FERIADOS_EXTRA` (env, opcional).
- **Janela de contato** (`followup.js`): feriado não tem janela, como o
  domingo. Vale para tudo que usa `janelaDoDia`/`dentroDaJanela` — follow-up,
  campanha, fila, acompanhamento, relatórios. O que vence no feriado vai para
  a próxima abertura (o laço olha até 31 dias por causa do recesso).
- **Gerência** (`gerencia-regras.js` `diaUtil`, `gerencia.js` `avisar`):
  avisos só de segunda a sexta, fora de feriado. O sábado dos CLIENTES
  continua 9h–13h.
- **Leia:** `atividades.md` ganhou o treino no estilo HYROX (prescrito na
  sala de musculação). Complemento do responsável: vai na ficha de treino,
  há desafios periódicos, vale a partir do Performa, sem nível mínimo.
- **Leia sabe dos dias fechados:** `informacoes-gerais.md` ganhou "Feriados e
  recesso" (recesso 21/12/2026–03/01/2027, Carnaval, feriados). **Ao mudar o
  recesso de um ano, mexa nos dois lugares:** `RECESSOS` em `feriados.js` e
  esse trecho da base.
- Testes: `feriados.test.js` (290 no total).

## O relatório em PDF no WhatsApp do aluno (30/10/2026, à tarde)

Decisão do responsável: o Relatório 1 e o relatório completo do Prescrev vão
em PDF a quem aceitou o acompanhamento e ATIVOU o código — o Relatório 1
assim que a pessoa ativa, o completo quando é gerado, e a versão corrigida
quando o relatório é reaberto e gerado de novo. O aceite do Prescrev ganhou a
frase "Os seus relatórios também chegam por lá, em PDF".

- **O Prescrev publica** (migration 054 de lá): o PDF do "Baixar PDF" vai a
  um bucket privado ao gerar, ou na abertura do relatório gerado, só de quem
  tem o aceite. A lista sai pela rota assinada `/api/acompanhamento/relatorios`
  (`buscarRelatorios`, `baixarRelatorio` em `prescrev.js`;
  `RELATORIOS_VERSAO_LIDA` = 1).
- **Daqui sai o envio** (`relatorios.js`): só à inscrição ATIVA (a pendente
  não), número não suprimido. Na ativação, logo depois do aceite, a qualquer
  hora (`emResposta`); no ciclo dos encaminhamentos do worker, na janela de
  contato e com cota no teto do número. Sai como `bot:acompanhamento`, com
  `sendMediaBase64` (documento) e a frase do Prescrev. De cada relatório, só
  a versão mais nova; "corrigida" só para quem recebeu a anterior. O que saiu
  fica em `acomp_relatorios` (migration **021**); envio que falha tenta de
  novo até 3 vezes.
- Testes: `relatorios.test.js` (6; 281 no total).

**Para ir ao ar:** rodar a 021 aqui e a 054 no Prescrev, deploy do Prescrev
primeiro (a rota nova), depois daqui. Nada novo no `.env`. Sem a 021 o
worker avisa no log e não envia.

## A Leia não responde por cima da consultora (30/10/2026)

Reclamação do responsável: a Tais ((11) 98425-0461) agradeceu à Shirlei às
9h57 e a Leia respondeu às 9h58. A Shirlei tinha respondido pelo painel às
9h56 e clicado em "Devolver para a Leia" logo em seguida — as consultoras
usam o botão como "encerrei", e para tirar a conversa do cartão
"aguardando resposta". Em 09/10, na mesma conversa, a devolução veio 5 s
depois da resposta. Nos 60 dias até 30/10 foram 176 respostas da Leia menos
de 6 h depois da fala de um consultor, 96 delas em menos de 10 minutos.

- **A vez do consultor** (`consultor-regras.js`, `vezDoConsultor` no
  `webhook.js`): até `AGENTE_VEZ_DO_CONSULTOR_HORAS` (padrão 6; 0 desliga)
  depois da última mensagem `human:*` da conversa, a resposta do cliente é
  do consultor. Despedida ("obrigada", "ok obg", "Obrigada Shirlei!", 👍)
  fica sem resposta e a conversa segue devolvida; o resto volta a modo
  humano, com o nome de quem atendia, e cai no cartão "aguardando
  resposta". Se o consultor terminou com pergunta, até "sim" é dele.
  Reaplicada aos 60 dias: 90 respostas viram silêncio, 86 voltam ao
  consultor, 125 seguem com a Leia (fora da janela).
- **O aviso do botão** (`crm.html`): "Devolvida para a Leia. Se o cliente
  te responder nas próximas 6 h, volta para você."

**Deploy de `6193124` em 30/10/2026 às 14h22.** Sem mudança no `.env` da
VPS: a janela de 6 h é o padrão do código, conferido dentro do container.

## Painel gerencial, funil limpo e duplicatas barradas (29/10/2026, à tarde)

Pedido do responsável depois de ver 254 atendimentos "com a Leia e
consultores": a verificação achou 289 de venda abertos, 61% sem mensagem
havia mais de uma semana. Três defeitos e uma tela nova:

- **Fila do encerramento entupida** (`followup-worker.js`,
  `encerrarSemResposta`): lia só as 50 linhas mais antigas, e as 50 eram de
  quem respondeu à segunda rodada — que casa o filtro para sempre. Os 41 que
  deviam virar `perdido` estavam nas posições 51–94. Agora lê a fila
  inteira, julga a rodada mais recente de cada lead e confere "respondeu
  depois?" numa consulta só.
- **Contato fantasma pelo identificador oculto** (`webhook.js`): a mesma
  mensagem chegava pelo número e por `…@lid` (mesmo id), e a cópia virava
  contato e lead. Agora a mensagem por `@lid` responde 200 à Evolution,
  espera 15 s e é descartada se o id já entrou. Há conversa só por `@lid`
  (a Camilla, 13 mensagens), por isso não se descarta o endereço.
- **Limpeza única** (`scripts/limpar-funil.js`, rodado com `--valendo` na
  tarde de 29/10, autorizado pelo responsável): 14 fantasmas e conversas da página de teste finalizados fora da
  venda (contato "outro"), 80 travados — última mensagem nossa há mais de 14
  dias — dados como perdidos ("Sem resposta do cliente há mais de 14 dias").
  Venda aberta: 289 → 195. Os 44 em que o CLIENTE falou por último ficaram
  para a equipe.
- **Aba Gerência** (só admin; `gerencia.js`, `gerencia-regras.js`,
  `gerencia-worker.js`, rotas `/crm/api/gerencia*`): situações que pedem o
  gerente (cliente sem resposta, pedido de consultor sem dono, aula vendida
  sem horário, aula feita sem desfecho, próxima ação vencida — cada uma com
  liga/desliga e limite), aulas experimentais (próximas, com lembrete e quem
  será avisado; últimos 14 dias com presença e desfecho), desfechos do
  período (aula → venda, motivos de perda) e o quadro de avisos por
  WhatsApp: números do gerente e da coordenação, horário, e regras de aula
  por idade, atividade, dia da semana e momento (marcada, véspera, no dia,
  sem presença, sem desfecho em N dias). Configuração e registro do que já
  foi avisado em `crm_controle` (`gerencia:config`, `gerencia:avisados`),
  sem migration. **Os avisos nascem desligados.** Os números cadastrados
  ficam fora do funil nos dois sentidos (`ehDestinatario` no webhook), e o
  aviso sai como `bot:gerencia`, fora do teto do número e da régua de
  silêncio. Situação com mais de 7 dias aparece no painel e não vira
  mensagem. `GERENCIA_MINUTOS` (padrão 10) é opcional.

**Deploy de `db9b6a7` em 29/10/2026 às 17h40.** Os 41 que a fila entupida
não alcançava já tinham sido fechados antes, às 16h30–16h40, pelo worker
antigo: a limpeza tirou da frente da fila os que a ocupavam. Resultado do
dia: venda aberta de 289 para 154; "em conversa" + "com consultor" de 254
para 137.

Achado no caminho: nas 22 aulas experimentais dos últimos 30 dias, nenhuma
tem presença registrada — o aviso "aula experimental realizada" do EVO
quase nunca chega. O painel diz isso; resolver é fechar a aula com presença
no EVO.

## A aula marcada no balcão chega ao lead; a régua de silêncio respeita a aula (29/10/2026)

Pedido do responsável depois da análise de seis conversas (Hellen, Cristiane,
Duda, Amanda, Luara, Márcia): todas tinham aula experimental marcada pela
consultora direto no EVO e nenhuma tinha a aula no lead. Daí a mensagem de
encerramento da Amanda três dias antes da aula da Emily, o "parado há 20 dias"
com conversa recente, e nenhum lembrete nem conversa pós-aula. Na mesma
análise, 149 follow-ups tinham saído fora do horário desde 15/09, quase todos
entre 0h e 0h20 de terça.

- **A (evo-sync):** a venda de R$ 0 da aula de um cadastro que nenhum lead
  conhece (ou que só um lead encerrado conhece) acha o atendimento de venda
  aberto pelo celular do cadastro e liga o cadastro a ele. Se o lead já tem
  OUTRO cadastro do mesmo celular, não troca (decisão do responsável) e
  registra a aula assim mesmo. Sem reserva na hora da venda, a aula fica em
  `crm_leads.metadata.aula_vendida`, e o worker do EVO procura de novo a cada
  ciclo (`procurarAulasVendidas`): achou, registra e arma a régua; 3h sem
  reserva, avisa a consultora pela próxima ação do lead; 7 dias, desiste.
  Regras puras em `aula-regras.js`.
- **B (régua de silêncio):** não cutuca quem tem aula futura na ficha ou aula
  vendida guardada, e pergunta ao EVO (`conferirAulaNoEvo`) antes de mandar:
  aula por vir pula o lead; aula feita desde o silêncio é registrada e vira
  "como foi a aula?". A rodada passa a contar desde a última resposta da
  pessoa — a de encerramento só sai para quem não respondeu à primeira —, com
  teto de 4 mensagens por lead. O worker cancela a cutucada se a aula chegou
  depois do agendamento, e `encerrarSemResposta` não dá como perdido quem tem
  aula depois do encerramento.
- **C (horário):** o worker só envia dentro da janela de contato, conferida
  a cada envio. A sobra do teto espera a abertura do dia.

Não resolve a Cristiane: ela tem dois cadastros de oportunidade (dois
celulares) e um de ex-aluna; as aulas do cadastro do outro celular vão para o
lead antigo dela (431). Precisa unificar no EVO.

A coluna "Parado há" do painel passou a se chamar **"Na etapa há"**: ela
sempre contou o tempo desde a última mudança de etapa (`stage_since`), não o
tempo sem conversa — e era lida como a segunda coisa. O cartão "Parados" usa
a mesma medida e não mudou.

`scripts/reconciliar-aulas.js` registra, de uma vez, as aulas FUTURAS que os
leads abertos não conhecem (simula por padrão; `--valendo` grava e arma
lembrete e pós-aula). A simulação de 29/10 às 15h achou 4: Amanda (31/10),
Maria Julia (31/10), Karina (05/11) e Marina (29/10, 15h). **Rodado com
`--valendo` em 29/10 às 15h46**, autorizado pelo responsável: as 4 aulas
registradas, o cadastro 47307 (Emily) ligado ao lead da Amanda, lembretes da
Amanda e da Maria Julia na sexta 30/10 às 10h30, da Karina em 04/11 às 17h40,
e pós-aula da Marina em 30/10 às 10h.

Testes: `aula-regras.test.js` e `followup.test.js` (246 no total). **Deploy
de `0870b3f` em 29/10/2026 às 15h50**, autorizado pelo responsável; nada novo
no `.env`, sem migration.

## O acompanhamento saiu do ensaio (29/10/2026)

O responsável declarou o início do uso real. No `.env` da VPS:
`ACOMPANHAMENTO_DRY_RUN=false`, `ACOMPANHAMENTO_ENCAMINHAMENTOS_REAIS=true` e
`ENVIO_TETO_DIARIO=38` (D5 do PLANO_ACOMPANHAMENTO.md do Prescrev), com o
container `backend` recriado — o log de partida passa a dizer "ENVIO REAL
ligado". O que muda: a rodada do dia (`ensaio.js`, modo `envio`) grava
'pendente' para quem tem inscrição ATIVA e `envio.js` manda na hora prevista;
os avisos da régua e da Leia abrem encaminhamento de verdade (briefing ao
professor com EQUIPE e horário, senão à coordenação de plantão). O histórico
e a verificação da atividade são por modo: o primeiro dia em `envio` começa
sem histórico.

Estado na virada: 1 ficha completa publicada pelo Prescrev (as outras 26
faltam relatório entregue, código ou vínculo do EVO); 1 inscrição, a da
Claudia, PAUSADA pela Leia desde 15/10 (quem respondia se identificou como
Lucas); só o master com EQUIPE ativado — todo encaminhamento vai a ele até os
professores ativarem EQUIPE e terem horário no Prescrev. Os comentários de
`config.js` e `.env.example` que diziam que o worker recusa `DRY_RUN=false`
eram da A2 e foram corrigidos: desde a A5c é o envio real.

## A catraca todo dia, as sessões no domingo (M5 do plano dos modelos, 28/10/2026)

O AQUAP passou a rodar as sessões da Evo UMA vez por semana (a automática de
domingo, 02:00; a manual só recupera a que falhou) e a gravar a catraca todo
dia (`public.evo_entries`). O Prescrev lê a presença da catraca
(`comportamento.fonte: 'catraca'`, `ate` = véspera da carga) e publica a
rodada de sessões: `ficha.agenda.rodada` e, no topo de `/fichas`, `sessoes`
(ciclo, `semana_ok`, rodada, `ultima_tentativa`). A régua:

- **Atividade combinada** (modalidade sem agendamento, ciclo em risco, mínimo
  cumprido, não marca no app): só com `verificaAtividade` (`decidir`), que o
  ensaio liga uma vez por rodada — a do ciclo de hoje, ainda não verificada
  neste modo (marcador `acomp:atividade`). O domingo não tem janela: a da
  automática verifica na segunda. Os treinos do app (`treinosDoAluno`, uma
  chamada ao EVO por aluno) só se buscam nesse dia; nos outros, vale a última
  leitura (`acomp_treinos`), sem chamada.
- **Lembrete de agendamento pela catraca**: na QUARTA (a terça só se conhece
  na quarta, pela carga de 01:00), para quem nas 3 primeiras semanas não
  entrou na segunda nem na terça; período seguinte ao habitual.
- **Retorno pela catraca**: a volta é `fase.retornou_em` ou a última entrada
  depois do aviso; sai o modelo sem `{atividade_retorno}`. A **ausência** do
  aviso do EVO é contradita também pela última entrada na catraca.
- **Aviso de falha** (`aviso-sessoes.js`, decisão 20): a cada ciclo do worker,
  a partir de domingo 07:00, `?so=sessoes` no Prescrev até a semana se
  resolver; sem rodada bem-sucedida, uma mensagem ao responsável
  (`ACOMPANHAMENTO_AVISO_SESSOES_TELEFONE`, padrão 5511982592538) com o motivo,
  e outra quando a manual recupera. É de operação: sai também em ensaio.

Testes: `regua.test.js` e `aviso-sessoes.test.js` (219 no total).

## As condutas ao professor (M3 do plano dos modelos, 28/10/2026)

O Prescrev publica, junto dos modelos, o catálogo das condutas
(`condutas`: código, sinal, destino, gatilho, texto, `carga_do_dia`), e a
ficha diz quais valem hoje (`ficha.condutas`: código e referência). A régua
só lê: `avisosDaEquipe` recebe o catálogo (`decidir({ condutas })`, de
`carregarModelos` no ensaio) e abre um aviso por conduta de gatilho `ficha`
— a de ausência só com a carga de hoje ou de ontem —, e põe a de gatilho
`regua` (o ciclo em risco) junto do aviso que já existia. O aviso leva
`conduta` (a linha "*Conduta:*" do briefing, `textoDoBriefing`) e `destino`;
o de destino `consultor` vai à coordenação até a M5 trazer o consultor
responsável do EVO, e o histórico diz por quê. A chave do encaminhamento
continua `regua:cliente:codigo:referencia`: uma vez por referência. Sem o
catálogo (Prescrev de antes da M3), nada muda. Testes: `regua.test.js` e
`comandos.test.js`.

## A régua dispara as mensagens da M2: degrau, ativação, lembrete, resultado (27/10/2026)

**28/10/2026:** depois da revisão do responsável, a modalidade sem
agendamento ganhou um aviso à equipe (`sem_agendamento`, em
`avisosDaEquipe`, em todas as trilhas): vai a quem já recebe os
encaminhamentos do aluno (`destinoDoAluno`) e pede que ele avise o professor
responsável pela modalidade — ninguém guarda esse responsável, e o
`instructor` das sessões do AQUAP é de quem tem aula marcada, que aqui não
há. A situação passa `modalidades_sem_agenda` (a conta, não é marcador) nos
valores, para o plural. O prompt da Leia ganhou as regras da revisão
(frase com verbo, sem supor o motivo, "tão" não, qualquer modalidade,
contexto primeiro); o guia completo é o `prompts/comunicacao.md` do Prescrev.

M2 do `PLANO_MODELOS.md` do Prescrev. Os modelos passaram à **versão 2**
(`MODELOS_VERSAO_LIDA` = 2): cada rotina diz onde vale por `semanas`, `fase`
e `degrau`, e há situações novas. `camadasDe` (em `regua.js`) usa o mais
específico que casa — a semana do início (`fasesDaFicha` lê
`comportamento.semana`), a fase, o degrau —, e o genérico só quando nada
casa; o rodízio é dentro de cada camada.

Na revisão do responsável (27/10/2026) a linguagem mudou: com o aluno,
frases conjugadas, informal, estilo influente; a trilha de adesão sem número
— e o prompt da Leia (`src/prompts/acompanhamento.md`, "O tom da trilha")
diz o mesmo para a conversa. Com o professor, assertiva e positiva: os
textos dos avisos em `avisosDaEquipe` (e o das três sem resposta) foram
reescritos assim. As situações novas, todas lendo a ficha:

- `primeira_ida`: na ativação, a ficha diz `fase.ativacao_etapa`
  'lembrete' (3º dia aberto sem ida). Uma por entrega. Aos 7 dias
  ('nunca_veio'), nada ao aluno e o aviso `nunca_veio` à equipe, um por entrega.
- `lembrete_agendamento`: nas 3 primeiras semanas (a ficha diz
  `fase.lembrete_agendamento`), nada agendado na semana inteira; na terça
  (manhã/tarde) ou quarta (noite). A decisão leva `periodo_envio` — o
  período seguinte ao habitual — e `ensaio.js` o passa a `horaPrevista`.
  **Exige a agenda carregada hoje**: com o sync semanal, não sai, e o motivo
  diz (é a M5 do AQUAP).
- `resultado_reavaliacao`: `ficha.reavaliacao_pronta_em` (o relatório da
  reavaliação gerado), até 7 dias depois, uma vez. Sem número (decisão 9).

`primeira_ida` e `lembrete_agendamento` são empurrões (`freioDoEmpurrao`):
não saem no dia seguinte a outra mensagem nem passam do teto da fase. O que
decide pela falta quer a carga de hoje ou de ontem (`AGENDA_DO_DIA_DIAS`).

`render.js`: `{presencas_quinzena}`, `{presencas_mes}`, `{semanas_ativas}`
(do comportamento) e `{dia}`, `{hora_combinada}` (a próxima sessão da agenda)
só com a carga de até 2 dias e as contagens de 2 para cima; `preencher` agora
recusa texto que ainda tenha chaves depois de preenchido (`{Nome}`,
`{presencas_14}`). Rótulos novos no `crm.html`. 78 testes em `regua.test.js`.
**O deploy daqui vai junto com o do Prescrev** (modelos v2): um sem o outro,
o APAC recusa os modelos e roda sobre a cópia. Sem commit nem deploy até o
responsável revisar a semente. Continua em ensaio.

## A régua do acompanhamento lê as fases da ficha v4 (27/10/2026)

M1 do `PLANO_MODELOS.md` do Prescrev. A ficha passou à **versão 4** e traz
`comportamento` — fase, degrau, cadência e teto da fase, ausência por tempo —
calculado lá (`fases.ts`), das sessões do AQUAP até o dia da carga. Aqui,
`regua.js` só lê (`fasesDaFicha`) e aplica: cadência da fase no lugar da da
trilha (nula na ativação: sem rotina); teto da fase; a rotina não sai se já
saiu situação na semana, se o aluno respondeu hoje ou ontem (`ultimaResposta`,
que `ensaio.js` passa) ou se a ausência está em silêncio ou porta aberta;
situação nova `porta_aberta` (uma por ausência; o modelo vem na M2 — sem ele,
é pulada e a rotina continua calada); `limiteAusencia` é o prazo da ficha, 10
dias para todos (era 14 ÷ frequência). `candidatosDe` escolhe a rotina pelo
degrau quando os modelos trouxerem `degrau`/`fase` (M2) e cai nos genéricos.
`FICHA_VERSAO_LIDA` = 4: **o deploy daqui precisa ir junto com o do
Prescrev**, ou a busca das fichas recusa a versão nova. Testes em
`regua.test.js`. Código no branch, **sem commit nem deploy** até o
responsável dizer. Continua em ensaio (`ACOMPANHAMENTO_DRY_RUN=true`).

## O funil passa a contar as vendas por canal (26/10/2026)

Pedido do responsável, depois de uma análise do funil: separar as vendas de
quem chegou pelo **WhatsApp** das de quem foi atendido no **balcão** (recepção,
telefone, e-mail — tudo o que não é WhatsApp), e saber quantos atendidos pelo
WhatsApp foram à academia.

**Estado em 26/10/2026, 17h36: no ar.** Migration 020 aplicada pelo responsável,
deploy de `a576775`, reconstrução `--valendo` rodada sem erro. Conferido no
banco: 168 vendas em `crm_vendas`; ganhos 19 → 52; receita dos ganhos
R$ 91.561,74; conversão sobre decididos 13,6%; 271, 768 e 843 perdidos com a
nota de correção; 4 conversas pós-aula na manhã seguinte às 10h.

⚠️ **Próximo a conferir:** o primeiro aviso das automações novas do CRM (chegam
de madrugada, ~5h). Ver em `crm_evo_webhook_events` o `event_type` da versão
"cliente" da aula realizada e se `person` traz `idProspect`/`idMember`/`phone`
como a regra espera.

### O que a análise achou

| Problema | Efeito no painel |
|---|---|
| `metricasFunil` lia `crm_leads` sem paginar; o PostgREST corta em 1.000 linhas e já eram 1.174 | 191 leads abertos em vez de 290; as linhas que sumiam eram as mais mexidas |
| O painel não tinha período: "abertos/parados" eram o momento, "ganhos/conversão" o acumulado desde 22/08 | números de naturezas diferentes lado a lado |
| O valor da venda era lido de `detalhe.saleValue`, que não existe (está em `saleItens[].saleValue`) | receita sempre R$ 0 |
| Qualquer venda que não fosse experimental fechava o lead como ganho | 3 ganhos falsos (touca, venda vazia) |
| A venda de balcão chega com o número de ALUNO novo e `idProspect` nulo; o lead só conhecia o prospect | de 56 vendas a novos/ex-alunos que falaram pelo WhatsApp, só 20 eram ganho |
| A leitura de presença mandava `idMember` + `idProspect` juntos (o EVO recusa: 400) e descartava presença lançada depois das 22h | nenhuma presença lida em 28 aulas; os consultores FINALIZAM as aulas normalmente |

### O que mudou

- **`crm_vendas`** (migration 020): uma linha por venda de plano pago (`NewSale`
  com contrato acima de R$ 0), classificada na chegada em `src/services/vendas.js`:
  comprador (`novo` · `ex_aluno` · `aluno_ativo`), canal (`whatsapp` · `balcao`),
  vendedor (`idEmployeeSale` → nome), origem do EVO (`saleSource` 1 balcão,
  7 integração). As regras puras estão em `vendas-regras.js`, com testes.
  - Ex-aluno: sem contrato pago há `EVO_MESES_REATIVACAO` meses (3, o mesmo da Leia;
    o responsável lembrava 6 e não respondeu — é só mudar a variável).
  - WhatsApp: atendimento aberto na hora da venda, ou criado nos 60 dias antes.
  - Custo: zero consulta para cliente novo (o `CreateMember` chega antes, com o
    celular); 1–2 para quem já tinha cadastro de aluno; funcionários 1×/dia.
- **O atendimento que a venda fecha** (`escolherLeadDoGanho`): o aberto de venda →
  ganho; ganho sem valor → recebe o valor; para novo/ex-aluno, o mais recente
  dos 60 dias (venda antes de relacionamento) → ganho, inclusive o que a régua
  deu por perdido. Renovação não reabre nada. **Aluno ativo com atendimento de
  venda aberto conta como ganho** — na reconstrução são 4 (512, 287, 919, 1127).
- **`CreateMember`** liga o número de aluno ao atendimento aberto pelo celular.
- **Automações do CRM 2.0** (ativadas pelo responsável em 26/10, ação Webhook):
  "Aula experimental realizada" (oportunidade e cliente) e "Cadastro de
  oportunidade". `processarAutomacaoDoCrm` (evo-sync.js): a primeira move o lead
  para **Experimental realizada** e grava o evento `experimental_realizada`; a
  segunda liga o prospect ao lead pelo celular. O nome da versão "cliente" não
  estava na documentação — a regra casa pelo final (`trial_class_completed`).
  ⚠️ Nenhum evento delas tinha chegado até o fim do dia 26/10; o primeiro confirma
  o formato.
- **A consulta à aula saiu** (pedido do responsável). A conversa pós-aula da Leia
  sai na **manhã seguinte às 10h** (`horarioDoPosAula`) e lê o evento
  `experimental_realizada`; sem aviso, usa o roteiro de presença desconhecida
  (nunca afirma falta). `presencaNaAula` foi removida; `sessoesDaPessoa` manda um
  número só.
- **Painel**: seção "Desempenho do período" (este mês · mês passado · 90 dias):
  vendas por canal, renovações à parte, parte do WhatsApp, cadastros no balcão,
  funil do WhatsApp (coorte: atendimentos → experimental → foi à academia →
  comprou) e tabela por vendedor. Os cartões "Ganhos" e "Conversão" (acumulados)
  saíram do topo. Rota `GET /crm/api/funil/periodo?de=&ate=`.
- **`metricasFunil` paginada** com `lerTodas` (src/lib/supabase.js).

### Como foi ao ar — nesta ordem (feito em 26/10)

1. **Migration 020** no SQL Editor do Supabase (idempotente).
2. **Deploy** da branch `crm-painel`. Nada novo no `.env`.
3. **`npm run reconstruir-vendas -- --valendo`** (simule antes, sem a flag). Simulado
   em 26/10: 168 vendas de plano (24/08–26/10); **ganhos 19 → 52**, conversão sobre
   decididos 5,4% → 13,6%; 271, 768 e 843 viram perdido com explicação (cada um tem
   um atendimento mais novo); 4 conversas pós-aula remarcadas. Reaproveita o cache
   das respostas do EVO (`--cache <pasta>`).

## A condição 10x R$ 264 do Aqua Anual foi encerrada (25/10/2026)

Pedido do responsável: a condição de lançamento do Estilo Aqua Anual (10x R$ 264
no lugar de 12x) acabou. Tirada dos três lugares onde vivia:

| Onde | O que mudou |
|---|---|
| `vendas.md` (banco, `npm run prompt`) | saiu o bloco que mandava apresentar a condição no turno do Anual. Backup em `data/backups/prompt-vendas-2026-10-25T23-17-59-271Z.md` |
| `planos-e-valores.md` (disco, deploy) | a seção da condição virou uma linha: encerrada, o Anual é 12x R$ 264, e só se fala dela se perguntarem |
| `crm_campanhas.oferta` das campanhas 2 e 3 | reescrita: encerrada para todos, inclusive quem a recebeu; quem insistir que foi prometido vai para o humano. Backups em `data/backups/campanha-*-oferta-2026-10-25T23-19-03-586Z.txt` |

**Por que a oferta da campanha importava:** `campanhaDoContato` não olha o status
da campanha, só a etapa do alvo. As duas estão `concluida`, mas em 25/10 havia
**108 alvos** em etapa viva (78 em `aguardando_consentimento`, 30 em
`aceitou`/`conversando`). Um "sim" atrasado gerava a oferta com o 10x, e
qualquer mensagem deles punha o 10x no contexto como "o ÚNICO conjunto de
condições que vale para ela".

⚠️ **Os `link_checkout` desses alvos não foram tocados** (são tokens do EVO,
irrecuperáveis). Se apontam para um contrato promocional no EVO, quem clicar
pode cair nele — conferir no EVO se aquele contrato foi desativado.

## Pesquisa de satisfação pelo número alternativo (12/10/2026)

Pedido do responsável: uma pesquisa de satisfação para os **alunos adultos**,
saindo por um **segundo número** da academia, com o público vindo do EVO pela
segmentação (`crm.segmentation.batch`, o mesmo caminho das campanhas).

**Estado em 19/10/2026: o TESTE da mensagem nova está no ar desde 13h24**
(ver "O teste de 19/10"): mensagem nova, mesmo ritmo. O número foi restrito
pela segunda vez em 15/10 às 14h39 (ver "A segunda restrição, de 15/10", logo
abaixo), a restrição saiu, e ele foi pareado de novo em 19/10 às 13h09. O
plano de 150/dia mais abaixo **não vale mais**.

| | |
|---|---|
| Migration 019 | aplicada (conferida por leitura) |
| Deploy | ver o último commit da branch `crm-painel`; VPS igual ao repositório |
| `.env` da VPS | `EVOLUTION_INSTANCE_ALT=apacademia-pesquisa`, e o bloco da retomada (abaixo). Backups em `.env.bak-pesquisa-2026-10-13` e `.env.bak-retomada-2026-10-15` |
| Instância `apacademia-pesquisa` | **11 98222-6548**. Restrita em 14/10 às 10h11 e em 15/10 às 14h39:24 (as duas vezes 401 `device_removed`). **Pareada de novo em 19/10 às 13h09**, a primeira vez com o aparelho "Mac OS" + "Chrome" (falta o responsável conferir no celular, em "Aparelhos conectados") |
| Campanha | `satisfacao-2026` (id 4), **`ativa`** desde 19/10 13h24 (ficou pausada à mão de 19/10 de manhã até o pareamento), teto 150, gatilho `PESQ-2026`. Antes do teste: 102 abordados, 27 responderam, 4 SAIR, **448 pendentes** |

### A segunda restrição, de 15/10/2026

**Nada saiu fora do programado.** Conferido no log do backend e no banco da
própria Evolution (tabela `Message`, que bate com o log: 66 enviadas pela API):

| | Programado | O que saiu (10h25–14h39) |
|---|---|---|
| Aberturas | sorteadas a cada 4–6 min | 51 · mínimo 4,00 · máximo 6,00 · média 5,08 min |
| Respostas | 10–20 s depois | 15, entre 13 e 20 s |
| Mesma pessoa duas vezes | nunca | 0 |
| Fora do sistema | — | 2 digitadas no iPhone às 8h17, antes do pareamento |
| Depois da queda | nada | nada: as aberturas da fila voltaram à campanha, uma a uma |

A queda veio 17 s depois da 51ª abertura. Com os três dias lado a lado, o
que derrubou foi a **própria regulagem** — volume de conversas novas com quem
não tem o número salvo, num chip de 3 dias recém-saído de restrição:

| Dia | Aberturas | Ritmo | Resultado |
|---|---|---|---|
| 13/10 | 25 | 1 a cada 6,7 min | passou |
| 14/10 | 26 | 1 a cada 2,8 min, em 70 min | restrito |
| 15/10 | 51 | 1 a cada 5 min | restrito |

A resposta foi boa (14 de 51 responderam, 10 pediram o link, 2 SAIR), mas
houve desconfiança ("Com quem eu falo...", e uma aluna perguntou no número
principal se o 98222-6548 era da AP). Denúncia não aparece para nós.

Em 16/10 às 19h19 o Docker reiniciou os quatro containers sozinho (o servidor
não): sem relação com a restrição, e os dois números voltaram como estavam.

**A varredura dos metadados (19/10).** O que vai ao WhatsApp e indica
automação:

- **O nome do aparelho, no pareamento por QR**: a Evolution registrava
  `os: "Evolution API"` (padrão de `CONFIG_SESSION_PHONE_CLIENT`), navegador
  "Chrome", versão fixa 10.15.7 da biblioteca — a versão do servidor NÃO vai
  (`release()` só entra no pareamento por código, que não usamos). Trocado
  em 19/10 para **"Mac OS" + "Chrome"** no `docker-compose.yml`, que é o
  padrão do próprio Baileys. Vale no próximo pareamento; o número principal
  segue "Evolution API" até ser pareado de novo — e funciona assim desde
  22/08, então o nome sozinho não é gatilho.
- **A assinatura do Baileys**, igual em qualquer ferramenta feita com ele:
  idioma "en", sistema "0.1", operadora "000". Não muda sem mexer na Evolution.
- **A mensagem não leva marca**: id no formato do WhatsApp Web (`3EB0…`, 22
  caracteres — a Evolution classifica as nossas como `web`), sem campo a mais.
  "Sempre online" e rejeitar chamada estão desligados.
- **Comportamento**: o número não marca como lida a mensagem que recebe
  (`readMessages: false`) e mesmo assim responde; a conexão sai do IP do
  servidor, não de operadora.
- **À parte, no número PRINCIPAL**: `processarCampanha` confere a existência
  de cada alvo com `numeroExiste`, que usa a instância principal. Ao ativar em
  15/10 foram 122 consultas em ~2 min. Não afeta o número da pesquisa, mas é
  padrão de robô no número de vendas. Não corrigido.

### O teste de 19/10/2026 (decisões do responsável)

Uma variável por vez — "se alterarmos 2 variáveis ao mesmo tempo não temos
conclusão":

| O quê | Como ficou |
|---|---|
| Mensagem de abertura | **nova**, assinada pelo Leandro (sócio proprietário): o número passa a ser o de comunicados, quem confirma são a Cátia, a Shirlei e o Lucas, e o contato direto é <apacademia@apacademia.com.br>. Três redações em `ABERTURA_PADRAO` (a 1ª é o texto dele, com "apenas para envio" trocado por "não tem atendimento") e as mesmas em `crm_campanhas.mensagem_abertura` |
| Respostas fixas | esclarecimento, agradecimento e aviso na mesma voz ("número de comunicados", confirmar com os consultores) |
| Leia | `informacoes-gerais.md`: o número é o de comunicados, a mensagem é do Leandro, e o e-mail dele |
| Sim | "encaminha", "encaminhe", "encaminhar" contam como sim |
| Ritmo | **o mesmo**: 4–6 min sorteados, teto 150 |
| Nome do aparelho | "Mac OS" + "Chrome" (decidido junto: o nome já conviveu com dias que passaram) |

**Como foi ao ar (19/10):** deploy de `f01fae4` e `fa8df36` às 13h06 (o
`up --build backend` recriou a Evolution junto, por causa do `depends_on`; o
número principal voltou em ~20 s) → `mensagem_abertura` da campanha trocada
pelas três redações novas → pareado às 13h09 → `campanha.js ativar` às 13h24.

**O primeiro ciclo** agendou 83 aberturas, das 13h31 às 20h28, com intervalo
médio de 5,09 min. A única lacuna fora de 4–6 min (9,2 min) é um número sem
WhatsApp, barrado antes do envio (erros 3 → 4). Nenhuma com o texto antigo. A
primeira saiu às 13h31 (redação 2, 622 caracteres).

**O que comparar com 15/10:** naquele dia o número caiu na 51ª abertura,
4h14 depois da primeira. Neste ritmo, a 51ª de hoje sai por volta das 17h45.
Ao fim do dia, comparar taxa de resposta, pedidos de link e SAIR com os de
15/10 (14 de 51 responderam, 10 pediram o link, 2 SAIR).

### A retomada de 15/10/2026 (decisões do responsável)

| O quê | Como ficou | Onde mexer |
|---|---|---|
| Intervalo entre aberturas | **sorteado entre 4 e 6 min**, uniforme, das 9h às 20h30 (13h no sábado). Média de 5 min: ~12/hora, ~138 num dia útil, ~48 no sábado. Os 500 acabam por volta de 20/10 | `ENVIO_ALT_INTERVALO_MIN`/`_MAX` no `.env` |
| Teto | 150/dia no número e na campanha, sem rampa — quem manda no volume é o intervalo | `ENVIO_ALT_TETO_DIARIO`, `ENVIO_ALT_RAMPA=` e `crm_campanhas.teto_diario` |
| Resposta a quem escreve | sai depois de 10–20 s sorteados (pausa calada + "digitando"); o webhook responde à Evolution antes de tratar | `ENVIO_ALT_RESPOSTA_MIN_SEG`/`_MAX_SEG` |
| Guarda de supressão | **sem o piloto** (alvos `contexto.origem = 'manual'`), e com limiar por patamar: 10% até 100 avaliados, 8% de 100 a 149, 5% a partir de 150. Na retomada: 1 SAIR em 48 | `CAMPANHA_GUARDA_PESQUISA` (padrão `0:10,100:8,150:5`) |
| Texto do link | "A sua opinião ajuda a gente a melhorar. Muito obrigado! 💙" — trocado no código e em `crm_campanhas.mensagem_link` | a campanha guarda os textos dela: mudar o padrão no código não muda campanha já criada |

**O primeiro ciclo depois de ativar** agendou 121 aberturas para 15/10, de
10h25 a 20h29, com intervalo médio de 5,03 min. A única lacuna fora de 4–6 min
(8,5 min) é um número que não existe no WhatsApp: a checagem o barrou antes do
envio, e o horário dele ficou vazio.

O responsável conhecia o dado ao escolher: na manhã da restrição as aberturas
saíram a cada 2,2–3,3 min (~22/hora); no primeiro dia, que passou, a ~9/hora.
Entre 50 e 100 avaliados o limiar ficou em 10% porque a troca para 8% foi
pedida "ao acumular 100" — se ele quiser 8% já a partir de 50, é
`CAMPANHA_GUARDA_PESQUISA=0:10,50:8,150:5`.
| Lista | 560 pessoas do EVO em 13/10, todas com status ativo: **550 viraram alvo**, 6 tinham telefone inutilizável e 4 repetiam o telefone de outro cadastro. Com os 3 do piloto, 553 alvos |
| Avisados | recepção e as duas Leias (seção "Pesquisa de satisfação" de `knowledge/informacoes-gerais.md`, com o link) |

### 🚨 A restrição de 14/10/2026

**O que aconteceu.** Às 10h11:50, um segundo depois da 26ª abertura do dia, a
Evolution perdeu a sessão: `401`, `conflict` / `device_removed`. No celular do
chip, o WhatsApp mostra a conta **restrita**. O número segue registrado
(`whatsappNumbers` devolve `exists: true`).

**Os dois dias, medidos em `wa_alt_mensagens`:**

| | 13/10 | 14/10 |
|---|---|---|
| Aberturas | 25 (3 do piloto), 14h09–16h50 | **26 em 70 min**, 09h01–10h11 |
| Intervalo médio entre aberturas | 6,7 min | **2,8 min** (mínimo 2,2) |
| Responderam | 9 | 8 |
| Receberam o link | 7 | 7 |
| SAIR | 2 (um do piloto) | 0 |

A resposta foi boa — perto de 1 em 3, quase todos pedindo o link, zero
recusa. O que derrubou foi o **ritmo da manhã de 14/10**, que ninguém pediu:
a decisão era 40 espalhadas pelo dia.

**Por que saiu assim — três defeitos somados, nenhuma regra quebrada:**

1. **O agendador agendava acima do teto do número.** A cota do número conta o
   que SAIU; o que estava na fila não entrava. A cada ciclo de 10 min ele via
   o teto livre de novo: o número aceitava 25 em 13/10 e a pesquisa agendou 78.
2. **A pausa não segurava a fila.** A guarda pausou a pesquisa às 16h35 de
   13/10 (1 SAIR em 20 = 5%, limiar 3%), e 31 aberturas saíram DEPOIS disso.
3. **O que sobrou virou o monte da manhã.** As 56 que não couberam em 13/10
   foram para as 9h de 14/10 com a folga de 45 min de 31/08, e saíram no piso
   da pista (60% de 4 min), uma atrás da outra.

É o mesmo padrão da restrição de 31/08 no número principal ("o monte da
abertura da janela saindo de uma vez" — ver a seção daquele dia). A folga de
45 min resolveu o monte do mesmo SEGUNDO, mas não um monte de 56.

**O conserto (`de1c671`).** Abertura que não sai na hora dela **volta para a
campanha**, em vez de escoar: a linha sai da fila e o alvo volta a
`pendente`, sem perder a vez, e o worker o reagenda espalhado pelo dia.

| # | Era | É agora |
|---|---|---|
| 1 | Teto do número contava só o que saiu | `processarCampanha` desconta as aberturas que esperam na fila da pista (`aberturasNaFila`) |
| 2 | Pausar (à mão ou pela guarda) só parava de agendar | Pausar devolve à campanha o que estava na fila (`devolverDaCampanha`); e a pista confere, na hora de enviar, se a campanha segue `ativa` |
| 3 | Fora da janela, a abertura era empurrada para a manhã seguinte | Volta para a campanha. E abertura atrasada mais que `FILA_ATRASO_MAXIMO_ABERTURA_MIN` (20) também — é o acúmulo de sessão caída ou de teto batido |

Vale para as duas pistas. Link e resposta fixa seguem como eram. Em
14/10, depois do deploy, `campanha.js pausar satisfacao-2026` devolveu as 30
aberturas que estavam marcadas para 15/10, 09h00–09h40.

**Antes de retomar** (feito em 15/10 — ver "A retomada de 15/10"):

- A restrição precisa ter caído no celular do chip. Pareado com a conta
  restrita, responder costuma seguir liberado — é como os 34 que não
  responderam ainda receberiam o link se escrevessem — e com a campanha
  pausada nenhuma abertura sai.
- A rampa conta da primeira abertura da instância: hoje ela daria 60 no dia
  3. O teto de recomeço precisa ser escrito no `.env`
  (`ENVIO_ALT_RAMPA`/`ENVIO_ALT_TETO_DIARIO`) e na campanha (`teto_diario`)
  antes de `ativar`.

### O plano do disparo (decisão do responsável, 13/10) — SUPERADO em 14/10

Observar dois dias e acelerar: **21 em 13/10, 40 em 14/10** pela rampa que
está no ar, e **150 por dia a partir de quinta, 15/10, se os dois primeiros
dias vierem saudáveis** — termina por volta de segunda, 19/10. O responsável
perguntou por "uma a cada 2 minutos" (≈345/dia) e ficou com esta: num número
novo o que pesa é quantas conversas ele abre por dia, não o intervalo.

⚠️ **A aceleração NÃO está armada.** Sem ninguém mexer, quinta sai 60 e depois
80 por dia (termina em 22/10). Na quinta cedo, olhar `campanha.js status
satisfacao-2026` e `campanha.js numero`, e só subir se:

- a taxa de resposta à abertura estiver razoável (no piloto, 2 de 2);
- a taxa de supressão (SAIR) estiver baixa — a guarda pausa sozinha acima de
  3%, com 20 ou mais avaliados;
- a sessão seguir `open` e sem erro de envio no log.

Para subir são DOIS lugares, e o container recriado:

```bash
# .env da VPS
ENVIO_ALT_TETO_DIARIO=150
ENVIO_ALT_RAMPA=25,40
```

```sql
UPDATE crm_campanhas SET teto_diario = 150 WHERE slug = 'satisfacao-2026';
```

O teto da campanha (hoje 80) vale junto com o do número: subir só o `.env`
deixa em 80. Acima de 150 o código corta (`TETO_MAXIMO`).

**Quando a pesquisa terminar:** tirar a seção "Pesquisa de satisfação" (e o
link) de `knowledge/informacoes-gerais.md` e da base do acompanhamento
(`BASE_DO_ACOMPANHAMENTO`, em `acompanhamento/prompt.js` — o teste falha se a
seção sumir do arquivo e continuar na lista).

### Como a lista entrou — o EVO não mandou a descrição

A tela da segmentação do EVO só deixava editar o NOME (`PESQ-2026`), e o nome
não vem no evento: os 560 chegaram com `communication` nulo e foram todos
recusados ("evento sem descrição de segmento"). Estavam guardados em
`crm_evo_webhook_events`, e entraram por
`campanha.js reabsorver satisfacao-2026 --sem-descricao --minutos=120`.

⚠️ **Isto vai repetir** em toda segmentação que o EVO mandar sem descrição: o
webhook recusa calado do lado de lá, e a coorte só entra com esse comando.
`campanha.js gatilhos` mostra "(sem descrição) → NENHUMA campanha".

O evento agora traz o plano (`membership[0].nameMembership`), que fica no
`contexto` do alvo. Os 32 planos desta lista eram todos da tabela adulta;
idade o EVO não manda.

⚠️ **Na VPS `CAMPANHA_HABILITADA=true` e `CAMPANHA_DRY_RUN=false`.** `ativar
satisfacao-2026` manda mensagem de verdade, no ciclo seguinte do worker, para
quem for alvo. Não há ensaio a menos que alguém mude o `.env`.

**O piloto (13/10, 14h09–14h25), com Larissa, Lucas e Julia:**

| Caminho | Resultado |
|---|---|
| Abertura pelo número novo | As três saíram, uma redação para cada, sem erro |
| "Sim" → link | Julia: link em 13 s, e abriu |
| "Quem é?" → esclarecimento → "Sim" → link | Lucas: recebeu o esclarecimento, abriu o WhatsApp oficial pelo `wa.me` com um toque, disse sim e recebeu o link |
| Roteamento | As respostas entraram como `[pesquisa] 📩`; nada do número novo apareceu no caminho da Leia nem no painel |
| Número de atendimento na abertura | **Tocável como texto** (relato da Julia) — a URL na abertura deixou de ser necessária |
| Sem resposta | Larissa não respondeu: segue em `pesquisa_aguardando`, sem link, como configurado |
| SAIR | **não foi exercitado** — só tem o teste das regras |

| | |
|---|---|
| Formulário | <https://forms.gle/qgJ3Zd4EPy2qWVzz6> — "Sua experiência na AP - Queremos ouvir você!", aberto, sem login, 4 páginas (conferido em 13/10) |
| Quem assina | "Aqui é da direção da AP Academia" (pedido do responsável, 13/10) |

### Como funciona

A pesquisa é uma campanha com `finalidade = 'pesquisa'`. Entra pelo mesmo
webhook, respeita a mesma janela de contato e os mesmos interruptores
(`CAMPANHA_HABILITADA`, `CAMPANHA_DRY_RUN`). O que ela tem de próprio:

1. **A abertura não leva link.** É a mensagem que dá credibilidade ao número
   novo: o nome da pessoa, por que o número é outro, onde conferir (o WhatsApp
   de atendimento, a recepção), UMA pergunta — "posso te mandar o link?" — e a
   saída. Número desconhecido mandando link é o desenho de um golpe, e o
   WhatsApp trata assim: link de quem não é contato chega sem ser clicável,
   até a pessoa responder ou salvar o número.
2. **O link vai quando a pessoa responde** (texto, "👍", reação). A resposta é
   o que libera o link no aparelho dela e o que conta a favor do número.
3. **Quem não responde**: depende de `link_espera_min` na campanha. Vazio (o
   padrão) = não recebe o link. Um número = recebe depois desses minutos, com
   a dica de responder para o link abrir.
4. **Nenhum texto passa pelo modelo.** Abertura e link são escritos por uma
   pessoa e gravados na campanha; `---` sozinho numa linha separa as redações,
   e cada alvo recebe uma (três de abertura no padrão, em
   `pesquisa-regras.js`). `criar-pesquisa` recusa abertura com link, sem SAIR
   ou sem exatamente uma pergunta.
5. **Ninguém conversa por lá.** Não há Leia no número alternativo. Cada pessoa
   ouve no máximo a abertura, o link e uma resposta fixa (esclarecimento a
   quem pergunta "quem é?", agradecimento, recusa); depois, silêncio. Quem
   escreve sem ser alvo recebe, uma vez por dia, "este número não atende — fale
   no 11 94071-5006". O aparelho segue sendo um WhatsApp: quem estiver com ele
   responde à mão o que fugir disso.

### O que separa os dois números

O webhook da Evolution é global — as duas instâncias batem em
`/webhook/evolution`. Sem separação, a resposta de um aluno à pesquisa viraria
lead e a Leia responderia **pelo número principal**. São quatro barreiras:

| Onde | O que faz |
|---|---|
| `webhook.js` | Evento da instância alternativa (`event.instance`) vai a `pesquisa.tratarEvento` antes de tudo. Não cria contato, conversa nem lead |
| `wa_alt_mensagens` | O livro do número alternativo. Nada dele entra em `wa_messages`: fora do teto do principal, do painel, do follow-up e do histórico da Leia |
| `queue-processor.js` | Duas pistas. A principal **nunca** pega linha `alt:…`, com ou sem número alternativo configurado; a alternativa só existe com `EVOLUTION_INSTANCE_ALT` |
| etapas `pesquisa_*` | `registrarResposta`, a porta de consentimento e a carência do número principal ignoram os alvos de pesquisa |

**SAIR tem dois alcances.** No número principal vale para tudo
(`crm_supressoes`), inclusive para a pesquisa. No número alternativo vale só
para o número alternativo (`pesquisa_saiu`, no alvo): `crm_supressoes` cala
também o acompanhamento e a ponte com o professor, e cortar isso porque o aluno
recusou uma pesquisa seria um efeito que ninguém pediu.

**A carência passou a ser por finalidade** — vale para a venda também. Quem
ignorou uma oferta pode receber a pesquisa, e vice-versa.

### A regulagem — maior que a do principal, com rampa

| | Principal | Alternativo |
|---|---|---|
| Teto por dia | 30 (`ENVIO_TETO_DIARIO`) | 80 (`ENVIO_ALT_TETO_DIARIO`), cortado em 150 no código |
| Primeiros dias | — | rampa 25 → 40 → 60 (`ENVIO_ALT_RAMPA`), contada da 1ª abertura da instância |
| Piso entre aberturas | 8 min | 4 min no agendamento (`ENVIO_ALT_INTERVALO_MIN`); a fila ainda segura 2,4 min |
| Entre dois envios | ~75 s | ~45 s (`ENVIO_ALT_ESPACAMENTO_SEG`) |

O teto conta **pessoas abordadas** (a abertura). Link e resposta fixa vão para
conversa já aberta e não contam. Com os padrões, 600 alunos saem em cerca de
nove dias úteis; sábado cabe menos (janela de 4 h) e o resto fica para segunda.

A pista alternativa manda **uma mensagem por vez** e nunca duas aberturas com
menos de 2,4 min entre elas: o acumulado de uma queda de sessão escoa no ritmo
de sempre, em vez de sair em rajada na reconexão (o incidente de 28/08). Com a
sessão fora do ar a campanha não agenda e a fila não gasta tentativa.

A guarda de supressão da campanha vale: mais de 3% respondendo SAIR, com 20 ou
mais avaliados, pausa a pesquisa sozinha.

### Roteiro de lançamento

1. **O chip.** Perfil do WhatsApp com nome ("AP Academia"), foto e descrição.
   Vale usar o número por dois ou três dias antes — conversa de verdade com a
   equipe —: número que nasce disparando é o que mais cai.
2. **Migration 019** no SQL Editor (`019_pesquisa_numero_alternativo.sql`).
3. **`.env`**: `EVOLUTION_INSTANCE_ALT=<nome>` (e o bloco "NÚMERO ALTERNATIVO"
   do `.env.example`); recriar o container.
4. **Parear**: painel → Ajustes → *WhatsApp — número alternativo* (só admin) →
   Criar instância → Gerar QR code.
5. **Criar a pesquisa**:
   ```bash
   docker compose exec backend node scripts/campanha.js criar-pesquisa satisfacao-2026 \
     --link=https://forms.gle/qgJ3Zd4EPy2qWVzz6 \
     --gatilho="[PESQ-2026] alunos adultos ativos" \
     --base-legal="..." --link-espera=resposta
   ```
   O comando imprime como a mensagem chega. Para trocar os textos: editar
   `ABERTURA_PADRAO` e `LINK_PADRAO` antes do deploy, ou `mensagem_abertura` e
   `mensagem_link` na tabela enquanto a campanha é rascunho.
6. **Piloto com a equipe**: `alvo satisfacao-2026 <celular> "<nome>"` para três
   ou quatro celulares, `ativar`, `rodar satisfacao-2026 --agora`, e conferir
   os quatro caminhos — responder "sim", perguntar "quem é?", responder SAIR,
   não responder. O `--agora` é o que faz o piloto sair em minutos: sem ele o
   worker espalha as três mensagens pelo resto do dia, duas horas entre uma e
   outra, e a última pode ficar para amanhã.
   A resposta ao número novo tem de aparecer no log como `[pesquisa] 📩`, e
   não como `[webhook] 📩` — foi assim no piloto de 13/10. Se um dia aparecer
   como `[webhook]`, a Leia vai responder pelo número principal: pare e veja
   `ehDaInstancia`.
7. **Avisar antes de disparar**: a recepção (uma das aberturas manda perguntar
   lá) e um story no Instagram. A **Leia** já sabe: o 11 98222-6548 está na
   tabela de canais de `knowledge/informacoes-gerais.md`, como "WhatsApp de
   pesquisas (não atende)" — ela confirma a quem perguntar e não o oferece a
   ninguém. Vale a partir do deploy.
8. **O segmento no EVO**, com a automação apontando para o webhook de sempre.
   Depois: `gatilhos` (o segmento achou a campanha?) e `status`. Se o EVO
   deixar escrever uma descrição, ela começa pelo código do gatilho; se só
   deixar o nome, a coorte chega sem descrição e entra por
   `reabsorver <slug> --sem-descricao --minutos=N` — foi o caso em 13/10.
9. **Acompanhar**: `campanha.js numero` (sessão, dia da rampa, teto de hoje,
   fila) e `campanha.js status satisfacao-2026`.

### Três coisas que mudaram para a campanha de venda também

- **O gatilho casa pelo código entre colchetes.** `campanhaDoGatilho` tenta a
  descrição inteira e, não casando, o `[CÓDIGO]` do começo — a vírgula a mais
  que derrubou os 75 de 28/08 não derruba mais. Código repetido em duas
  campanhas não casa com nenhuma.
- **`campanha.js gatilhos` e `reabsorver <slug>`**: ver o que o EVO mandou e a
  campanha que cada segmento achou, e repassar a coorte que chegou antes de a
  campanha existir. Era feito à mão.
- **`campanha.js alvo <slug> <telefone>`**: uma pessoa na campanha, para piloto.

### O que NÃO foi feito

- **Saber quem respondeu a pesquisa.** O formulário é externo; aqui só se sabe
  quem recebeu o link. `respondeu` no resumo é "respondeu à abertura".
- **A pesquisa no painel.** Não há tela: é `campanha.js status` e
  `wa_alt_mensagens`. As conversas do número alternativo não aparecem no painel,
  de propósito.
- **Conta com LID sem número no evento**: a resposta chega sem telefone e não
  dá para achar o alvo. Fica no log (`sem telefone legível`) e para quem
  estiver com o aparelho. Com `link_espera_min` a pessoa ainda recebe o link.
- **A Leia do acompanhamento não conhece o número de pesquisas.** A base dela
  lê só "Horário de funcionamento" de `informacoes-gerais.md`
  (`acompanhamento/prompt.js`), e a linha nova está em "Contato e canais". Sem
  efeito enquanto o acompanhamento está em teste; antes de ele ir para valer,
  incluir a seção na base dela.
- **A URL do número de atendimento na abertura** — e não precisa. Vai só o
  número, em texto, e o piloto mostrou que o WhatsApp já o deixa tocável; o
  `wa.me` está nas três respostas fixas, que saem depois de a pessoa escrever.
  `criar-pesquisa` segue recusando qualquer link na abertura.
- **"Entregue" e "lida" da abertura não são confiáveis** em `wa_alt_mensagens`.
  As três do piloto ficaram `sent`, enquanto o esclarecimento e o link foram a
  `delivered` e `read`. O livro grava a linha DEPOIS de enviar, e o aviso de
  entrega pode chegar antes dela; além disso o WhatsApp não manda recibo de
  leitura de conversa que a pessoa ainda não aceitou. Não afeta o envio — só
  não dá para medir leitura da abertura por essa coluna.

### ⚠️ Achado, não corrigido: a guarda de supressão da venda não conta o SAIR de quem já recebeu

`suprimir()` só marca `suprimido` o alvo que estava `pendente` ou `agendado`.
Quem recebeu a campanha (`enviado`) e respondeu SAIR entra em `crm_supressoes`,
mas o alvo segue `enviado` — e `taxa_supressao`, que é o que `conferirGuarda`
lê, não se mexe. A guarda que deveria pausar uma campanha de lista ruim só
enxerga quem pediu para sair **antes** de a mensagem dele sair. As duas
campanhas de agosto fecharam com "0 supressões", o que pode ser isso.

Na pesquisa o SAIR marca o alvo, e a guarda funciona. Na venda fica para
decidir: incluir `enviado` naquela atualização muda também a carência, que
filtra por `status = 'enviado'`.

## Acompanhamento dos alunos do Prescrev — a régua em ensaio (08/10/2026)

O acompanhamento automatizado dos alunos avaliados no Prescrev roda aqui
(plano em `PLANO_ACOMPANHAMENTO.md`, no repositório do Prescrev — decisões
D1–D12 de 07/10/2026). O Prescrev publica a **ficha** de cada aluno (trilha,
cadência, frequência, próxima avaliação, o que o aluno leu no relatório) e os
**modelos** de mensagem, por duas rotas assinadas com HMAC; a régua decide aqui.

**Etapa A2, em ENSAIO: nada é enviado.** Todo o sistema do Prescrev ainda está
em teste — alunos reais, avaliações e prescrições simuladas —, e o responsável
vai dizer quando começar para valer.

- `src/services/acompanhamento/`: `regua.js` e `render.js` puros, com os
  primeiros testes do repositório (`npm test`); `prescrev.js` busca fichas e
  modelos; `ensaio.js` roda o dia, põe hora, aplica o sub-teto e grava.
- Situações: boas-vindas (no ensaio, abre a linha do tempo de quem chega),
  ausência, retorno, reavaliação (7 dias antes), modalidade sem agendamento e
  rotina (na cadência), uma por dia nessa ordem. Ausência vem do webhook
  "Sem presença" do CRM do EVO (`crm.automation.no_attendance`, guardado cru em
  `crm_evo_webhook_events` como todo evento): a regra ainda não existe no EVO —
  criar três, 5, 7 e 14 dias. Retorno (com texto datado) e modalidade sem
  agendamento leem as sessões que a ficha traz (ficha versão 3, carregadas pelo
  sync de domingo do AQUAP); presença só em aula finalizada.
- O treino de musculação (migration **012**): lido do EVO uma vez por dia por
  aluno com ficha (`evoClient.treinosDoAluno`, `acomp_treinos`). Ciclo em
  risco, mínimo cumprido e "não marca no app" saem dele e da agenda; treino
  vencendo e vencido sem treino novo vão em `acomp_disparos.avisos_equipe`,
  à parte da mensagem — quem manda é o briefing, que ainda não existe.
  ⚠️ Aplicar a 012 ANTES do deploy: o ensaio grava `avisos_equipe`.
- A equipe (migrations **013**, sozinha, e **014**): o professor gera no
  Prescrev o código e manda "EQUIPE <código>"; a porta em
  `acompanhamento/equipe.js`, logo depois do "SAIR" no webhook, confere na
  lista do Prescrev, grava o número em `acomp_equipe`, marca o contato como
  `equipe` e confirma. Mensagem de quem é da equipe não entra no funil nem na
  Leia. 'equipe' não está em TIPOS_CONTATO: a Leia nunca classifica alguém
  como equipe.
- Os encaminhamentos (migration **015**, `acompanhamento/encaminhamentos.js`):
  cada aviso à equipe da régua abre um em `acomp_encaminhamentos`, com o
  destino (card do Prescrev → quem prescreveu o treino no EVO → avaliador) e o
  briefing (modelo fixo em `comandos.js`). **Em teste ficam `simulado`, sem
  envio** (decisão de 08/10/2026). O que sai é o envio de teste do painel:
  aluno fictício, para quem ativou o EQUIPE. O professor responde 1 (assumo),
  2 (resolvi) ou 3 (não é comigo); sem "1" no prazo (2h na janela para
  "hoje", 24h para "próximos dias") ou com "3", vai ao coordenador de plantão
  (papel `coordinator` no Prescrev, o que ativou primeiro); sem coordenação,
  fica `sem_destino`, na tela Acompanhamento do Prescrev. O worker confere os
  prazos a cada ciclo. O briefing sai como `bot:briefing`, com teto próprio
  (`ACOMPANHAMENTO_BRIEFING_TETO_DIARIO`, 20), fora do teto do número, e não
  conta como silêncio para o follow-up de venda.
  O Prescrev lê os encaminhamentos por `GET /acompanhamento/encaminhamentos`
  (`src/routes/acompanhamento.js`, assinada com o mesmo segredo), pela porta
  local `127.0.0.1:3100`.
- **Só no horário de trabalho** (migration **016**, decisão de 08/10/2026):
  nada sai para a equipe fora do horário de quem recebe, cadastrado no
  Prescrev (tela Acompanhamento, 043 de lá) e lido na lista da equipe. Fora
  dele o encaminhamento fica `na_fila` até o começo do turno; urgência
  "hoje" sem turno no resto do dia vai à coordenação que trabalha hoje; sem
  horário a pessoa não recebe; o prazo de "hoje" conta 2 horas de trabalho.
  Regra pura em `acompanhamento/horario.js` (o formato é o mesmo de
  `src/lib/acompanhamento/horario.ts` do Prescrev — mudou um, mude o outro).
  O worker solta a fila e confere prazos a cada
  `ACOMPANHAMENTO_ENCAMINHAMENTOS_MINUTOS` (5). Sem a lista do Prescrev não
  há horário: nada sai, e tenta de novo no ciclo seguinte.
- **A Leia no acompanhamento** (etapa A3, só no simulador): prompt em
  `src/prompts/acompanhamento.md` — a personalidade e o jeito de escrever são
  CÓPIA LITERAL de `vendas.md` entre as marcas `<!-- vendas.md -->`, conferida
  linha a linha por `acompanhamento-prompt.test.js` (mudou vendas, refaça a
  cópia). Base curta (`acompanhamento/prompt.js`): funcionamento, agendamento,
  grade de adulto e suporte do FITI, lidos dos mesmos arquivos de
  `knowledge/`. `processarAcompanhamento` (`ai-agent.js`): esforço ALTO
  (pedido do responsável: raciocínio antes de velocidade), ferramentas fixas
  (`acompanhamento/ferramentas.js`), o aluno resumido no bloco 3
  (`acompanhamento/conversa.js`). Até três trocas por rodada: na terceira ela
  responde e encaminha ao professor; depois, só alerta, pergunta objetiva e o
  que é do professor ou do consultor — papo fica sem resposta. O professor
  "fala com você hoje" ou "assim que possível" — nunca "nos próximos dias"
  (pedido do responsável). Todo turno tem desfecho: se o modelo não o
  registra, uma chamada curta, que pede só a ferramenta, registra
  (`registrarDesfechoQueFaltou`). Turno ~US$ 0,03; escrita do cache ~US$ 0,11
  por hora de uso (Opus 5.5, bateria de 12/10/2026). Painel →
  Acompanhamento → "Simulador da Leia": ferramentas só registram, nada é
  enviado. `node --env-file=.env scripts/bateria-acompanhamento.js` roda os
  casos da bateria com um aluno fictício. A porta do webhook (aluno real
  caindo neste caminho) entra com a ativação, na A5.
- **Ativação e a Leia de verdade** (etapa A5, migration **017**, envio da
  régua ainda DESLIGADO — decisão de 08/10/2026): "ATIVAR <código>" (só seis
  caracteres; porta depois da do EQUIPE, `acompanhamento/ativacao.js`)
  confere o código na ficha; número igual ao do cadastro (8 últimos dígitos)
  nasce ativo e recebe o aceite fixo (`textoDoAceite`) como
  `bot:acompanhamento`; diferente fica pendente até a equipe confirmar no card
  do Prescrev (`POST /acompanhamento/inscricoes/:id/confirmar`, assinada).
  "PAUSAR ACOMPANHAMENTO" pausa; SAIR encerra. A porta da Leia
  (`acompanhamento/leia.js`, em `responderTurno`): inscrição ativa ou pausada e
  mensagem do acompanhamento em 7 dias (ou encaminhamento aberto) vai à Leia
  do acompanhamento, com as ferramentas valendo; fora disso, a de vendas
  recebe "aluno em acompanhamento". Encaminhamento da Leia e da régua abre
  'simulado' até `ACOMPANHAMENTO_ENCAMINHAMENTOS_REAIS=true`. O contexto diz
  se o professor ainda trabalha hoje.
- **Envio real da régua** (A5c, DESLIGADO): com `ACOMPANHAMENTO_DRY_RUN=false`
  a rodada do dia (`ensaio.js`, modo `envio`) decide só para inscrição ativa
  e grava 'pendente'; `acompanhamento/envio.js`, no ciclo de 5 min do worker,
  manda o que chegou à hora, reconferindo inscrição, supressão,
  encaminhamento aberto, consultor na conversa e mensagem do aluno em 24 h,
  com o sub-teto (`ACOMPANHAMENTO_TETO_DIARIO`, 8) e o teto do número —
  `bot:acompanhamento` agora conta em `limite-envio.js`; o aceite é
  `bot:acompanhamento:aceite` e não conta. Freio: três seguidas sem resposta
  e sem presença param a rotina (adesão → aviso ao professor; outras →
  pausa). **Para o início:** `ACOMPANHAMENTO_DRY_RUN=false`,
  `ACOMPANHAMENTO_ENCAMINHAMENTOS_REAIS=true` e `ENVIO_TETO_DIARIO` de 30 para
  38 (D5), recriando o container.
- **A ponte: professor e aluno pelo número da academia** (A5d, migration
  **018**, decisão do responsável em 09/10/2026 — alguns professores não querem
  dar o número pessoal): o briefing não leva mais `wa.me/<aluno>`; o professor
  responde CITANDO o briefing (arrastar para o lado) e
  `acompanhamento/ponte.js` repassa ao aluno pelo número da academia, assinado
  "*Rafael:*" — texto, áudio como voz, foto, vídeo, documento —, gravado na
  conversa do aluno como `professor:<profile_id>` (não `human:`: o follow-up
  contaria como nossa fala, e o painel poria a conversa em modo humano). ✅ na
  mensagem do professor quando saiu; ⚠️ e o motivo quando não (SAIR, sem
  número, falha). A resposta do aluno vai ao professor que escreveu por último
  ("💬 *Claudia:* …", balões juntos, `bot:ponte`), e a Leia não a vê; fora do
  turno do professor espera em `acomp_ponte_fila` até o começo dele — salvo se
  ele escreveu há menos de 30 min —, e a Leia do acompanhamento diz ao aluno
  quando ele vê (aviso fixo quando não há Leia: teste, aluno sem inscrição).
  O endereço é a citação (`idDaCitacao`, `ponte-regras.js`: o `contextInfo`
  no topo do evento ou dentro do tipo da mensagem): sem citação nada vai a
  aluno nenhum, e quem usa a ponte recebe a explicação de como citar, no
  máximo uma vez por hora. Citando, só o número sozinho é comando ("2" fecha a
  ponte). A primeira mensagem do professor vale como "1". Fecha no "2" ou com
  72 h sem mensagem; o aluno que cita uma mensagem do professor a reabre.
  Grava ANTES de enviar (`pending`) e `ehEcoDaPonte` reconhece o eco sem id —
  senão o repasse de áudio viraria "consultor no aparelho" e calaria a Leia.
  O Prescrev mostra a conversa no encaminhamento, só leitura
  (`GET /acompanhamento/encaminhamentos/:id/conversa`, assinada, sem número).
  **Testar sem aluno de verdade:** painel → Acompanhamento → briefing de teste
  com o "WhatsApp do aluno de teste" (um celular que NÃO ativou o EQUIPE).
  ⚠️ Aplicar a 018 ANTES do deploy: os encaminhamentos gravam `aluno_phone`.
  ⚠️ O formato do `contextInfo` desta Evolution (`latest`) não foi conferido no
  banco dela (a leitura foi bloqueada): o primeiro teste confirma — a
  mensagem do professor fica com `metadata.citada` em `wa_messages`.
- Migration **011**: `acomp_fichas` (cópia da ficha) e `acomp_disparos` (uma
  linha por aluno e dia, com motivo — inclusive do que não sai).
- Painel → aba **Acompanhamento** (só admin): a prévia de 7 dias, o botão
  "Rodar o ensaio de hoje", e os encaminhamentos com o envio de teste. Worker diário em `ACOMPANHAMENTO_HABILITADO`
  (padrão false); com `ACOMPANHAMENTO_DRY_RUN=false` ele se recusa a iniciar.
- Para funcionar: `ACOMPANHAMENTO_SECRET` igual no `.env` daqui e no do
  Prescrev (lá também `ACOMPANHAMENTO_TENANT_ID`), e a 011 aplicada.

## 🚨 A Meta restringiu o número — 31/08/2026

**"Sua conta está restringida no momento."** Responder segue liberado; **iniciar
conversa nova, não.** A causa não foi um subsistema — foi a soma de três, cada um
com o seu teto e nenhum sabendo do outro.

Os números, medidos em `wa_messages` (conversas iniciadas por dia):

| 24/08 | 25/08 | 26/08 | 27/08 | 28/08 | 29/08 | 30/08 | 31/08 |
|---|---|---|---|---|---|---|---|
| 1 | 21 | 22 | 6 | **79** | 52 | 0 | 50 |

E a distribuição por hora nos três dias anteriores à restrição: **9h=33, 10h=24,
11h=48, 12h=35** — 77% de tudo entre 9h e 13h, quase nada depois das 16h. Não é
padrão de gente: é o monte da abertura da janela saindo de uma vez.

### O que foi consertado

| # | O que era | O que é agora |
|---|---|---|
| 1 | Nenhum teto do número. Campanha 40/dia + silêncio 15/varredura + follow-up sem teto | `limite-envio.js` — teto único de `ENVIO_TETO_DIARIO` (30), conferido por campanha, fila e follow-up |
| 2 | `dentroDaJanela` prendia tudo no minuto exato da abertura; worker mandava 20 sem intervalo | Folga de até 45 min ao empurrar para a abertura; lote de 5, ~75s entre envios com ±40% |
| 3 | Fila: 10 por ciclo a 1s cravado, sem noção de horário | Lote de 3, ~75s com folga, janela de contato respeitada (reagenda, não descarta) |
| 4 | `sendText` mandava `{number, text}` — zero tempo de digitação | `delay` proporcional ao texto, 1,2s a 15s, com variação |
| 5 | Nenhuma checagem de existência; número morto só aparecia depois de pagar o modelo | `numeroExiste()` antes de gerar, na campanha e no follow-up |

### ⚠️ Duas coisas que vão surpreender no deploy

**1. Nada sai pelo resto do dia do deploy.** Hoje já saíram 50 e o teto é 30. A
campanha e o follow-up vão dizer "teto diário do número atingido" e parar. É o
comportamento certo depois de uma restrição — mas não confunda com bug.

**2. `limite-envio` falha FECHADA.** Se a contagem em `wa_messages` falhar, nada
inicia conversa e o log diz por quê. Um dispositivo de segurança que falha aberto
não é dispositivo de segurança. A exceção deliberada é `numeroExiste()`, que
falha aberta: Evolution fora do ar não pode parar a régua inteira, e o gate de
formato continua na frente.

### Antes de a restrição cair — a alavanca é a régua, não a campanha

**As duas campanhas estão `concluida`.** `aqua-inativos-dez24-jun25` fechou com
52 enviado, 11 respondeu, 1 erro — zero pendente, zero agendado — e a fila está
vazia. **Não rode `campanha.js pausar` nelas:** o script não confere o estado
antes de escrever, então marcaria uma campanha encerrada como "pausada" e o
`campanha.js status` passaria a mentir. Não há nada de campanha para estancar.

O que sobrou vencido são **29 follow-ups, todos da régua de silêncio** —
`silencio_1` 14 e `silencio_2` 15 —, mais 10 agendados para o futuro
(`ae_lembrete_24h`, `ae_pos_aula`, `sondagem_2`). O mais antigo está preso em
`14:56:47Z`, e as três últimas saídas foram `14:57:13`, `:18` e `:23` — três
aberturas de conversa em dez segundos, e a restrição cortou no meio do ciclo.

Isso corrige o alvo do diagnóstico: nos três dias anteriores, `bot:followup` fez
**118** dos 181 envios e a campanha **63**. A fonte principal é a régua de
silêncio, não a campanha.

Com o lote de 5, o espaçamento e o teto de 30/dia, os 29 já não saem em rajada —
drenam ao longo de dias. Para risco zero no dia em que a restrição cair:

```sql
UPDATE crm_followups SET status = 'cancelado', erro = 'restricao Meta 31/08'
 WHERE tipo IN ('silencio_1','silencio_2') AND status = 'pendente';
```

Cancelar não queima a rodada: a varredura só é bloqueada por `pendente` e
`enviado`, então essas pessoas voltam a ser elegíveis quando você quiser. E
`FOLLOWUP_SILENCIO_HABILITADO=false` impede varreduras novas enquanto o número
não estabiliza — lembrando que ele **não** cancela o que já está agendado.

### O que NÃO foi feito

- **Segunda instância na Evolution** continua não existindo (ver "Riscos"). Um
  bloqueio ainda derruba a academia inteira.
- **API oficial (Cloud API)** — é o que a própria tela da Meta manda usar para
  abordagem ativa. Campanha em número Baileys é o padrão que mais gera bloqueio,
  e nenhum ajuste de ritmo muda essa categoria. Decisão pendente.

---

## ⚠️ Antes de qualquer coisa — 31/08/2026

**O funil tem DUAS trilhas desde hoje.** Quem abrir o painel vai ver menos lead
do que ontem, e isso está certo: 73 dos 229 atendimentos eram **aluno
matriculado** contado como lead. Eles foram para a trilha de relacionamento, e
os números do topo agora são só de venda. Detalhe na seção "A ramificação do
funil".

**Três coisas mexem em dado sozinhas, sem ninguém pedir:**

| O quê | Quando | Onde desligar |
|---|---|---|
| Lead sem resposta vira `perdido` | 5 dias depois da 2ª rodada de follow-up | `FOLLOWUP_DIAS_ATE_PERDIDO=0` |
| Atendimento de relacionamento vira `finalizado` | 3 dias sem atividade | `RELACIONAMENTO_DIAS_FINALIZAR=0` |
| Contato com contrato ativo no EVO vira `aluno` | na varredura de silêncio | — (é o que tira aluno da régua) |

⚠️ **O encerramento automático de lead nunca rodou ainda.** Nenhuma `silencio_2`
tinha 5 dias em 31/08 — as 38 primeiras saíram nesse dia. **A partir de 05/09 ele
começa a fechar lead sozinho.** Se a taxa parecer alta demais na primeira vez,
o número que se mexe é `FOLLOWUP_DIAS_ATE_PERDIDO`, não o código.

**Duas coisas mandam mensagem para cliente real sozinhas, agora.**

**1. Campanha `aqua-inativos-dez24-jun25`** — 64 alvos, teto de 40/dia,
`CAMPANHA_DRY_RUN=false`. Em 28/08 foram 40 agendados; 24 seguem pendentes.
(A `aqua-anual-2026` está `concluida`: 45 entregues, **37,8% de resposta**, zero
supressões.)

**2. Régua de silêncio** — cutuca lead que parou de responder, 2 e 4 dias após a
nossa última fala. Varredura de hora em hora, teto de 15 por varredura.

Tudo respeita a janela de contato: seg–sex 9h–20h30, sáb 9h–13h, **domingo nunca**.

```bash
# ver
docker compose exec backend node scripts/campanha.js status
# parar a campanha
docker compose exec backend node scripts/campanha.js pausar <slug> "motivo"
```

`pausar` impede NOVOS agendamentos mas **não cancela o que já está na fila**.
Para estancar tudo: `docker compose stop backend` — a fila para junto.

> **Desde 14/10/2026 isto mudou:** `pausar` (e a pausa da guarda) tira da fila
> as aberturas da campanha e devolve os alvos a `pendente`. Ver "A restrição de
> 14/10/2026". A régua de silêncio, abaixo, continua com a armadilha.

**Parar a régua de silêncio** tem a mesma armadilha, e pior: pôr
`FOLLOWUP_SILENCIO_HABILITADO=false` só impede varreduras novas — **o que já
está agendado sai assim mesmo**. Para estancar de verdade:

```sql
UPDATE crm_followups SET status = 'cancelado', erro = 'parado à mão'
WHERE tipo IN ('silencio_1','silencio_2') AND status = 'pendente';
```

Cancelar não queima a rodada: a varredura só é bloqueada por `pendente` e
`enviado`, então essas pessoas voltam a ser elegíveis quando você quiser.

**Mudança de comportamento que a equipe precisa saber:** desde hoje, consultor
que escreve pelo **celular** põe a conversa em modo humano e a Leia cala até
alguém **reativar no painel**. Antes ela retomava sozinha.

---

## Comece por aqui — 23/08/2026

**O dia 22/08 fez o CRM inteiro e ligou a Leia ao EVO.** Painel do consultor com
funil, conversas, simulador e ajustes; agendamento de aula experimental
conduzido pela própria Leia; e a régua de follow-up que recupera quem some.
Dezenove commits no branch `crm-painel`, tudo no ar e exercitado contra a conta
de produção.

**O WhatsApp está conectado e atendendo.** 175 mensagens nas primeiras 6 horas.

**Cinco coisas para saber antes de tocar em qualquer coisa:**

1. **A URL mudou.** O painel é **`https://crm.apacademia.com.br`**. O subdomínio
   `leia` foi descartado — DNS, vhost e certificado (backup do conf em
   `/root/leia.conf.removido-2026-08-22`). A `/teste` agora vive dentro do
   painel, na aba Simulador.
2. **✅ Migrations 002 e 003 aplicadas**, primeiro admin criado
   (`leandro.caminha@gmail.com`). Se o login um dia responder "e-mail ou senha
   incorretos" para uma senha que você sabe estar certa, olhe o log do boot:
   tabela do CRM inacessível produz exatamente esse sintoma.
3. **✅ `EVO_DRY_RUN=false`** desde 22/08 à noite. As escritas no EVO **valem de
   verdade** — cadastro de prospect, agendamento e venda. O painel só mostra a
   fita âmbar quando o ensaio está ligado; sem fita, é produção.
4. **⚠️ Quatro workers rodando.** Fila (5s), sync do EVO (15min), follow-up
   (10min, com a varredura de silêncio de 60 em 60min dentro dele) e o
   processador de mensagens. O de follow-up **manda mensagem para cliente
   real** — ver a seção própria antes de mexer.
5. **⚠️ O container roda em UTC.** `TZ` não está definida. Toda data lida de
   string precisa de offset **explícito** `-03:00`; sem ele o parse usa o fuso do
   processo e grava 3 horas adiantado. Isso já aconteceu com `experimental_at` e
   foi corrigido em `paraISO()`. **Vale para qualquer código novo.**

### O saldo da API acaba sem aviso prévio

Em 22/08 os créditos da Anthropic zeraram no meio do dia e a Leia parou de
responder — toda mensagem recebida caía no fallback. Desde então a falha da IA
abre handoff com o motivo técnico, em vez de prometer atendimento que não vem,
mas **o sintoma de fundo continua**: sem crédito, não há agente.

Vale um alarme de saldo antes que aconteça de novo num sábado à noite.

### O que foi resolvido em 22/08
### O que foi resolvido em 22/08

**A porta 8080 da Evolution está fechada.** Era a pendência de segurança aberta
em 20/08 — HTTP puro na internet, protegida só pela `AUTHENTICATION_API_KEY`,
com quem tivesse a chave controlando o WhatsApp da academia.

O que destravou fechá-la: **o QR de pareamento agora sai pelo painel**. A
Evolution devolve o QR em `base64` no próprio corpo da resposta de
`/instance/connect`, então quem precisa alcançá-la é o backend, pela
`apac-network` — o navegador do consultor recebe a imagem já pronta. Não é mais
preciso expor a Evolution para parear o número.

Precisando do manager da Evolution, use túnel SSH:

```bash
ssh -p 22022 -i ~/.ssh/aquap_vps -L 8080:localhost:8080 root@108.174.151.51
```

### O WhatsApp ainda não está pareado

A instância `apacademia` continua sem existir na Evolution. O caminho agora é
pelo painel, em **Ajustes → WhatsApp**: *Criar instância* e depois *Gerar QR
code*. O QR expira em ~40 segundos; é só clicar de novo. Precisa de alguém com o
aparelho da academia na mão — não dá para fazer sozinho.

## Onde estamos

> ⚠️ **Esta seção descrevia o projeto em 19/08 e ficou para trás.** Dizia que o
> agente não escrevia em sistema nenhum e que o WhatsApp nunca tinha sido
> conectado — as duas coisas deixaram de ser verdade em 22/08. Reescrita em
> 28/08/2026; o histórico de como se chegou aqui está nas seções "O que foi
> feito em `<data>`".

**O sistema está em produção, atendendo cliente real pelo número principal da
academia.** WhatsApp conectado, painel do consultor no ar em
`crm.apacademia.com.br`, e a Leia **escreve no EVO**: cadastra prospect, agenda
aula experimental e registra venda.

**O funil tem duas trilhas desde 31/08** — venda e relacionamento. Aluno,
convênio, fornecedor e engano correm fora do funil de venda, e é isso que faz
"leads abertos", "parados" e conversão quererem dizer alguma coisa. Ver "A
ramificação do funil".

Cinco automações mandam mensagem sozinhas, e todas respeitam a janela de contato:

| | |
|---|---|
| Atendimento | responde quem escreve, com debounce de 12s |
| Follow-up da aula | lembrete 24h antes, conversa 4h depois |
| Régua de silêncio | 2 e 4 dias sem resposta, para lead que sumiu |
| Campanha ativa | coorte do EVO, teto por campanha |
| Fila dos apps irmãos | cobrança, nota fiscal |

**Fase atual: operação medida.** O piloto de campanha fechou com 37,8% de
resposta e zero supressões em 45 disparos. O que falta não é construir, é
observar: a régua de silêncio rodou pela primeira vez em 28/08 e ninguém leu
ainda o que a Leia escreveu nessas retomadas.

⚠️ **A bateria de testes de prompt de 20/08 continua pendente** — pedir desconto,
reclamar de preço, cancelamento com motivo raso, esquecer um objeto, não
conseguir agendar no FITI, atendimento a PCD. Agora dá para pedir ao time, porque
o simulador está dentro do painel.

As transcrições **foram lidas duas vezes em 20/08** (blocos 8 e 10 da revisão).
Para regenerar:

```bash
node scripts/exportar-conversas.js --canal=web-test
```

⚠️ **Ao ler transcrições, corte a conversa no primeiro handoff.** A `/teste` não
desliga a IA de propósito, mas o WhatsApp desliga — 31% das respostas do corpus
descrevem um bot que em produção já estaria pausado.

⚠️ **Referência para comparar rodadas: 78% de handoff** com o prompt antigo (14
em 18 conversas). Com o prompt novo, 62% em 13 conversas — mas o que mudou foi a
natureza: 5 dos 8 são lead qualificado indo fechar, e nenhum é por preço,
desconto ou FITI.

O `npm run` está barrado no Windows do Leandro pela política de execução do
PowerShell (`npm` é um `.ps1`) — por isso a chamada direta ao `node`.

## Configuração

| Item | Valor |
|---|---|
| Projeto Supabase | ref `aheoopiymromrnanhvoe` — Data API **ligada**, auto-expose de tabelas **desligada**, auto-RLS **ligada** |
| Projeto do AQUAP | `jlgailnbzybbhotmcuwc` — **não usado aqui**; a migration nunca rodou lá |
| Modelo | `claude-opus-5-5` via `@anthropic-ai/sdk` |

Banco separado do AQUAP por decisão desta sessão. Não há acoplamento: nenhuma
tabela `wa_*` referencia tabela do AQUAP — o vínculo com aluno é
`wa_contacts.evo_member_id`, que aponta para a API do EVO. Efeito colateral bom:
o anon key público do AQUAP não alcança os dados de WhatsApp.

⚠️ Com o *auto-expose de tabelas desligado*, **toda tabela nova precisa de GRANT
explícito** para aparecer na API — sem ele o sintoma é `PGRST205` ("not found in
schema cache"), que parece migration não aplicada. O padrão a copiar está no
bloco 8b da migration.

### Acesso à VPS

| Item | Valor |
|---|---|
| Host | `root@108.174.151.51`, porta **22022** |
| Chave | `~/.ssh/aquap_vps` — **é esta**; as `id_ed25519_vps` e `id_rsa_vps` não estão autorizadas neste servidor |
| Projeto | `/var/www/apac-ia-sales` |
| Domínio | **`crm.apacademia.com.br`** — DNS direto para a VPS (sem Cloudflare), nginx terminando TLS |

```bash
ssh -p 22022 -i ~/.ssh/aquap_vps root@108.174.151.51
```

### nginx e TLS — montado em 20/08/2026

A VPS já servia `apacademia`, `aqua` e `pagtos` pelo nginx, com um `.conf` por
subdomínio em `/etc/nginx/conf.d/` e certbot. O `crm.conf` seguiu esse padrão e
faz `proxy_pass` para `localhost:3100`.

O `leia.conf` foi **removido em 22/08/2026**, junto com o certificado dele —
o DNS do subdomínio já não existia, e certificado sem DNS falha a renovação a
cada 12h para sempre. Backup do conf em `/root/leia.conf.removido-2026-08-22`.

| | |
|---|---|
| Certificado | Let's Encrypt para `crm`, expira **20/11/2026**, já no `certbot-renew.timer` |
| Porta 3100 | **só no loopback** (`127.0.0.1:3100:3100` no compose) — nginx é a única entrada |
| Porta 8080 | **fechada no loopback desde 22/08/2026** — o QR sai pelo painel |

⚠️ **Se algum dia precisar emitir certificado para um subdomínio novo que esteja
atrás da Cloudflare:** ela está em **Full (strict)** e fala HTTPS com o origin.
(Não foi o caso do `crm`, cujo registro aponta direto para a VPS — a emissão
funcionou de primeira, com o proxy desligado.) Domínio sem
certificado ainda no origin faz ela devolver **526**, e o desafio HTTP-01 do
certbot nunca chega ao nginx. A saída é passar o registro para **DNS only**
(nuvem cinza) na Cloudflare, emitir, e religar o proxy. Vale só para a primeira
emissão — renovação funciona com o proxy ligado, que é como os outros renovam.

Deploy completo (código e knowledge files; o prompt não passa por aqui):

```bash
cd /var/www/apac-ia-sales && git pull && docker compose up -d --build backend
```

### Pendências de ambiente

No `.env` da VPS (`/var/www/apac-ia-sales/.env`), criado pelo `setup-vps.sh` a
partir do `.env.example`:

- ✅ `ANTHROPIC_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` — configuradas
  e verificadas em 19/08/2026: o agente respondeu pela VPS na página de teste
- ✅ `EVOLUTION_SERVER_URL` — **deixou de importar para o QR** em 22/08/2026. O
  painel usa o `base64` do corpo da resposta, não o link montado com essa
  variável. O padrão do compose passou a ser `http://evolution-api:8080`, que é
  o que resolve dentro da `apac-network` para download de mídia.
- ⚠️ `ADMIN_API_KEY` — confira se está preenchida; sem ela `/admin` responde 503
- ✅ `FOLLOWUP_HANDOFF_HABILITADO=true` — **está** no `.env` da VPS, posto à mão
  em 12/09/2026. É a exceção da lista abaixo: o padrão do código é `false`, de
  propósito, então sem essa linha a devolução de handoff sobe desligada. Backup
  do arquivo anterior em `/var/www/apac-ia-sales/.env.bak-handoff-2026-09-12`.
- ℹ️ **As variáveis abaixo NÃO estão no `.env` da VPS**, e não precisam estar:
  valem os padrões do código. Só entram lá quando alguém quiser mudar o número.

  | Variável | Padrão em vigor |
  |---|---|
  | `FOLLOWUP_DIAS_ATE_PERDIDO` | 5 dias depois da 2ª rodada |
  | `RELACIONAMENTO_DIAS_FINALIZAR` | 3 dias sem atividade |
  | `EVO_CHAMADAS_POR_MINUTO` | 32 (80% do teto de 40 do EVO) |
  | `FOLLOWUP_HANDOFF_DIAS` | 4 dias de silêncio do cliente |
  | `FOLLOWUP_HANDOFF_LOTE` | 10 devoluções por varredura |
  | `EVO_MEMBRO_CHECAGEM_HORAS` | 24h de validade do "não é aluno" |

**Armadilha do `env_file`:** uma linha que não seja comentário, vazia ou
`VAR=valor` invalida o arquivo inteiro, e o `docker compose up` aborta **sem
recriar o container** — o sintoma é o serviço antigo continuar no ar como se o
deploy não tivesse acontecido. Aconteceu em 19/08/2026 com uma linha de
separação sem `#`. Para conferir antes de subir (silêncio = válido):

```bash
grep -vnE '^\s*(#|$)|^[A-Za-z_][A-Za-z0-9_]*=' .env
```

## O painel CRM — `crm.apacademia.com.br`

Construído em 22/08/2026. Quatro superfícies, uma autenticação.

| Aba | O que faz |
|---|---|
| **Funil** | A tabela de gestão de leads. Métricas, os dois cartões de pendência, filtros por etapa/dono/origem, ordenação, e a ficha do lead numa gaveta com as ações que escrevem no EVO |
| ↳ *Venda / Relacionamento* | A chave das duas trilhas, acima dos chips de etapa. Não é filtro: é qual funil está na tela. Ver "A ramificação do funil" |
| ↳ *Em follow-up com a Leia* | Filtro: quem está na régua dela agora — primeira mensagem pós aula experimental, ou cliente que parou de responder |
| ↳ *Tipo de atendimento* | Na gaveta → Ações. Move o atendimento de trilha à mão, e grava o tipo no contato |
| **Conversas** | Histórico de **todas** as conversas, por id. Abre a thread, responde pelo WhatsApp e devolve para a Leia |
| **Simulador** | Conversar com a Leia sem WhatsApp. Herdeiro da `/teste`, agora amarrado ao consultor logado |
| **Ajustes** | Pareamento do WhatsApp (QR), webhooks do EVO, sincronização e cadastro de consultores |

### Login

**Por consultor, não senha única.** A `/teste` tem senha compartilhada porque é
sala de teste; o painel escreve venda em produção no EVO, e sem autor a tabela do
funil não sabe dizer quem agendou, quem vendeu nem de quem é o lead.

Senha em **scrypt do `node:crypto`** (`src/lib/senha.js`), sem dependência nova —
bcrypt traria compilação de binário ao build do container. Sessão em cookie
assinado, o mesmo mecanismo já validado na `/teste`.

```bash
node scripts/criar-consultor.js --nome "Nome" --email pessoa@ap.com --admin
node scripts/criar-consultor.js --email pessoa@ap.com --senha NovaSenha123  # reset
node scripts/criar-consultor.js --listar
```

Sem `--senha`, uma é sorteada e impressa **uma única vez**. Depois do primeiro
admin, os demais saem por Ajustes → Consultores.

**Trocar a senha, a partir de 23/08/2026, é pelo painel** — o script continua
existindo para o primeiro admin e para quando ninguém consegue entrar:

| Quem | Onde | Precisa da senha antiga? |
|---|---|---|
| A própria pessoa | Botão **Senha**, no cabeçalho | Sim |
| Administrador, para qualquer um | Ajustes → Consultores → **Redefinir senha** | Não |
| Sem ninguém logado | `scripts/criar-consultor.js --email … --senha …` | Não (roda no servidor) |

Mínimo de 8 caracteres nos três caminhos. **Não existe "esqueci minha senha"**:
o hash não volta atrás, e não há e-mail transacional no projeto — quem esquecer
depende de um administrador.

⚠️ **Trocar a senha não derruba sessão já aberta.** A sessão é cookie assinado
sem store (ver `crm-auth.js`): não há o que invalidar sem trocar o segredo, o
que desconectaria todo mundo. Para senha realmente vazada, o caminho é
desativar a conta — `exigirLogin` relê o usuário a cada requisição, então
`active = false` corta o acesso na hora.

A senha atual é conferida com **403, não 401**: o painel trata 401 como "a
sessão morreu" e volta para o login. Errar a digitação não pode deslogar
ninguém.

### Os dois cartões de pendência

Logo abaixo dos números do funil, e eles **mudam de cor** — âmbar quando alguém
entra na fila, vermelho quando o mais antigo passa de 30 minutos. O buraco que
fechavam era antigo: a Leia abria o handoff, calava o bot e **ninguém era
avisado**; o lead ficava em `aguardando_consultor` até alguém abrir a aba certa
por acaso.

| Cartão | Quem entra | De onde sai a conta |
|---|---|---|
| **Aguardando consultor** | Handoff aberto, ninguém assumiu | Leads em `aguardando_consultor`, por `stage_since` |
| **Consultor — contatos aguardando resposta** | Já tem consultor, e o cliente falou por último | Conversa `human` cuja **última mensagem** é `inbound` |

**Os dois particionam a fila, não se sobrepõem** (`src/services/atendimento.js`):
a segunda conta ignora quem ainda está na primeira. A mesma conversa aparecendo
nos dois faria o consultor contar duas vezes o mesmo problema.

A segunda não sai de `wa_conversations.status`: `human` só diz que o bot está
calado, não quem falou por último. Quem responde isso é a direção da última
mensagem — daí a leitura de `wa_messages`, em **uma** consulta para todas as
conversas (janela a partir da conversa parada há mais tempo), e não uma por
conversa.

Clicar no cartão abre a lista de quem está esperando, em ordem de espera: a
fila de handoff leva à ficha do lead, a de resposta leva direto à conversa. O
painel recontabiliza a cada minuto, e só com a aba à vista.

### As etapas do funil

```
novo → em_conversa → aguardando_consultor → com_consultor
     → experimental_agendada → experimental_realizada → ganho | perdido
```

**Etapa é consequência, não campo.** Ninguém marca "em conversa" — o lead está
lá porque chegou mensagem. Ninguém marca experimental agendada — ela está porque
o EVO aceitou o agendamento. Cada avanço grava um evento em `crm_lead_events`
dizendo quem causou e por quê.

Isso não foi preferência de desenho: **nos 50 prospects mais recentes do EVO,
`currentStep` está null em 100% e `temperature` vazio em 100%.** Espelhar o EVO
teria espelhado campo em branco. O funil que depende de alguém arrastar cartão é
exatamente o que já não funciona nesta academia.

Os gatilhos automáticos (`funil.aoReceberMensagem`, `aoAbrirHandoff`,
`aoConsultorAssumir`) usam `somenteAvanco: true` — nunca retrocedem nem reabrem
lead fechado. Só o consultor, pelo painel, pode puxar para trás: é ele quem sabe
que a pessoa desistiu depois de agendar.

⚠️ **Todas as chamadas de funil no fluxo do WhatsApp passam por `moverFunil()`,
que engole exceção.** O funil é observação, não caminho crítico: se o Supabase
engasgar na hora de gravar a etapa, a mensagem do cliente ainda tem que ser
respondida.

### Tabelas novas (migration 002)

| Tabela | Papel |
|---|---|
| `crm_users` | Consultores, com hash de senha |
| `crm_leads` | A linha do funil. **Desnormalizada de propósito**: experimental, venda e última atividade em colunas próprias, para a tela mais aberta do painel responder com um SELECT só |
| `crm_lead_events` | O razão: toda mudança de etapa, escrita no EVO e ação de consultor |
| `crm_evo_webhook_events` | Envelope cru do EVO, guardado antes de interpretar, para reprocessar sem depender de reentrega |
| `crm_evo_poll_state` | Estado do poller |

Duas UNIQUE parciais que valem conhecer: um contato do WhatsApp tem no máximo
**um** lead aberto (fechados podem se acumular — quem cancelou ano passado e
voltou é lead novo), e um `evo_id_prospect` não se repete.

⚠️ **Auto-expose de tabelas está desligado neste projeto.** O bloco 9 da migration
(GRANTs para `service_role`) não é opcional — sem ele a API responde `PGRST205`,
que parece migration não aplicada e não é.

## A integração com o EVO

### O client foi reescrito

`src/services/evo-client.js` foi refeito contra o [swagger
oficial](https://evo-integracao-api.w12app.com.br/swagger/v1/swagger.json),
conferido em 22/08/2026. **Três caminhos estavam errados** e só falhavam em
runtime:

| Estava | É |
|---|---|
| `/api/v1/services` | `/api/v1/service` — singular. O plural é 404 |
| `/api/v1/members` | `/api/v2/members` |
| `POST /api/v1/members` para criar prospect | `POST /api/v1/prospects`. O antigo criava **membro** |

O terceiro era o motivo de `cadastrar_prospect` estar em `PAUSED_TOOLS`.

⚠️ **`POST /api/v1/activities/schedule/experimental-class` recebe tudo por QUERY
STRING.** Não tem corpo. Mandar JSON no body devolve 400 sem dizer por quê.

⚠️ **O campo de atividade inativa é `inactive`, não `isActive`.** Filtrar por
`isActive !== false` deixa passar tudo, porque o campo não existe — e aí plano
desativado é oferecido ao cliente.

### O que os webhooks do EVO cobrem — e o que não cobrem

Eventos assinados: `NewSale`, `RecurrentSale`, `CreateMember`,
`CreateMembership`, `ActivityEnroll`, `TransferProspect`.

⚠️ **Não existe evento de mudança de etapa ou status de prospect no EVO.** A lista
completa da doc é de criação e alteração de membro, contrato, produto, serviço,
venda, matrícula em atividade e transferência — nada sobre a evolução da
oportunidade. Por isso existe o **poller** (`evoSync.sincronizarProspects`),
que roda no `evo-sync-worker` a cada 15 min.

⚠️ **O papel dele mudou em 12/09/2026.** Ele não é mais quem descobre a
conversão — `CreateMember` e `NewSale` entregam isso em tempo real. Ele é a
**rede** embaixo do webhook, que é entrega best-effort: o que se perder numa
instabilidade não volta sozinho.

E ele passou a custar **uma** requisição por ciclo, não uma por lead. Lia
prospect a prospect (27 leads × 96 ciclos = 2.592/dia, 75% do consumo da conta)
e, pior, era **cego**: `GET /api/v1/prospects?idProspect=N` devolve **null para
prospect já convertido**, então o `if (!p) continue` engolia justamente o caso
que ele existia para detectar. Agora pergunta "quem converteu desde a última
vez?" com `conversionDateStart` e cruza com os leads locais aqui.

⚠️ Ele **nunca** detectou aula marcada no balcão, apesar do que a versão antiga
deste parágrafo sugeria: só lia campos do prospect. Quem cobre isso é o
`NewSale` da venda de R$ 0 — ver a seção de 12/09.

O envelope que o EVO manda é enxuto — `{ IdW12, IdBranch, IdRecord, EventType,
ApiCallback }`. O dado real está atrás do `ApiCallback`, que é outra chamada
HTTP. Por isso `/webhook/evo` responde na hora e processa depois: fazer a segunda
chamada dentro da requisição faria o EVO esperar por nós e reentregar por timeout.

⚠️ **O `ApiCallback` é validado contra o host do EVO antes de ser seguido.**
Seguir URL arbitrária vinda de webhook é SSRF, e este processo alcança a rede
interna do Docker.

Registrar os webhooks: Ajustes → Webhooks do EVO → **Registrar**. É idempotente.
Depende de `EVO_WEBHOOK_SECRET` estar no `.env` — sem ele `/webhook/evo` responde
503 (fail-closed, porque o endpoint escreve no funil).

### ⚠️ A presença da aula experimental: quem veio, quem não veio, quem não se sabe

**Regras do responsável, 10/11/2026** (`presencaNaSessao` em `aula-regras.js`).
Quem faz a chamada é o professor, que em dia movimentado deixa de finalizar a
aula. Na virada do dia o EVO finaliza sozinho e dá **falta a toda oportunidade**,
porque ela não passa pela catraca. E "Presente" numa sessão **aberta** é só o
padrão do EVO (`status: 0`), não presença.

| Sinal na sessão | Resultado |
|---|---|
| presença em aula finalizada, à mão ou automática | **veio** (a qualquer hora) |
| falta em aula finalizada, vista **antes das 22h** do dia da aula | **não veio** |
| falta em aula finalizada, vista às 22h ou depois | **indeterminado** |
| falta justificada em aula finalizada | **não veio** (só gente justifica) |
| aula não finalizada | ainda aberta — nada a concluir |

⚠️ **A API não expõe quando a aula foi finalizada** — existe só `isFinalized`.
A prova é **o momento em que o sistema viu**: por isso `observarPresencas`, no
ciclo de 10 min do follow-up, olha as aulas de hoje 50 min depois do início, a
cada 2 h e uma última vez a partir das 21h, até as 22h. Toda conferência da aula
(`conferirAulaMarcada`: lembrete, horário da aula, pós-aula, aviso à equipe,
observação) grava o que viu:

- veio → etapa "Experimental realizada" e evento `experimental_realizada` (o
  mesmo do aviso da automação "aula experimental realizada");
- não veio → `experimental_status = 'faltou'` e evento `experimental_falta`;
- indeterminado → nada: a Leia pergunta "você conseguiu vir?" em vez de
  afirmar, e o consultor recebe "presença indeterminada — confirmar com o
  professor".

Presença já registrada não é rebaixada para falta.

**Histórico.** Até 26/10/2026 havia uma regra parecida (reconsulta de 3 em 3 h,
desistência às 22h), que tratava a falta como sempre confiável e a presença como
duvidosa. Ela saiu no commit `9aea124` porque a consulta mandava os dois números
da pessoa juntos (o EVO recusava com 400 — nenhuma presença lida em 28 aulas), e
a presença passou a vir só do aviso da automação. De 26/10 a 10/11, a falta
lançada no EVO não era usada. Conferido em 10/11 nas 22 aulas de ±14 dias: as
passadas tinham "Falta" finalizada, vista agora depois das 22h — indeterminado;
a da Joyce (09/11) estava finalizada com presença — veio; a da Melissa (27/10)
com falta justificada — não veio.

### ⚠️ Permissões do token do EVO — três escritas estão bloqueadas

Levantado em 22/08/2026 por sondagem com dados inválidos de propósito
(403 = sem permissão; 400 = tem permissão e o EVO só recusou o dado —
nada foi criado).

| Endpoint | Situação |
|---|---|
| `POST /api/v1/webhook` | ❌ **403** — sem permissão |
| `POST /api/v2/sales` | ❌ **403** — sem permissão |
| `POST /api/v1/notifications/prospect` (follow-up) | ❌ **403** — sem permissão |
| `PATCH /api/v1/prospects` | ✅ permitido |
| `POST /api/v1/prospects/convert` | ✅ permitido |
| `POST /api/v1/activities/schedule/experimental-class` | ✅ permitido |
| Todos os `GET` usados pelo painel | ✅ permitidos |

⚠️ **`POST /api/v1/prospects` (criar prospect) não foi sondado**, porque a
única forma seria criar um prospect de verdade — não há DELETE. O `PATCH` da
mesma família está liberado, o que é um bom sinal, mas **não é prova**: a
permissão do EVO é por endpoint, não por família.

**Não é chamado com a W12 — é auto-serviço.** No EVO, em **Configurações →
Integrações**, expanda a chave de integração e marque os endpoints. A doc de
permissões diz que todo endpoint da API Reference pode ser habilitado ali.

Enquanto essas três não forem liberadas:

- **Webhooks não podem ser registrados** — o funil não recebe venda nem
  conversão por push. O poller cobre parte disso, mas só a parte de prospect.
- **Registrar venda pelo painel falha** com 403.
- **Follow-up no EVO falha** com 403.

O agendamento de experimental e o cadastro de prospect (provavelmente)
funcionam.

### O que o `EVO_API_TOKEN` da VPS era

Até 22/08/2026 o `.env` da VPS tinha o **placeholder** `cole-aqui-o-token-evo`
no lugar do token. Nunca funcionou de lá — passou despercebido porque as tools
do EVO estavam pausadas e nada na VPS chamava a API. Corrigido no mesmo dia,
com backup em `.env.bak-token-2026-08-22`.

Vale como alerta geral: **o `setup-vps.sh` copia o `.env.example`**, e valor de
exemplo que não é substituído fica esperando o dia em que alguém finalmente usa
aquela integração.

### O modo ensaio

`EVO_DRY_RUN=true` faz cadastro de prospect, agendamento e venda **não saírem**
para o EVO: são registrados no log e devolvem `{ dryRun: true }`, e o funil anda
igual. Leitura continua real nos dois modos.

Existe porque **não há filial de testes na conta** — toda escrita é produção. O
painel mostra uma fita âmbar no topo quando está ligado, para ninguém achar que
vendeu e a venda não existir.

**A VPS está com `EVO_DRY_RUN=true`.** Para valer de verdade, troque no `.env` e
recrie o container.

## A ramificação do funil — venda x relacionamento

Criada em 31/08/2026. Migrations **009** e **010**, aplicadas no mesmo dia.

⚠️ **Em ambiente novo, as duas rodam ANTES do deploy do código, nesta ordem.** A
009 só adiciona o rótulo `finalizado` ao enum `crm_stage`, sozinha, porque o
Postgres proíbe usar um rótulo novo na mesma transação em que ele foi criado — e
a 010 o usa em índice parcial. Código no ar sem as colunas derruba a tela do
funil com `column crm_leads.trilha does not exist`.

`garantirLeadDoContato` abre uma linha em `crm_leads` para **todo** contato que
escreve, e o número é o principal da academia. Até aqui todos corriam no mesmo
funil de venda: quem quer comprar, o aluno perguntando o horário da natação, o
cliente de convênio, o fornecedor de toalha e o vendedor de software. O efeito
não é cosmético — é que a leitura do painel deixa de valer:

- **"Leads abertos"** conta aluno matriculado.
- **"Parados há 2+ dias"** conta o fornecedor que nunca teve o que responder.
- **A conversão** sai dividida por um denominador cheio de gente que nunca
  esteve comprando.

### As duas trilhas

| `trilha` | Etapas | Para quem |
|---|---|---|
| `lead` | novo → em conversa → aguardando/com consultor → experimental → **ganho/perdido** | Quem quer conhecer, contratar ou voltar a treinar |
| `relacionamento` | em conversa → aguardando/com consultor → **finalizado** | Aluno, convênio/agregador, fornecedor, e o resto |

As três primeiras etapas são as **mesmas** nas duas: chegar mensagem, abrir
handoff e o consultor assumir acontecem igual dos dois lados, e são os mesmos
gatilhos que movem. O que muda é o fim da linha.

`finalizado` não é `ganho` nem `perdido` de propósito: os dois entram na
conversão, e responder o horário da natação para um aluno não é venda ganha nem
venda perdida.

### Quem decide, e onde fica gravado

| Quem | Como |
|---|---|
| A Leia | tool `definir_tipo_atendimento`, assim que a conversa deixa claro com quem ela fala |
| O consultor | gaveta do lead → Ações → **Tipo de atendimento** |
| A varredura de follow-up | ao descobrir no EVO que o "lead" tem contrato ativo, grava `aluno` |
| `mudarEtapa` | ao fechar uma venda (`ganho`), marca o contato como `aluno` |

**O tipo mora no CONTATO (`wa_contacts.tipo_contato`), a trilha mora na linha.**
São perguntas diferentes: "este número é de um aluno" é permanente e vale para o
próximo atendimento dele; "este atendimento é de venda" vale para esta linha.
Sem a memória no contato, o mesmo aluno voltaria a nascer como lead toda vez que
abrisse conversa.

⚠️ **Linha fechada não é reclassificada.** Um lead `ganho` continua `ganho` na
trilha de venda para sempre, mesmo depois de a pessoa virar aluna — senão a
venda some da conversão no dia seguinte ao fechamento. A classificação nova vale
para o contato e para o próximo atendimento.

**O caminho de volta existe e é automático.** Se um fato de venda cair numa
linha de relacionamento (o aluno agendou experimental de outra modalidade, ou
comprou mais um plano), `mudarEtapa` devolve a linha à trilha de venda, com
evento no razão. Recusar a etapa esconderia uma venda de verdade do funil.

**Mover à mão é liberado, e a trava vale só para o automático.** O consultor
está olhando a conversa: quando ele diz que aquilo não é venda, é ele quem sabe.
A rota do painel chama com `forcar`, e a linha vai mesmo tendo experimental
marcada — a etapa vira "Com consultor", que é a única parada do outro lado que
descreve o que está acontecendo.

A trava existe contra a **varredura**: ela pergunta ao EVO, descobre contrato
ativo num lead que marcou experimental e, sem a trava, arrastaria a linha para o
relacionamento — apagando o agendamento do funil e cancelando o lembrete da
aula junto. O cliente perderia a aula por causa de uma reclassificação que
ninguém pediu.

O que nem o consultor move é **atendimento encerrado**. Aí o painel diz o que
aconteceu ("o contato ficou marcado como X e o próximo atendimento dele já nasce
assim") em vez de dizer que moveu.

### O que a ramificação muda no follow-up

A régua de venda passou a filtrar `trilha = 'lead'` **na consulta**, e não só no
fim do laço. Antes, a única defesa era `situacaoComercial()` — uma ida ao EVO
por lead candidato, na última linha da varredura. Ela continua lá, para quem
ninguém classificou ainda, mas quem já é conhecido nem entra na lista:

- menos chamada ao EVO por varredura;
- o worker confere a trilha **de novo** antes de enviar, porque entre o
  agendamento e o envio passam horas — e é nesse intervalo que a Leia descobre
  que o "lead" é o fornecedor;
- `encerrarSemResposta` não marca `perdido` fora da trilha de venda: quem não é
  venda não é venda perdida.

### Como um atendimento de relacionamento termina

Sozinho, por inatividade — `RELACIONAMENTO_DIAS_FINALIZAR`, padrão **3 dias**,
0 desliga. Roda no ciclo do worker de follow-up, não manda mensagem nenhuma e
só toca a trilha de relacionamento.

Existe porque ninguém volta ao painel para encerrar a conversa de quem perguntou
o horário e foi treinar. Sem prazo, a coluna CONVERSAS só cresce — e painel que
nunca esvazia é painel que ninguém olha. Escrevendo de novo, a pessoa abre um
atendimento **novo**, na mesma trilha (o tipo mora no contato): cada assunto é
um atendimento, que é o que se quer contar.

## Follow-up de venda — a régua que recupera quem some

> ⚠️ **Desde 16/11/2026 a régua de silêncio e as sondagens são outras:** uma
> retomada em menos de 24 h, e depois o consultor (ver a primeira seção deste
> documento). O que se lê abaixo sobre duas rodadas, 2 e 4 dias e sondagens
> de depois da aula é a régua antiga; a janela de contato, o lembrete e a
> conversa de depois da aula continuam valendo.

O agente só roda quando chega mensagem: um `messages.create` por mensagem
recebida, sem agendador. Consequência que valeu meses de silêncio: **quem some,
some sem que ninguém saiba**, e nenhuma regra de prompt recupera essa conversa,
porque não existe turno em que o modelo possa agir.

`workers/followup-worker.js` é esse turno.

São **três réguas**, disjuntas por construção. As duas primeiras mandam
mensagem; a terceira só devolve a conversa à Leia, para a segunda poder agir.

**Régua da aula** — para quem marcou experimental. Nasce do agendamento:

| Quando | Tipo | O que faz |
|---|---|---|
| 24h antes da aula | `ae_lembrete_24h` | Confirma presença, reforça o valor, diz o que levar |
| 4h depois da aula | `ae_pos_aula` | **Consulta presença no EVO** e conversa de acordo |
| +2 dias | `sondagem_1` | "O que falta para você decidir?" |
| +4 dias | `sondagem_2` | Última, porta aberta |
| +5 dias sem resposta | — | Lead vira `perdido` explícito |

**Régua do silêncio** — para quem sumiu em qualquer outro ponto do funil: no
meio da conversa, depois de ouvir o preço, depois de um consultor prometer
retorno. Não nasce de fato nenhum, porque silêncio não é um fato: é a ausência
dele, e ninguém emite um evento "o cliente não respondeu". Nasce de uma
varredura (`varrerSilenciosos`).

| Quando | Tipo | O que faz |
|---|---|---|
| 2 dias calada | `silencio_1` | Retoma o assunto onde parou, sem comentar o sumiço |
| +2 dias (4º dia) | `silencio_2` | Última, reconhece que pode não ser o momento |
| +5 dias sem resposta | — | Lead vira `perdido` explícito |

O relógio é a **nossa última fala sem resposta** — da Leia ou do consultor.
Cobrança e campanha (`sent_by` começando com `app:`) não contam: quem não
respondeu a um boleto não é um lead em silêncio, e quem não respondeu à abertura
de campanha tem a porta de consentimento dela.

Não há encadeamento em código entre as duas rodadas: como a própria cutucada
vira a nossa última fala, a mesma regra aplicada duas vezes já produz "2 e 4
dias". O efeito colateral é o desejado — se o consultor responder à mão no dia
3, a mensagem dele reinicia o relógio.

**Régua da devolução de handoff** — a terceira, desde 12/09/2026. Quando o
consultor assume, a conversa vira `human` e as duas réguas acima param de
enxergar o lead: a varredura só olha conversa `active` e o worker cancela o que
estava agendado. Isso está certo enquanto o atendimento acontece — a Leia
entrando por cima do consultor já produziu estrago (25/08, a conversa da
Gisleide). O que faltava era o outro lado: **nada devolvia a conversa quando o
atendimento parava**.

`retomarHandoffsMudos` devolve à Leia quando o **cliente** calou há
`FOLLOWUP_HANDOFF_DIAS` (4) — e só nesse caso. Quando quem sumiu foi o
consultor (última mensagem do cliente), devolver seria mandar a Leia responder
alguém que espera gente; esse caso é do cartão "aguardando resposta". Também não
toca em `aguardando_consultor`, que é fila atrasada, nem em etapa encerrada.

Roda no mesmo relógio da varredura de silêncio, **antes** dela: é a devolução
que torna o lead elegível, então o handoff que emudeceu já entra como candidato
na mesma passada. Ligada por `FOLLOWUP_HANDOFF_HABILITADO` (padrão `false`).

**O `perdido` do fim das réguas** é `encerrarSemResposta`, no ciclo do
worker. A espera é `FOLLOWUP_DIAS_ATE_PERDIDO` (padrão 5, 0 desliga), contada do
**envio da segunda rodada** — é o tempo de a pessoa responder à última mensagem,
não um silêncio novo.

"Não respondeu" é decidido em `wa_messages`, procurando mensagem **inbound**
depois daquele envio. Era decidido em `crm_leads.last_activity_at` até
31/08/2026, e não podia ser: aquela coluna é encostada por mudança de etapa, por
classificação de contato e por envio nosso — inclusive pelo próprio follow-up.
Bastava uma delas para o lead virar, para sempre, "alguém que respondeu" sem
nunca ter respondido.

⚠️ Ele **nunca rodou até 31/08**: nenhuma `silencio_2` tinha 5 dias. A primeira
execução, em 05/09, pega o acúmulo inteiro de uma vez.

**Para ver quem está na régua agora**, o painel tem o filtro *Em follow-up com a
Leia*, no funil. Critério: `ae_pos_aula` (a primeira mensagem depois da aula) ou
as rodadas de quem parou de responder, em `pendente` ou `enviado` nos últimos 7
dias. Fora fica `ae_lembrete_24h` — recado de agenda não é retomada. O corte de
7 dias é o que faz a lista drenar em vez de virar o histórico de todo mundo que
um dia recebeu follow-up. Em 31/08: 89 leads na régua, 75 abertos na venda.

**Por que tipos próprios e não `sondagem_*`:** o índice único é
`(lead_id, tipo) WHERE pendente`, então reaproveitar faria um lead que sumiu
antes da aula colidir com a própria régua pós-aula — e gastar as duas rodadas
dela antes da aula acontecer. Além disso o roteiro mentiria: `sondagem_1` afirma
"você passou pela experiência", e quem está em `silencio_1` pode nunca ter
pisado na academia. A varredura recusa abrir uma régua quando a outra já correu.

### Três decisões que não são detalhe

**A mensagem é gerada no envio, não guardada no agendamento.** Ela depende de um
fato que só existe depois: se a pessoa compareceu. Texto pronto produziria "como
foi a aula?" para quem faltou, e essa mensagem não tem desfazer.

**A instrução que orienta cada mensagem NÃO entra no histórico.** Vai como turno
de usuário marcado com `[INSTRUÇÃO INTERNA DO SISTEMA]`, orienta aquele turno e
some. Gravá-la criaria uma fala falsa do cliente em todas as conversas
seguintes.

**Três cancelamentos**, e a diferença entre eles importa:

- Lead que fechou ou foi perdido → cancela **tudo**. Fica em `mudarEtapa`, que é
  o caminho comum de painel, webhook do EVO e poller.
- Cliente que responde → cancela **as sondagens e as cutucadas de silêncio**. O
  lembrete da aula e a conversa pós-aula ficam de pé: dependem da aula, não do
  silêncio.
- Conversa que o consultor assumiu (`status = human`) → nada é enviado. Quem
  fala é ele.

Cancelar, e não apagar, é o que **devolve a rodada**: a varredura só é bloqueada
por `pendente` e `enviado`, então quem respondeu e sumiu de novo volta a ser
elegível — partindo da rodada em que parou.

### A régua de silêncio não fala com aluno matriculado

`garantirLeadDoContato` abre um lead para **todo** contato que escreve no
WhatsApp, e o número é o principal da academia. Aluno perguntando o horário da
natação vira lead em `em_conversa` igual a quem nunca pisou aqui — e se parasse
de responder, receberia "o que falta para você decidir?".

`is_prospect` não resolve: nasce `true` em `contacts.js` e em `teste.js`, e
**nenhum código o coloca em false**. O mesmo vale para `wa_contacts.evo_member_id`
(0 de 11 contatos em 20/08/2026). Isso já estava documentado em `ai-agent.js`, e
lá a conclusão foi não afirmar nada ao agente. Aqui a conclusão é outra, porque
aqui dá para **perguntar ao EVO**: `situacaoComercial()` resolve o `idMember`
(pelo vínculo do lead ou por telefone) e chama `situacaoDoMembro`.

| Situação | Resultado |
|---|---|
| Sem cadastro de aluno | `lead` — cutuca |
| Contrato ativo | `aluno` — **não** cutuca |
| Parado há menos de `EVO_MESES_REATIVACAO` (3) | `aluno` — não cutuca |
| Parado há mais que isso, ou sem contrato nenhum | `lead` — cutuca |

A definição de "aluno" é a mesma que libera aula experimental. Usar outra aqui
criaria duas definições no mesmo sistema.

⚠️ **Falha fechada.** EVO fora do ar devolve `indefinido` e a cutucada **não**
sai. É a escolha certa entre os dois erros: adiar um lead custa uma hora, porque
a varredura repete; cutucar um aluno pagante custa a relação com ele. Como a
consulta é a única que sai para a rede, ela fica por último — só para quem já
passou por todos os outros filtros.

### Carência de campanha

Quem **recebeu e não respondeu** fica `CAMPANHA_CARENCIA_DIAS` (30) fora das
campanhas seguintes. Não é supressão: quem pede para sair vai para
`crm_supressoes` e não volta. Silêncio quer dizer "agora não", não "nunca".

O filtro é `status = 'enviado'` — como os status dos alvos são exclusivos e quem
responde vira `respondeu`, a consulta já significa "recebeu e ficou calado".

Vale nos **dois** caminhos de entrada, e isso não é redundância: `montarAlvos` é
o caminho do segmento montado aqui, mas a coorte real entra por
`absorverSegmentacao` — a automação do EVO dispara um POST por pessoa e nunca
passa pelo primeiro. Foi assim que as 47 chegaram.

É filtro de **entrada**, como a supressão: quem está em carência não aparece nas
contagens da campanha, senão a taxa de resposta passa a ter no denominador gente
que nunca teve chance de responder.

### Acionar o acumulado à mão

A varredura enxerga `FOLLOWUP_SILENCIO_JANELA_DIAS` para trás (padrão: 7). O
teto existe para o primeiro ciclo depois do deploy não acordar lead de meses
atrás, para quem uma retomada não é retomada, é abordagem fria.

Quem parou antes disso se alcança pelo painel:

```http
POST /crm/api/followups/varredura
{ "janelaDias": 30, "lote": 25, "simular": false }
```

**Simula por padrão.** Sem `"simular": false` explícito nada é gravado: a
resposta lista quem entraria, com quantos dias de silêncio, por qual rodada e a
que horas cada mensagem sairia. É ação em lote sobre cliente real — a ordem
certa é ler a lista antes.

Não existe rotina separada de recuperação porque o critério de dias é um **piso**
(`>= dias`), não uma igualdade: um lead parado há 5 dias que nunca foi cutucado
entra normalmente. É a mesma função, com a janela aberta.

### A janela de contato ativo

Toda mensagem que parte da academia respeita a janela, que **depende do dia**:

| Dia | Janela |
|---|---|
| Segunda a sexta | 9h00 – 20h30 |
| Sábado | 9h00 – 13h00 |
| Domingo | **sem contato** |

`dentroDaJanela()` empurra o que cai fora: antes de abrir, num dia que abre, vai
para a abertura do mesmo dia; fechado ou já encerrado, vai para a abertura do
**próximo dia com contato** — o que faz sábado à tarde saltar o domingo inteiro
e cair na segunda. Testado em virada de dia e de mês.

Sábado e domingo entraram em 28/08/2026. Até então domingo era dia normal, com a
justificativa de que "mandar WhatsApp no domingo de manhã não incomoda ninguém".
A regra da academia é outra, e a janela agora reflete o horário da recepção:
mensagem que a pessoa responde às 16h de sábado não tem quem atenda.

⚠️ A mesma janela vale para a **campanha**. Ela espelhava as constantes num
arquivo próprio; o espelho saiu junto, porque espelho de regra que muda vira
divergência — a campanha espalharia até 20h30 num sábado e o excedente
desabaria todo nas 9h de segunda.

### O lembrete que anda para trás

A regra dos outros follow-ups é empurrar para a frente. O `ae_lembrete_24h` é a
exceção, e precisa ser: 24h antes de uma aula de segunda cai no domingo, e
empurrar para a frente daria "próxima abertura = segunda às 9h" para uma aula
das 9h — o aviso chegando quando a pessoa já deveria estar lá.

A decisão não é "o ideal caiu em dia sem contato?", e sim **"o horário ajustado
ainda avisa com pelo menos 6h de antecedência?"**:

| Aula | Lembrete |
|---|---|
| Segunda, antes das 15h | **Sábado**, na mesma hora (preso a 13h) |
| Segunda, 15h ou depois | Segunda de manhã, 9h |
| Qualquer outro dia | 24h antes, como sempre |

As 6h reproduzem a regra da academia — "segunda a partir das 15h, aviso na
segunda de manhã" — sem escrever as 15h em lugar nenhum: o dia abre às 9h, e
9h + 6h = 15h. Escrita como antecedência em vez de hora de corte, a regra
sobrevive a uma mudança de abertura e cobre sozinha o caso que a hora de corte
deixava passar: aula de **domingo à tarde**, cujo ideal cai no sábado à tarde —
dia com janela, mas fora dela — e que a primeira versão jogava para a segunda,
depois da aula.

### O que ainda não existe

O **pós-venda** (D+1 a D+300, renovação a D-30) foi desenhado mas não
implementado. Quando for, vale prompt separado — o maquinário de venda (âncora
de preço, matriz de objeções) é ativamente nocivo numa conversa de retenção, e
54 mil caracteres com a ressalva "mas se já for cliente, não venda" vazam. A
infra já suporta: `loadPrompt(slug)` e `processMessage({ promptSlug })` são
parametrizados.

⚠️ **Não unificar o banco com o AQUAP sem resolver o isolamento antes.** Os
projetos foram separados de propósito, e o motivo está registrado: o anon key
público do AQUAP vai no bundle do Next.js e não pode alcançar conversa de
cliente.

## Prompt: arquivo × banco

`src/prompts/vendas.md` é a fonte de verdade **para humanos**, mas o agente lê
o prompt de `wa_ai_prompts` — só os knowledge files vêm do disco. Editar o
arquivo não muda nada no atendimento até rodar:

```bash
npm run prompt            # publica vendas.md no banco (com backup do anterior)
npm run prompt -- --dry   # só compara os dois, sem gravar
```

Isso já mordeu uma vez: entre 15/08 e 19/08/2026 o arquivo dobrou de tamanho
(matriz de objeções, garantia de 21 dias, formas de pagamento, ponteiros para
`operacional-adulto.md` e `contrato-resumo.md`) enquanto o banco seguia na
versão de 15/08 — o agente atendia com um prompt que ninguém estava mais
editando. Sincronizado em 19/08/2026; a versão anterior ficou em
`data/backups/`.

O agente recarrega o prompt em até 5 minutos, ou na hora com
`POST /admin/reload-cache`.

## Página de teste — `/teste`

Sandbox web para o time conversar com a Leia sem WhatsApp. Serve para colocar
outras pessoas testando o roteiro e **juntar histórico real de conversa** para
ajustar prompt e base.

| Item | Valor |
|---|---|
| URL | **substituída pela aba Simulador do painel**, em `https://crm.apacademia.com.br`. A rota `/teste` continua no código, mas sem domínio próprio |
| Senha | `Leia` (única, sem usuário) — troque em `TESTE_SENHA` |
| Canal no banco | `wa_conversations.channel = 'web-test'` |
| Desligar | `TESTE_HABILITADO=false` + restart |

### Subir na VPS

```bash
cd /var/www/apac-ia-sales
git pull
docker compose up -d --build backend
```

Confira em `https://crm.apacademia.com.br/health` antes de mandar o link para o
time. Não abra a 3100 no firewall: ela escuta só no loopback de propósito.

### Como os testes ficam gravados

Cada aba de navegador vira um contato próprio, com telefone sintético
(`teste-<uuid>`), tag `teste-web` e conversa no canal `web-test`. Isso mantém a
análise num lugar só sem misturar com atendimento real: `/admin/metrics` conta
as conversas de teste num bloco `testes` à parte, fora de `conversations`.

O testador pode se identificar no campo de nome (é rótulo, não login) e usar
**Nova conversa** para zerar o contexto e repetir um roteiro do começo.

**Handoff se comporta diferente aqui de propósito:** ele é gravado em
`wa_human_handoffs` (com `[teste-web]` no motivo) e aparece na tela, mas **não
desliga a IA** — no WhatsApp o bot pararia, e o teste morreria justamente no
ponto que mais interessa avaliar.

### Coletar o histórico para análise

```bash
npm run conversas                      # últimos 30 dias, todos os canais
npm run conversas -- --canal=web-test  # só a página de teste
npm run conversas -- --dias=7
```

Gera `data/conversas/transcricoes.md` (para ler) e `conversas.json` (para
cruzar números), e imprime total de conversas, mensagens, taxa de handoff e os
motivos mais frequentes. Telefone de cliente sai mascarado; a pasta está no
`.gitignore`. O script lê o Supabase direto — precisa de `SUPABASE_URL` e
`SUPABASE_SERVICE_ROLE_KEY` no `.env` da máquina onde rodar.

Para espiar sem gerar arquivo: `GET /admin/conversas-teste` (header
`X-Api-Key`).

### Os scripts do repositório, num lugar só

Todos leem o `.env` da máquina onde rodam e falam com a **produção** — não há
ambiente de teste. Os que escrevem avisam antes ou têm `--dry`.

| Comando | O que faz | Escreve? |
|---|---|---|
| `npm run prompt` | publica `vendas.md` em `wa_ai_prompts` | sim (com backup e `--dry`) |
| `npm run conversas` | exporta o histórico para `data/conversas/` | não |
| `npm run grade` | gera a grade horária a partir do EVO | arquivo local |
| `npm run campanha` | status, pausar, retomar campanha | sim |
| `npm run consultor` | cria consultor, reseta senha, lista | sim |
| `npm run classificar` | pergunta ao EVO quem tem contrato ativo e marca o contato como `aluno` | sim (tem `--dry`) |

`npm run classificar` é o da ramificação: percorre a trilha de venda aberta,
consulta o EVO e reclassifica só quem tem contrato ativo. `--limite=N` para ir
em lotes. ⚠️ Com o backend no ar, rode com `EVO_CHAMADAS_POR_MINUTO=16` — as
duas janelas de cota somam contra o mesmo teto de 40/min do EVO.

⚠️ **`npm run` está barrado no Windows do Leandro** pela política de execução do
PowerShell (`npm` é um `.ps1`). Pelo Git Bash funciona; pelo PowerShell, chame o
`node scripts/<arquivo>.js` direto.

### Limites e riscos aceitos

- ~~**É HTTP puro, sem TLS.**~~ **Resolvido em 20/08/2026:** a página só é
  servida por HTTPS, hoje em `https://crm.apacademia.com.br`. Continua valendo a ressalva da
  **senha padrão `Leia`**, única e compartilhada — troque em `TESTE_SENHA`, ou
  desligue com `TESTE_HABILITADO=false` quando a rodada acabar. O backend avisa
  isso no log a cada restart.
- **Cada resposta gasta crédito de API.** Por isso os tetos: 8 tentativas de
  senha por IP a cada 15 min, 1,2s entre mensagens, 80 mensagens por sessão e
  800 por dia (`TESTE_MAX_MSGS_*`).
- Os contadores vivem em memória: reiniciar o container zera todos.
- **Desligue a página quando a rodada de testes acabar** — senha curta em IP
  público não é para ficar no ar indefinidamente.

## O que foi feito em 09/10/2026

Sessão de ajuste da Leia no WhatsApp, a partir de três conversas reais. Commits
`461c8f3` e `05b70f6`, os dois no ar.

| | |
|---|---|
| Deploy | `05b70f6`, VPS igual ao repositório |
| Prompt no banco | publicado (backup em `data/backups/prompt-vendas-2026-10-09T14-04-59-545Z.md`) |
| Migrations | 001–017 aplicadas — de 011 a 017 conferidas hoje, tabela por tabela |
| Working tree | limpo: o trabalho de grade pendente desde 09/09 entrou no `461c8f3` |

### 1. Recado para alguém da academia não é engano

**O caso:** em 08/10 a Vanessa, professora, escreveu "Cátia qdo chegar a
avaliação pode pedir pra subir por favor, ou me avisa q eu desço". A Leia
respondeu que a mensagem tinha vindo para o número errado — "aqui não tem
nenhuma Cátia". A Cátia é consultora. Só houve transferência depois de a Vanessa
corrigir, e a pergunta seguinte ("você sabe se o Lucas trabalha aí?") ficou sem
resposta.

Não era caso isolado. Em 02/09 a neta da Dona Helena escreveu "Chamei Uber para
a minha vó / Chega em 3 minutos" e ouviu que a mensagem "pode ter vindo parar
aqui sem querer". O padrão é o mesmo: quem escreve como se o outro lado já
soubesse do contexto vira "engano". E a Leia não conhecia o nome de ninguém da
equipe.

**O que mudou** (`vendas.md`, "Recado para alguém daqui não é engano", dentro
da Abertura):

- Mensagem que cita alguém pelo nome, fala de aula, avaliação, aluno ou de
  alguém na academia, ou pede uma ação aqui dentro, é recado. A Leia se
  apresenta, diz que vai passar o recado e transfere **no mesmo turno**, com
  para quem, de quem, o quê e se é para agora no `motivo`. Sem perguntar nada
  antes: recado tem hora.
- Nunca afirma que alguém não trabalha aqui.
- Engano só quando nada na mensagem pode ser da academia. Na dúvida, pergunta
  para quem é o recado.
- Na tabela de tipos, "alguém da própria equipe" é `outro`. As descrições de
  `transferir_para_humano` e `definir_tipo_atendimento` (`ai-tools.js`) repetem
  a regra.

### 2. A equipe na base, com cargo e área

Tabela "Equipe de atendimento" em `informacoes-gerais.md`:

| Nome | Cargo | Cuida de |
|---|---|---|
| Lucas | Gerente — também atende como consultor | gerência e time comercial |
| Larissa | Coordenadora — não atende como consultora | professores e atividades |
| Cátia, Shirlei | Consultoras | time comercial: planos e matrícula |

Professores e recepção não estão nela, e o prompt diz isso.

**Por que na base, e não em `crm_users`.** A primeira versão lia os nomes do
login do painel e não serviu: `crm_users` não tem cargo (o `role` é só
`consultor` ou `admin`, e a Larissa aparecia como consultora). Cargo pediria
migration, campo na tela de Ajustes e SQL à mão por pessoa. Na base é texto que
vocês editam. ⚠️ **Mudou a equipe, edite a tabela e faça deploy** — a base vai
dentro da imagem.

A conduta, decidida pelo Leandro em 09/10:

| Perguntaram | A Leia |
|---|---|
| Por um nome ("o Lucas trabalha aí?") | confirma que é da equipe, **sem dizer o cargo**, e oferece passar o recado |
| Por um cargo ("quero falar com o gerente") | diz quem é e pergunta o assunto antes de transferir |
| Por alguém, com assunto de outra área ("a coordenadora, sobre minha matrícula") | explica do que cada um cuida e pergunta para onde a pessoa prefere ir; transfere com a escolha no `motivo` |
| Por alguém, com assunto da área dele | passa o recado direto |

Horário, escala, telefone pessoal e "está aí agora?" não se informam de
ninguém.

### 3. Avaliação física é do consultor

**O caso:** a Késia, lead, pediu em 06/10 para deixar a avaliação no sábado. A
Leia respondeu com uma lista de "horários de avaliação" e deixou "combinada" a
sexta às 8h15. Em 09/10 a Késia avisou que não ia, e a Shirlei desmarcou. A
transferência desse dia ainda levava "horários disponíveis na grade" no motivo.

**A origem era a grade.** O CSV traz as sessões de avaliação **já agendadas**
("Avaliação e Consultoria Avulsa", até 1 vaga), e a grade gerada as mostrava
como horário. Avaliação é pós-venda, quem agenda é o consultor, e a Leia não tem
acesso a essa agenda.

- A atividade saiu da grade pelo gerador (lista `OCULTOS`). Vale também para a
  Leia do acompanhamento, que lê a mesma grade.
- `vendas.md`, "Avaliação física: você não agenda": não oferece dia, não deixa
  nada combinado, não descreve como a agenda funciona. Pedido de aluno sobre
  avaliação vira transferência, sem sugerir horário.
- O fato na base: `informacoes-gerais.md` (Matrícula) e `operacional-adulto.md`.

### 4. A grade infantil: o trabalho pendente desde 09/09, fechado

O working tree carregava desde 09/09 uma troca de abordagem: em vez de escrever
as exceções de nível na base ("08:30 só do N5", "sexta só do N3 em diante"),
tirar essas turmas dela (`OCULTOS`, no gerador). Exceção escrita era o detalhe
que o modelo atropelava quando a família perguntava o horário. **Substitui as
"duas exceções" de 31/08.**

Estava inconsistente: as notas das faixas 3–5 e 6–12 e a retirada da Peixinhos
N1&N2 de sábado 10:00 tinham sido feitas só no `.md`, e a próxima
`npm run grade` desfaria as duas. Agora estão no gerador — regerar só muda a
data.

Fora da base hoje, e por quê:

| Turma | Motivo |
|---|---|
| Natação Infantil N5+ (08:30) | só do N5 em diante |
| Golfinhos N3+ e Infantil N3+, sexta | aula extra; o direito começa no Golfinho I / N3 |
| Peixinhos N1&N2, sábado 10:00 | transição dos bebês para o 3 a 5: só recebe quem já é aluno (Leandro, 09/10). A de 11:00 segue na base |
| Avaliação e Consultoria Avulsa | sessões já agendadas, não horário livre |

`OCULTOS` filtra por `atividade` e, opcionalmente, `dia` e `hora`.

### Como foi testado

Antes de publicar, os casos rodaram no modelo de verdade com o `vendas.md` do
disco: um script descartável troca a leitura de `wa_ai_prompts` pelo arquivo e
chama `processMessage` com `contactInfo.id = null` — as tools de escrita recusam
por falta de contato, e só a telemetria de uso grava. Custo: ~US$ 0,46 na
primeira chamada (escrita do cache do prefixo novo) e ~US$ 0,03 por caso depois.

Casos: os dois recados reais, Lucas, Larissa, gerente, coordenação com assunto
de matrícula e com assunto da área dela, nome desconhecido ("o professor Rafael
tá aí?"), engano de verdade ("Mãe, separa a marmita"), lead comum e quatro de
avaliação. Dois deslizes apareceram e foram corrigidos antes de publicar: a Leia
disse que a Larissa "também atende clientes", e descreveu a agenda de avaliação
como "conforme a sua disponibilidade".

### O que ficou de fora

- **Professor não é reconhecido pelo número.** A lista da equipe do Prescrev
  traz `whatsapp_cadastro`, e daria para avisar a Leia "este número é da
  professora X". Não foi feito: a regra do recado já cobre o caso da Vanessa.
- **Recado de quem ativou o EQUIPE não chega a ninguém.** A porta da equipe
  (`acompanhamento/equipe.js`) grava toda mensagem de quem ativou, e não
  responde nem transfere. Se a Vanessa ativar o EQUIPE, o "Cátia, quando chegar
  a avaliação…" fica gravado sem handoff. Não verifiquei se aparece em alguma
  fila do painel.
- **O preparo para a avaliação não está na base, e a Leia improvisou.** No
  primeiro caso depois do deploy (09/10, 11h11), uma aluna pediu as instruções
  para a avaliação das 19:30. A Leia transferiu certo, com urgência e sem falar
  de horário — mas antes deu uma "recomendação geral" (roupa de ginástica,
  evitar treino pesado e refeição perto do horário), e o próprio motivo do
  handoff diz que a base não tem protocolo de preparo. A avaliação inclui
  bioimpedância, que tem preparo próprio. O certo é escrever o preparo no
  "Protocolo de Avaliação Física" de `operacional-adulto.md` — e, enquanto não
  estiver lá, a regra de não inventar deveria ter segurado.

## O que foi feito em 12/09/2026

| | |
|---|---|
| Deploy | `28fbb16`, VPS igual ao repositório |
| Migrations | 001–010 aplicadas. A **008 foi rodada hoje** — não estava no banco |
| Ponto de partida | O painel marcava **219 leads parados** |
| Resultado | 199 parados, consumo do EVO −95%, custo da API −34% |

Cinco frentes, todas medidas antes e depois. A ordem abaixo é a da sessão.

### 1. O beco sem saída do handoff

**A pergunta que abriu o dia:** lead que vai para o consultor e para de
responder entra na régua da Leia? **Não. E também não era encerrado.**

Quando o consultor assume, a conversa vira `status = 'human'`. A varredura de
silêncio só olha conversa `active`, e o worker cancela o que estava agendado
("conversa está com o consultor"). Do outro lado, `encerrarSemResposta` só fecha
quem chegou à segunda rodada, e `encerrarRelacionamentosParados` só mexe na
trilha que não é venda. Resultado: **98 leads sem cutucada e sem encerramento**,
mediana de 8,6 dias parados, 81 deles sem um único follow-up na vida.

`followup.retomarHandoffsMudos()` fecha isso. Devolve a conversa à Leia quando o
**cliente** calou há 4+ dias (`FOLLOWUP_HANDOFF_DIAS`), encosta
`last_activity_at` — sem isso a janela de 7 dias da varredura barraria o lead
que acabou de ser devolvido — e registra evento no funil.

O que ela **não** faz, de propósito:

- não devolve quem está em `aguardando_consultor` — ali o handoff foi aberto e
  ninguém pegou; é fila atrasada, e devolver esconderia o problema;
- não devolve quando a última mensagem é do **cliente** — nesse caso quem sumiu
  foi o consultor, e a pessoa espera gente. Esse caso é do cartão "aguardando
  resposta" do painel. São 24 leads hoje;
- não muda etapa nem `assigned_to`. A etapa continua `com_consultor` porque é
  isso que aconteceu.

**Nasceu desligada** (`FOLLOWUP_HANDOFF_HABILITADO=false` no código; ligada à mão
no `.env` da VPS depois da conferência). O motivo está na simulação: o primeiro
lote não é fluxo, é acumulado, e nele havia contato que ninguém classificou —
"INOVSERVICE FACILITEIS" e "Mais Distribuidora" entraram como lead de venda.
`situacaoComercial` só reconhece **aluno** pelo contrato no EVO; fornecedor e
convênio dependem de alguém marcar. Os três (com o número interno da Shirlei)
foram classificados à mão antes de ligar.

Primeira execução em produção: `98 conversas em modo humano no corte de 4d, 10
examinadas, 10 com o cliente calado → 10 devolvidas à Leia`.

O endpoint `POST /api/followups/handoffs-mudos` simula por padrão, como a
varredura de silêncio.

### 2. Três defeitos no fim da régua

**`encerrarSemResposta` estava entupida.** Lia 50 linhas sem ordenação e sem
filtrar lead já fechado — e como ela é justamente quem produz lead fechado, e
nunca apaga nada, 45 das 50 lidas eram trabalho já feito. Sobravam 5 vagas úteis
por ciclo e a fila real nunca era alcançada: **22 leads seguiam abertos** depois
de duas rodadas sem resposta. Agora o filtro de etapa vai no SQL (com `!inner`,
senão o PostgREST devolve `lead: null` em vez de omitir) e a leitura é ordenada
por `sent_at`. As candidatas caíram de 78 para 33.

**29 follow-ups `pendente` travados para sempre.** `vencidos()` filtra
`tentativas < 3` e ninguém mudava o status; como `rodadaDeSilencio` para diante
de qualquer pendente, **cada linha dessas era um lead proibido de receber
follow-up**. Eram 29, 27 deles por `Evolution API 400` numa única tarde de 31/08.
Ao bater o teto, a linha agora vira `falhou`.

**O adiamento do `ae_pos_aula` consumia o mesmo contador.** Adiar não é falhar —
são duas contagens com consequências opostas na mesma coluna, e o terceiro
adiamento congelava a linha sem que nada tivesse falhado. O contador de
adiamentos mora em `contexto.adiamentos` agora.

`scripts/regularizar-parados.js` (`npm run regularizar`) limpou o acumulado:
**24 leads encerrados** como perdido, **29 destravados**. Ele **simula por
padrão** — ao contrário dos outros scripts daqui — porque a ação é em lote e
irreversível na prática.

### 3. O consumo do EVO: 3.100 → 140 requisições/dia

Levantamento por ação, com o `fetch` interceptado para contar:

| Origem | Antes | Depois |
|---|---|---|
| Poller de prospects | **2.592/dia** | 96/dia |
| Varredura de silêncio (`situacaoComercial`) | ~480/dia | ~20/dia |
| ApiCallback de webhook | 23/dia | ~11/dia |
| Grade | sem cache | 1 por 10 min |

**O poller não estava só caro — estava cego.** Ele lia prospect a prospect, 27
leads × 96 ciclos. Mas `GET /api/v1/prospects?idProspect=N` devolve **null para
prospect já convertido**: o EVO tira o convertido desse endpoint, e o
`if (!p) continue` engolia em silêncio exatamente o caso que o poller existia
para detectar. Estruturalmente incapaz do seu único trabalho, a 2.592
requisições por dia.

A pergunta certa não é "o que houve com cada um dos meus 27?", e sim "quem
converteu desde a última vez?" — e o EVO responde de uma vez com
`conversionDateStart`. Na primeira execução fechou **dois leads convertidos em
05/09** que estavam abertos havia uma semana (53 e 247). Varredura de 180 dias
depois: nenhum outro pendente.

Saiu junto o ramo que copiava `currentStep`/`temperature` para `metadata` — os
dois vêm vazios em toda a base (conferido: `currentStep: null`,
`temperature: "0"`), e eram o que obrigava a ler um a um.

**A resposta negativa do EVO agora é cacheada.** A varredura perguntava "este
telefone é aluno?" para cada candidato, de hora em hora; para 33 dos 35 a
resposta era a mesma. Guardada em `metadata.evo_nao_membro_em`, válida por
`EVO_MEMBRO_CHECAGEM_HORAS` (24). Só o negativo — 'aluno' já se persiste sozinho
mudando a trilha, e 'indefinido' é EVO fora do ar, que não é fato sobre a pessoa.

**`RecurrentSale` NÃO foi desassinado**, ao contrário do que o levantamento
inicial sugeriu. São 87 eventos em 7 dias com zero casamentos, mas o zero é
empírico, não estrutural: ex-aluno reativável entra no funil como lead
(`situacaoComercial` devolve `'lead'` quando `reativavel`), e se ele renovar quem
fecha o lead como ganho é justamente o `RecurrentSale`. No lugar disso, o
`buscarDetalhe` passou a rodar só para tipo que o `switch` sabe usar — o EVO
manda eventos que ninguém assinou (`crm.segmentation.batch` respondeu por 122 dos
660 guardados) e todos pagavam uma requisição para cair no `default`.

### 4. `ActivityEnroll` está morto — quem chega é `NewSale`

Teste feito marcando uma experimental direto no EVO para o prospect 47086.
`ActivityEnroll` está assinado desde o começo e **nunca recebeu um evento**. O
que chegou foi `NewSale`, porque o serviço "AULA EXPERIMENTAL" é vendido por R$ 0
toda vez que alguém marca um trial — o mesmo motivo pelo qual
`ehSomenteExperimental` existe.

Até então esse ramo só **protegia**: reconhecia a venda de R$ 0 e parava, para o
lead não fechar como ganho por engano. Ninguém movia o lead. Para quem falou com
a Leia e depois marcou no balcão, o funil seguia dizendo "em conversa", sem
lembrete de 24h e sem conversa pós-aula.

`aoVerExperimentalNaVenda` fecha isso. A venda diz QUE a aula foi vendida, não
QUANDO ela é — a hora vem de `sessoesDaPessoa` (`date` + `startTime` +
`activitieName`). É uma requisição, e ela sai **por último**: primeiro casa o
lead (Supabase, de graça) e confere se ele já sabe de aula futura, então o
prospect que nunca passou pelo WhatsApp e a aula que a própria Leia acabou de
marcar não custam requisição nenhuma.

O guard olha a **data**, não só a etapa: quem está em `experimental_realizada`
com aula no passado e marca outra no balcão precisa de lembrete igual. Nesse caso
`somenteAvanco` segura a etapa, mas `mudarEtapa` grava `campos` mesmo assim — a
ficha e a régua apontam para a aula nova sem a etapa retroceder.

Testado nos quatro estados, com lead temporário e limpeza conferida:

| Estado do lead | Resultado |
|---|---|
| `em_conversa` (balcão) | → `experimental_agendada`, 2 follow-ups |
| `experimental_agendada` futura (Leia) | pulado, sem consulta de sessão |
| `experimental_realizada`, aula nova | ficha e régua na aula nova, etapa mantida |
| `ganho` | pulado |

### 5. O cache de prompt: US$ 349 → 229/mês

Consumo de 06 a 12/09: **42.497.496 tokens, US$ 82,91** em 992 chamadas, 152
conversas, tudo em `claude-opus-5`. Média de US$ 11,84/dia.

O gasto não estava na leitura — estava na **escrita**: 5,43 milhões de tokens a
2x, US$ 52,87, **69% de todo o custo de entrada**.

A causa era estrutural. O prefixo cacheado era um bloco só (`prompt + base
inteira`) com um breakpoint no fim, e o cache casa por prefixo byte a byte —
então esse bloco virava **uma entrada de cache por combinação de módulos**. Havia
8 combinações, e o núcleo de 36.395 tokens, idêntico em toda conversa da
academia, era reescrito colado a cada uma. 126 escritas.

O culpado específico era o **índice de módulos**: ele lista o que está e o que
não está carregado, muda a cada combinação, e ficava no *topo* da base,
contaminando tudo abaixo.

Agora são **três blocos com dois breakpoints**:

| Bloco | Conteúdo | Cache |
|---|---|---|
| 1 | prompt + núcleo | breakpoint — uma entrada para o sistema inteiro |
| 2 | módulos opcionais | breakpoint — varia por conversa, mas é pequeno |
| 3 | índice + contexto do contato + data | depois do último breakpoint, nunca cacheado |

**Nada muda no que o modelo recebe** — mesmos 10 arquivos, mesma modularidade,
mesma segmentação por perfil. Só a ordem dos blocos.

Validado contra a API com combos diferentes em sequência:

```
1. perfil adulto (frio)     escrita=40408  leitura=    0
2. perfil INFANTIL          escrita= 9007  leitura=33928  <- compartilhou
3. perfil adulto de novo    escrita=    0  leitura=40408
```

A chamada 2 é de outro perfil e mesmo assim leu 33.928 tokens que a 1 tinha
acabado de escrever. Antes teria escrito ~46.000 do zero.

**Duas alternativas foram medidas e descartadas:**

- **Keep-alive** com `max_tokens: 0` para manter o cache quente: economiza só
  US$ 4 a 7 por semana e não paga a complexidade. A maioria das escritas vem do
  vão da madrugada, e ping nenhum atravessa 7 horas sem virar escrita. *(A
  primeira simulação deu −US$ 21 porque pingava só entre dois usos reais da mesma
  combinação — sabendo o futuro. Refeita com política implementável, cai para
  −US$ 4.)*
- **Base monolítica** (tudo sempre carregado): seria −36%, mais que os −34% dos
  dois breakpoints. Mas desfaz a segmentação por idade, e aquilo não era só
  custo: são 7.225 tokens de qualificação 13+ na conversa de quem pergunta por um
  filho de 4 anos. Não foi trocado por dinheiro.

O TTL de 1h continua certo: no mesmo tráfego, 5 minutos custaria US$ 11,74 a
mais.

⚠️ **Ao mexer em `buildSystem`:** nada que varie por conversa pode entrar nos
blocos 1 ou 2. Hora, nome do contato, etapa do funil, campanha — tudo isso
invalida o cache de **todo mundo**, não só daquela conversa. O teste é simples:
duas conversas diferentes, no mesmo dia, com os mesmos módulos, têm que gerar
bytes idênticos nos dois primeiros blocos.

### A migration 008 nunca tinha sido aplicada

`crm_controle` respondia `PGRST205`. Como `controle.js` falha **aberta** de
propósito, nada aparecia no log — e a varredura de silêncio rodava **a cada
ciclo de 10 min em vez de 60 em 60**, que é exatamente o bug que a 008 foi
escrita para matar.

Aplicada hoje. E ela se provou no primeiro deploy: o ciclo das 16:23 viu o
marcador carimbado às 15:54 e **não varreu**. Antes, o restart zerava o relógio
em memória e cada deploy disparava uma varredura nova — os "45 em vez de 15" de
28/08.

**Lição que vale além deste caso:** migration no repositório não prova migration
aplicada. Ao investigar comportamento estranho de worker, vale um `select`
simples em cada tabela do caminho antes de ler o código procurando o defeito.

### Números do painel, antes e depois

| | Antes | Depois |
|---|---|---|
| Leads parados (>2d) | 219 | 199 |
| Follow-ups travados | 29 | 0 |
| Ganhos | 3 | 5 |
| Perdidos | 48 | 72 |
| Conversão | 5,9% | 6,5% |

Os 24 encerramentos entraram como perdido e os 2 do poller como ganho, então a
conversão **subiu de 5,9% para 6,5%** — e passou a ser calculada sobre 77
decididos em vez de 51. O número não melhorou porque vendeu mais hoje: melhorou
porque parou de contar como pipeline vivo gente que já tinha decidido, dos dois
lados.

⚠️ Os parados caíram menos do que os 24 encerramentos sugerem (219 → 199, não
195): leads novos entram no bolo o tempo todo, e quem cruzou os 2 dias hoje
entrou junto. A conta não é estática.
## O que foi feito em 31/08/2026

O funil deixou de tratar todo mundo como lead, o áudio do consultor passou a ser
transcrito, e a segunda cota do EVO apareceu. Commits `461f9db`, `ab538d0`,
`95218ae` e `5f867ee`, todos no ar.

### Estado no fim do dia

| | |
|---|---|
| Migrations aplicadas | 004–008, **009 e 010** |
| Deploy | `5f867ee`, VPS igual ao repositório |
| Prompt no banco | publicado com `definir_tipo_atendimento` (backup em `data/backups/prompt-vendas-2026-08-31T14-18-16-539Z.md`) |
| Funil | 156 na trilha de venda (152 abertos), **73 em relacionamento** (65 abertos, 8 finalizados) |
| Conversão | 25% sobre 4 decididos — 1 ganho, 3 perdidos |
| Parados 2+ dias | 123, agora sem aluno no meio da conta |
| Régua de silêncio | 38 `silencio_2` enviadas no dia; encerramento automático começa em **05/09** |
| Cota do EVO | 32 chamadas/min (`EVO_CHAMADAS_POR_MINUTO`), janela deslizante |

### As seis coisas que mudaram

**1. Ramificação do funil.** Seção própria acima. 73 alunos saíram da conta de
venda; `definir_tipo_atendimento` mantém a separação daqui para a frente.

**2. Áudio do consultor transcrito.** O do cliente já virava texto desde 22/08;
o do consultor era gravado como `[áudio]` e sumia do histórico — junto com
metade do combinado (preço fechado, horário, promessa de retorno). Agora passa
pelo mesmo `transcreverAudio`, **depois** de calar a Leia e mover o funil: a
Groq pode levar 25s, e segurar o modo humano por esse tempo é o buraco em que o
cliente responde e a Leia fala por cima do consultor. Junto foi um defeito que
só aparecia no áudio: a checagem antieco por "mesmo conteúdo em 30s" comparava a
string `[áudio]`, igual em todo áudio, e dois recados seguidos viravam um só.

**3. A segunda cota do EVO** — 40/min, não só 5/s. Seção própria acima.

**4. O encerramento automático de lead, que não ia disparar.** A regra existia
desde 25/08, mas perguntava "respondeu?" para `crm_leads.last_activity_at`, que
não significa isso — a coluna é encostada por mudança de etapa, classificação de
contato e envio nosso. A classificação retroativa expôs: encostou a coluna de 43
leads de uma vez e teria isentado todos. Agora a pergunta vai a `wa_messages`,
procurando mensagem **inbound** depois do envio da segunda rodada.

**5. Filtro "Em follow-up com a Leia"**, no funil, e o movimento manual entre
trilhas liberado no painel. Os dois estão descritos nas seções próprias — régua
de silêncio e ramificação.

**6. A base de conhecimento infantil**, corrigida a partir de um erro real de
atendimento — idade de entrada e o fim do termo "trilha". Seção logo abaixo.

### A idade de entrada e o termo "trilha"

Commit `6b18061`, saído de um caso real: **a Leia indicou turma de "3 a 5 anos"
para uma criança de 3 anos.** O nome do grupo engana, e a base já dizia o
contrário em dois lugares — a idade mínima daquelas turmas é entre **3,5 e 4
anos completos**, e a Natação Bebê vai até essa mesma faixa. Estava em bullet,
no meio de outros.

Virou tabela de ponto de entrada por idade em
`base-conhecimento-natacao-infantil.md`, com aviso explícito e a consequência
prática junto: bebê é 1x na semana, 30 minutos, com o responsável na água e
**sem par de dias** — prometer "terça e quinta às 17h" para uma criança de 3
anos é oferecer turma que ela não pode frequentar. Entre 3,5 e 4 os dois grupos
são possíveis, e quem decide é o professor.

> ⚠️ **Substituído em 09/10/2026.** As duas exceções abaixo não estão mais
> escritas na base: as turmas saíram dela (lista `OCULTOS` no gerador), e a
> regra passou a valer sem exceção. Ver "O que foi feito em 09/10/2026", item 4.

**Nível não restringe horário — com duas exceções.** A regra anterior cobria só
"quando o horário não especificar o nível", deixando de fora o caso comum: o
nome da atividade cita um nível ("Natação Infantil N1", "Peixinhos N1&N2") e o
horário atende todos mesmo assim. O que separa são os três grupos etários —
**bebê, 3 a 5, 6 a 12**.

As duas exceções vieram do Leandro, depois de a regra já estar escrita, e estão
na regra 4 da grade infantil:

| Exceção | Por quê |
|---|---|
| **08:30** (Seg e Qua, e a sexta) é do **N5 Laranja em diante** | aquela turma existe só para o N5+, inclusive no par de matrícula |
| **Turmas de sexta N3+** não recebem níveis anteriores — nem em 3 a 5 (Golfinhos N3+) nem em 6 a 12 (Infantil N3+) | sexta é aula extra, e o direito a ela começa no intermediário (Golfinho I / N3) |

A segunda tem raiz no plano: as sessões extras são o que completa a frequência
dos níveis intermediário e de aperfeiçoamento (`planos-e-valores.md`). Quem não
chegou lá não tem o que fazer numa turma de sexta.

⚠️ **Os títulos e as notas da grade infantil vivem no GERADOR**
(`scripts/gerar-grade-horaria.js`), não no `.md`. Editar só o arquivo gerado é
trabalho que a próxima `npm run grade` desfaz — foi o que quase aconteceu com a
troca de "trilha", que tinha deixado sobras no gerador (`Níveis da  3 a 5 anos`)
e quebrado a tabela de ponto de entrada, engolindo o parágrafo seguinte.

### A classificação retroativa, em duas passadas

`npm run classificar` (`scripts/classificar-retroativo.js`) pergunta ao EVO quem
tem contrato ativo e marca só esses como `aluno`. Convênio, fornecedor e engano
**não são adivinháveis** — nada no EVO responde isso, e chutar gravaria erro
permanente no contato. Esses três vêm da conversa.

| Passada | Resultado |
|---|---|
| 1ª (cota errada) | 43 alunos, **46 indefinidos** por 429 |
| 2ª (`EVO_CHAMADAS_POR_MINUTO=16`) | +18 alunos, **zero 429, zero indefinidos** |

⚠️ **Rodando o script com o backend no ar, baixe a cota no ambiente dele** — as
duas janelas somam contra o mesmo teto de 40/min.

⚠️ **`--dry` gravava classificação até 31/08.** A gravação tinha ficado antes do
`if (simular) return` em `varrerSilenciosos`, e uma simulação moveu 9 leads de
verdade. Corrigido; a lição fica: prévia que reclassifica lead não é prévia.

## O que foi feito em 28/08/2026

A régua de follow-up passou a cobrir quem some **antes** da aula, a janela de
contato ganhou fim de semana, e a campanha ganhou carência. Commits `3d4703e`,
`5d00601`, `8b93540` e `c45136b`, todos no ar.

### Estado no fim do dia

| | |
|---|---|
| Migrations aplicadas | 004, 005, 006, 007 e **008** |
| Deploy | `c45136b`, VPS igual ao repositório |
| Régua de silêncio | **ligada** — 2 e 4 dias, teto de 15 por varredura, a cada 60 min |
| Campanha `aqua-anual-2026` | `concluida` — 46 alvos, 45 entregues, **37,8% de resposta**, 0 supressões |
| Campanha `aqua-inativos-dez24-jun25` | **ATIVA** — 64 alvos, teto 40/dia, 40 agendados em 28/08 |
| Janela de contato | seg–sex 9h–20h30, sáb 9h–13h, **domingo nunca** |
| Monitor de sessão | sonda a cada 2 min; faixa vermelha no painel |

### As quatro coisas que mudaram

**1. Régua do silêncio** (`silencio_1` / `silencio_2`). O follow-up só nascia do
agendamento da experimental; quem parava de responder em qualquer outro ponto
não tinha turno em que alguém agisse. Seção própria acima.

**2. Telefone conferido antes da chamada ao modelo.** O primeiro envio da régua
saiu para `136030220984483`, lixo de cadastro que passava pelo filtro de
`startsWith('teste')`. A mensagem foi gerada e paga antes de a Evolution
responder `exists: false`. `telefoneValido` subiu de `campanhas.js` para
`evolution.js` e passou a valer nos dois caminhos.

**3. Janela de fim de semana**, e o lembrete que anda para trás. Seções próprias
acima. A campanha entrou junto, porque espelhava a janela em constantes próprias.

**4. Guarda de aluno matriculado.** `garantirLeadDoContato` abre lead para todo
contato que escreve, e o número é o principal da academia — aluno perguntando
horário virava lead e receberia "o que falta para você decidir?". Seção própria
acima.

### Campanha: a coorte nova e o que ela ensinou

Os 75 leads mandados do EVO em 28/08 foram **todos rejeitados** no webhook:

```
Segmentação ignorada: nenhuma campanha com evento_gatilho
"Alunos inativos aqua de dez24 a jun25 faixa etarua 27 a 48 a…"
```

O vínculo campanha↔segmento é o **texto da descrição, comparado por igualdade
exata**. Segmento novo = descrição nova = nada casa. Some-se a isso que a
campanha antiga estava `concluida`, e `campanhasAtivas()` só pega `ativa`.

⚠️ **Isto vai repetir toda vez que um segmento novo for montado no EVO.** O
sintoma é mudo do lado de lá: o EVO entrega os POSTs com sucesso e ninguém vê que
o outro lado descartou. Antes de montar segmento novo, criar a campanha com o
`evento_gatilho` **idêntico** à descrição — ou conferir o log depois.

O que salvou foi `crm_evo_webhook_events`: os 75 payloads estavam guardados, e
deu para reprocessá-los por `absorverSegmentacao` sem reenviar nada do EVO. Dos
75: **64 viraram alvo**, **9 caíram na carência** (receberam a campanha de agosto
e não responderam — a regra funcionando no primeiro uso real) e **2 tinham
telefone inutilizável**.

⚠️ Ao copiar uma campanha, **`base_legal` precisa ser reescrita**. A cópia
trouxe "contrato encerrado entre jul e dez/2025", que é a coorte do piloto e não
a desta. É o campo que justifica na LGPD falar com a lista — descrever a lista
errada nele não é detalhe de texto.

### Sobre os 28 da campanha que não responderam

Eles **não estão no funil e não devem entrar**. `campanhas.js` não toca em
`crm_leads`: o disparo cria contato, conversa e a linha em `crm_campanha_alvos`,
e o lead só nasce quando a pessoa **responde**. Foi isso que separou os 17 dos 28.

Não crie lead para marcá-los `perdido` — infla o denominador da conversão com
gente que nunca se engajou, e a taxa passa a medir a qualidade da lista fria em
vez do atendimento. O registro honesto deles já existe, e está no lugar certo:
`crm_campanha_alvos.status = 'enviado'` sem nunca ter virado `respondeu`.

O que dá para limpar é a **lista de conversas**, não o funil:

```sql
UPDATE wa_conversations SET status = 'closed', closed_at = NOW()
WHERE status = 'active' AND contact_id IN (
  SELECT c.id FROM wa_contacts c
  JOIN crm_campanha_alvos a ON a.phone = c.phone
  WHERE a.status = 'enviado' AND a.campanha_id = 2
);
```

Reversível: se alguma delas escrever meses depois, `getOrCreateConversation` abre
outra e o fluxo normal — inclusive a criação do lead — acontece.

### A queda do WhatsApp, às 16:43

A sessão caiu e **ficou 2h30 fora sem ninguém notar**. O container estava de pé
e a Evolution respondia HTTP 200 em 0,29s — o que tinha morrido era o pareamento:

```
{"instance":{"instanceName":"apacademia","state":"close"}}
```

⚠️ **O pior não é o envio, é a entrada.** A última mensagem recebida foi às
19:43:25 UTC, no segundo exato da queda. Por 2h30 ninguém conseguiu falar com a
academia — e não dá nem para saber quem tentou.

Três coisas saíram disso, todas implementadas:

**Monitor de sessão** (`whatsapp-monitor.js`), sondando de 2 em 2 min. O aviso
sai no log e numa faixa vermelha no topo do painel. **Não sai por WhatsApp**, de
propósito: mandar aviso pelo canal que caiu é o erro clássico de monitoração, e
aqui seria total — a mensagem entraria na fila e falharia com "Connection
Closed". O estado vai pendurado em `/api/atendimento/pendencias`, que todo painel
aberto já consulta de minuto em minuto. É pull, mas troca 2h30 por 1 minuto.

`desconhecido` é distinto de `close`: significa que a Evolution não respondeu. O
painel diz isso em vez de afirmar que o WhatsApp caiu — são problemas diferentes,
e confundi-los manda alguém parear um QR à toa.

**QR liberado para todo consultor.** Era `exigirAdmin`. Com a sessão caída a
academia inteira fica muda, e quem está na recepção com o celular na mão não
podia religar sozinho. Restrição que atrasa o conserto de uma parada total
protege menos do que custa — e escanear exige o celular pareado, que é a
credencial de verdade. Criar/recriar instância continua admin: essa apaga o
pareamento.

**Duas armadilhas de recuperação**, para a próxima vez:

1. `RATE_LIMIT_MS = 1_000` na fila. As mensagens que venceram durante a queda
   saem **a 1 por segundo no instante da reconexão** — 22 disparos em 22s de um
   número que acabou de voltar, que é o padrão que mais gera bloqueio.
   **Reespace a fila ANTES de parear.**
2. O alvo de campanha guarda o erro genérico `"a fila não conseguiu entregar"`,
   idêntico para qualquer causa. O erro específico mora na linha de
   `wa_message_queue`. Devolver à fila filtrando pelo erro do alvo devolve junto
   quem falhou por `exists: false` — número que não existe no WhatsApp, e que vai
   falhar de novo. **Filtre pelo erro da fila, não pelo do alvo.**

### A cota do EVO: são DUAS, 5 por segundo e 40 por minuto

`429 API calls quota exceeded! maximum admitted 5 per 1s`. Apareceu pela
primeira vez em 28/08/2026, e **nada no cliente respeitava esse limite**:
`sincronizarProspects` percorre os leads num laço `await` apertado, e laço local
faz dezenas de chamadas por segundo sem esforço. A guarda de aluno ativo da régua
de silêncio somou mais 1–2 chamadas por lead varrido e o teto estourou.

O espaçamento ficou em `evoFetch`, **não em cada laço**: o limite é da conta
inteira, e throttle por chamador não sabe do outro — dois laços educados somam
10/s. 250ms entre chamadas = 4/s, com folga deliberada. O poll de 15 leads passa
de instantâneo para ~4s, irrelevante num worker de 15 min.

⚠️ **Reenvio só em GET.** `evoFetch` atende leitura e escrita pelo mesmo caminho,
e repetir o POST que cria prospect, agenda aula ou registra venda criaria dois. Um
429 numa escrita sobe para o chamador, que sabe se pode repetir — este helper não.

O campo `EvoApiError.retryable` existia desde sempre e **nunca foi usado por
ninguém**. Cada 429 era um lead que o poll deixava de reconciliar em silêncio.

#### A segunda cota — 31/08/2026

O espaçamento de 250ms respeita a cota de **rajada**, que é a que o 429 anuncia
primeiro. Existe outra, que só aparece em laço sustentado e diz outra coisa:

```text
The request limit of 40 requests per minute has been reached
```

40/min é 0,67/s — **quinze vezes mais apertada** que a de rajada. Com só o
espaçamento de 250ms, o laço passa quatro minutos dentro da cota e estoura no
quinto.

Medido na classificação retroativa da ramificação: 215 leads, ~430 chamadas em
7 minutos (~61/min), **494 respostas 429**. Como o reenvio desiste em duas
tentativas, 46 leads voltaram `indefinido` — o valor que a régua trata como "não
sei, não mexe". Nada foi classificado errado; um quinto do trabalho é que não foi
feito. A falha fechada funcionou.

`evo-client` ganhou uma **janela deslizante** de `EVO_CHAMADAS_POR_MINUTO`
(padrão 32 = 80% de 40, a mesma folga que 4/s tem sob 5/s). Janela, e não
espaçamento fixo de 1875ms, porque quem chama uma vez só — a tool da Leia no
meio de uma conversa — não pode pagar pelo laço que rodou antes dela.

⚠️ **A janela é por PROCESSO.** O backend da VPS e um script rodando na máquina
de alguém somam contra o mesmo teto de 40, e cada um só enxerga a própria
janela. Rodando script pesado com o backend no ar, baixe o teto no ambiente do
script (`EVO_CHAMADAS_POR_MINUTO=16`). Foi por isso que o reenvio de 429 passou
de 500ms para 2s e 4s: meio segundo não devolve cota nenhuma quando o teto é por
minuto — só gastava as duas tentativas para falhar igual.

### O relógio da varredura, agora persistido

`ultimaVarredura` era `let … = 0` em memória, e memória zera no boot: **cada
deploy disparava uma varredura nova**. Medido no próprio 28/08 — três deploys,
três varreduras, ~45 cutucadas onde a régua promete 15/hora.

O marcador foi para `crm_controle` (migration **008**), uma tabela chave-valor
para exatamente este tipo de coisa. O carimbo vem **antes** da varredura, não
depois: se ela falhar no meio, o certo é esperar o próximo intervalo — varredura
que falha costuma falhar de novo, e insistir a cada 10 min só multiplica o efeito
de um EVO fora do ar.

`controle.js` falha **aberta**: se a leitura do marcador não responder, o worker
roda a varredura em vez de travar. O pior caso é uma varredura a mais, que o teto
de lote limita; travar a régua inteira porque uma tabela auxiliar não respondeu
seria pior. Efeito colateral útil: **sem a migration 008, o comportamento é
exatamente o antigo** — nada quebra, só não persiste.

## O que foi feito em 25/08/2026

Dia longo. Campanha ativa no ar, dois bugs de produção corrigidos, prompt
aparado e a Leia passou a ouvir áudio. Commits de `17a3ebf` a `9915cda`.

### Estado no fim do dia

| | |
|---|---|
| Migrations aplicadas | 004, 005 e **006** |
| Deploy | `9915cda`, VPS igual ao repositório |
| Campanha `aqua-anual-2026` | **ATIVA e disparando** — 46 alvos, 19 agendadas, 1ª enviada 16:15 |
| `CAMPANHA_HABILITADA` / `DRY_RUN` | `true` / `false` — mensagens saem para cliente real |
| Transcrição de áudio | ligada (Groq), testada com áudio real |

### A campanha, e o que o EVO revelou

O webhook de automação do CRM do EVO é **outro sistema** do webhook da API
(`/api/v1/webhook`). Não tem lista de eventos: o webhook é uma AÇÃO dentro de
uma automação montada na tela, e o `eventType` sai do que a automação faz.
Não adianta procurar catálogo — não existe.

O primeiro disparo real trouxe `crm.segmentation.batch`: **47 pessoas em 2,6
segundos**, um POST por pessoa, com telefone (46 são celular válido),
`idMember` e um **link de checkout tokenizado por pessoa**. Esse link não se
recupera depois — nenhuma API do EVO o devolve. Perder o evento é perder o
link.

O `eventType` é o MESMO para todo segmento. Quem distingue é o texto de
`communication.message`, a descrição escrita na tela do EVO — e é por ela que
a campanha é encontrada (`crm_campanhas.evento_gatilho`). **Renomear o
segmento no EVO quebra o vínculo.**

`communication.message` **não é mensagem para o cliente**. Veio como "alunos
inativos que tinham contrato aqua que venceu entre jul e dez de 2025" — o
filtro, uso interno. Enviá-lo contaria às pessoas por qual critério foram
escolhidas. O prompt proíbe por escrito.

### A abordagem tem duas mensagens

A abertura só pede licença. A oferta só vai para quem aceitou. Interpretar
esse "sim" com o prompt de vendas inteiro custaria ~48.000 tokens para ler
três letras, então sim e não são resolvidos na **porta de consentimento**
(`tratarConsentimentoDeCampanha` em `webhook.js`), sem acordar o agente.

A porta falha para o lado seguro: frase longa é sempre "outro" e cai no
agente, mesmo começando com "sim".

Recusa encerra e marca o funil, **sem handoff** — 47 recusas virariam 47
pendências numa fila que já tem gente esperando.

### Dois bugs de produção, achados e corrigidos

**1. Nenhum `ApiCallback` do EVO era seguido.** A guarda anti-SSRF comparava
com `config.evo.baseUrl`, e o EVO chama de volta por OUTRO domínio:
consultamos `evo-integracao-api`, ele responde `evo-integracao` (sem o
"-api"). Sintoma mudo — venda chegava, detalhe nunca era buscado, lead não
fechava. Agora confere contra `config.evo.callbackHosts`, uma allowlist.

Junto: nem todo `ApiCallback` vem interpolado. O de `CreateMember` chega como
`/api/v1/members/{idMember}`, literal. A troca usa o `IdRecord` e é feita na
string crua — `new URL()` percent-encoda as chaves.

**2. Agendar aula experimental REGISTRA UMA VENDA no EVO.** O serviço "AULA
EXPERIMENTAL" (idService 6, `experimentalClass`) é vendido por R$ 0 a cada
trial, inclusive quando quem marca é a Leia. `NewSale` dispara para
agendamento, não só para venda.

Ao reprocessar os 88 eventos guardados, **8 leads foram para "ganho" e 8
follow-ups futuros foram cancelados** — um deles dispararia naquela noite.
Ninguém tinha comprado. Revertido a partir de `crm_lead_events`, sem perda. O
handler agora confere o `idService` antes de fechar.

**Conclusão que isso derruba:** a conversão WhatsApp para matrícula ainda é
**zero**. As 43 `NewSale` são trials e vendas de balcão.

### A Leia cala quando o consultor assume

Aconteceu com a Gisleide: consultora escreveu do celular às 12h19, cliente
respondeu às 12h39, e a Leia entrou no mesmo minuto se apresentando do zero.
`aoConsultorAssumir` movia só a etapa do funil.

Agora escrever do aparelho põe a conversa em modo humano na hora. Cobre o
caso que o handoff não cobria: conversa que o consultor **inicia**.

**Efeito colateral a vigiar:** toda conversa que um consultor tocar pelo
celular fica em modo humano **até ser reativada no painel**. Se a equipe usa
o celular para responder coisas rápidas esperando que a Leia retome sozinha,
isso mudou.

Junto veio o fechamento de uma corrida: a Evolution devolve como `fromMe`
tudo que sai da instância, e as duas checagens de eco só enxergavam o que já
estava gravado — o `queue-processor` grava DEPOIS de enviar. A terceira
checagem consulta a FILA. Sem ela, a mensagem da campanha calaria a Leia
justamente para quem acabou de recebê-la.

### Prompt aparado com dado, não palpite

Medido em 89 conversas reais e 631 mensagens: app FITI 0,5%, cancelamento
0,5%, afastamento 0,2%, objeto esquecido 0,2%, troca de horário **0,0%**.
Esses cinco eram a seção "Como conduzir o atendimento de aluno matriculado" —
3.794 tokens, 17% do prompt.

A BASE desses assuntos já carregava sob demanda (16%); a CONDUÇÃO ia em 100%.
Virou `knowledge/conducao-matriculado.md`, no módulo `matriculado`.

Prefixo no caminho comum: **48.875 para 45.333 tokens, -7%**.

**A detecção do infantil foi medida e NÃO deve ser mexida.** A regra de idade
parecia solta, mas em 81 conversas ela só decidiu uma — e acertou ("natação
para 4 anos", sem palavra-chave). Zero falsos positivos. A comparação
anterior (25% das chamadas contra 6,3% das mensagens) era de unidades
diferentes: conversa contra conversa dá 20%, e as 16 são genuínas.

### A Leia ouve áudio

O Claude **não aceita áudio** — a transcrição acontece fora dele em qualquer
cenário. Local foi medido e descartado: nesta VPS (2 vCPU, ~1,9 GB livres) o
modelo que caberia leva 20 a 40s por áudio. Groq faz em 300 a 750 ms por
~US$ 0,04 a hora.

**A Groq valida pela EXTENSÃO do nome.** O WhatsApp entrega `.oga`, que não
está na lista aceita (`ogg` e `opus` estão). Conteúdo idêntico, só o nome
reprova. Não está na documentação.

A transcrição roda **antes** do opt-out e da porta de consentimento. Na
primeira versão estava depois, e um "SAIR" falado passaria batido.

Os 8 áudios antigos foram transcritos e gravados. Dois eram intenção de
compra perdida: **Ma Prof Barbara** pedindo aula experimental e **Tassia
Santos** dizendo que ia fechar o anual. As duas em `human`, esperando
consultor.

### Fim de noite: dois defeitos que a campanha revelou

A campanha rodando com gente real achou o que teste nenhum tinha achado.

**Números às 22h:** 11 enviadas, **9 responderam (82%)**, 0 supressões
legítimas, 26 alvos pendentes.

#### 1. A preposição "para" virava pedido de descadastro (`cb86080`)

`/^parar?/` casava com **"Para mim"**, "Para minha filha", "para
academia". O `r` opcional mais a fronteira de palavra transformavam a
palavra mais comum do português em opt-out.

E o pior é de onde a frase vem: "Para mim" é a resposta à pergunta que **a
própria Leia faz** na qualificação — *"é para você ou está pesquisando para
outra pessoa?"*. O roteiro de vendas provocava a supressão do lead que
estava respondendo direito.

Aconteceu com **Paula Ferreira** e **Taís Lira**. A Paula conversou uma hora,
respondeu "Para mim" e recebeu *"Prontinho, não te mando mais mensagem por
aqui"*. Ela respondeu *"Não entendi"*. As duas supressões foram removidas.

A mesma família de erro estava na porta de consentimento: `/^n[aã]o/`
casava com **"Não entendi"**, "Não sei", "Não tenho certeza" — pedidos de
ajuda de quem ficou confuso. Encerrar a campanha neles perde exatamente
quem estava interessado.

> ⚠️ **A lição, e vale para todo código novo:** âncora curta demais numa
> língua em que a palavra continua. `para` → `para mim`; `não` → `não
> entendi`. Desconfie de qualquer `/^palavra/` em português.

Agora "parar" e "pare" exigem a forma verbal completa, "para" só vale
sozinho, e "não" precisa estar sozinho ou seguido de palavra de recusa.
Conferido em 39 casos.

#### 2. O agente não sabia o que a campanha prometeu (`05b735f`)

A Paula perguntou "Gostaria de saber como funciona" — 44 caracteres, acima
do limite de 40, então a porta de consentimento devolveu `outro` e passou
ao agente completo. Correto por desenho.

Mas o agente **não recebia a oferta**. Ela vive em `crm_campanhas.oferta`, e
ele só tem o prompt de vendas e a base. Leu a própria mensagem de campanha
no histórico — *"montamos uma condição pensada para quem já foi aluno"* — e
não fazia ideia de qual era. Improvisou com a tabela comum: ofereceu
**Performa 12x R$ 199** onde a campanha prometia **AQUA anual 10x R$ 264**.

Pelo mesmo motivo se reapresentou ("Sou a Leia, consultora virtual") numa
conversa que ele mesmo abriu meia hora antes.

`campanhaDoContato()` agora devolve a oferta e o link de checkout daquela
pessoa, e isso entra na **camada 3** do system — depois do breakpoint de
cache, porque é por conversa e no bloco estável invalidaria o prefixo de
todo mundo. Só vale enquanto a campanha está viva para ela.

#### A correção do consultor está funcionando

Reportaram a Elisangela Castello como recaída. Não era: as três intromissões
da Leia são de **24/08**, antes do conserto de 25/08 19:32. Depois dele,
**zero** mensagens do bot naquela conversa — inclusive quando ela mandou
áudio às 23:47, que foi transcrito em tempo real para a consultora ler sem
a Leia se meter.

Ao investigar caso reportado, conferir o **horário do deploy** antes de
concluir que a correção falhou.

### Pendências

- **Sem tela de campanha e sem tela de custo.** Só CLI e SQL:
  `npm run campanha -- status <slug>` e `select * from wa_ai_usage_diario`.
- **Alvo de campanha não entra no funil** até responder — campanha grava em
  `crm_campanha_alvos`, o funil lê `crm_leads`.
- **27 alvos ainda pendentes** na `aqua-anual-2026`, teto 20/dia.
- **Custo: ~$0,50 por conversa, ~$8/dia** (~$240/mês no volume atual). 486
  mil tokens de escrita de cache num dia — o prefixo é reescrito ~10x, uma
  por hora. Pré-aquecer não resolve; só prefixo menor resolve.
- **`unknown` são 28 mensagens (3,2%)**, mais que áudio. Tipos não tratados
  que recebem "[mensagem não suportada]". Nunca foram levantados.
- **Segunda instância na Evolution não foi feita.** Hoje um bloqueio derruba
  atendimento, follow-up e campanha juntos. O desenho está discutido: a
  mudança de fundo é que NADA no modelo de dados sabe por qual número nosso a
  conversa passou (`evolution.js` tem a instância fixa no módulo,
  `webhook.js` nunca lê `event.instance`).
- **`CreateMembership` continua assinado e tratado como venda**, mas pela doc
  do EVO é o CATÁLOGO de planos, não contrato de aluno. Inerte hoje.
- **Eventos de churn não assinados:** `ScheduleCancelMembership` (cancelamento
  AGENDADO, sabe antes da pessoa sair), `CancelMembership`, `Freeze`,
  `ClearedDebt`. O primeiro é o mais valioso do sistema para retenção.

## O que foi feito em 24/08/2026 — custo de crédito

A pergunta era "como reduzir custo de créditos". A resposta começou por medir,
com `count_tokens` contra o `claude-opus-5`, o que de fato vai no prompt:

| Camada | Tokens |
|---|---:|
| Prompt do banco (`vendas`) | 21.741 |
| Base de conhecimento (9 arquivos) | 38.038 |
| Declaração das tools | 1.915 |
| **Prefixo reenviado em TODA chamada** | **61.694** |

Com isso, ~95% do custo de entrada estava num bloco idêntico em toda conversa de
todo cliente — e cada volta do loop de tools paga esse bloco de novo.

### O que mudou

1. **TTL do cache de 5 min → 1h** (`CACHE_TTL` em `ai-agent.js`). Era o item
   mais grave: escrever o cache custa 1,25x o preço de entrada e ler custa 0,1x,
   contra 1x de não ter cache nenhum. Com 5 minutos e ritmo de WhatsApp, boa
   parte das conversas só escrevia e nunca lia — ou seja, o cache estava
   **encarecendo** o sistema. Verificado depois da mudança: 1ª chamada $0,4923
   (escrita), 2ª chamada **$0,0305** (leitura). 16x.

2. **Agrupamento de mensagens picotadas** (`webhook.js`). Cada balão do
   WhatsApp disparava um turno completo. Agora o cronômetro reinicia a cada
   mensagem e só o silêncio dispara a resposta (`AGENTE_DEBOUNCE_SEGUNDOS=12`,
   teto de 45s). Também impede dois turnos correrem juntos na mesma conversa.
   Corta o custo do caminho mais movimentado na proporção do quanto o cliente
   picota — **e melhora a resposta**, que antes saía antes de a pergunta
   terminar.

3. **Base de conhecimento em módulos** (`services/knowledge.js`). O núcleo vai
   sempre; `infantil` e `matriculado` entram por sinal da conversa. A
   detecção erra para o lado de carregar demais de propósito, e quando erra para
   menos o próprio agente pede o módulo pela tool `carregar_base` — que **não**
   devolve o texto no `tool_result` (ali ficaria fora do cache, a preço cheio),
   e sim remonta o `system`.

4. **Follow-up com caminho próprio** (`gerarFollowup` + `prompts/followup.md`).
   Escrever "como foi a aula?" carregava os 61.694 tokens do atendimento
   completo. Agora são **844** — sem base e sem tools. O preço: sem a base
   carregada, o prompt proíbe afirmar qualquer dado da academia. Roteiro novo
   que precise de um fato tem que voltar para `processMessage`.

5. **Telemetria por chamada** (`services/ai-usage.js` + migration 004). Uma
   linha em `wa_ai_usage` por chamada à API, não por turno — o `logger.debug`
   anterior rodava uma vez só, no fim do turno, e em nível que não aparece em
   produção. A view `wa_ai_usage_diario` dá custo por dia, por origem e por
   conversa, mais a `taxa_cache`.

### Prefixo depois da mudança

| Combinação | Prefixo | vs. 61.694 |
|---|---:|---:|
| `nucleo+adulto` (venda adulto, o caso comum) | 48.875 | **-21%** |
| `nucleo+adulto+matriculado` | 53.049 | -14% |
| `nucleo+adulto+infantil` | 58.551 | -5% |
| Todos os módulos (pior caso) | 62.638 | +2% |
| Follow-up | 844 | -99% |

O pior caso ficou 2% acima do que era: o índice de módulos no cabeçalho da base
e a tool `carregar_base` custam ~950 tokens. É o preço de a conversa comum
pagar 21% a menos.

### ⚠️ Pendências desta mudança

- **Migration 004 NÃO foi aplicada.** Rode `supabase/migrations/004_ai_usage.sql`
  no SQL Editor. Enquanto não rodar, a telemetria loga um `warn` por chamada e
  não grava nada — o atendimento segue normal.
- **`npm run prompt` não é necessário** — nada em `vendas.md` mudou. Mas o
  prompt ainda **não menciona** `carregar_base`; hoje o agente descobre a tool
  só pela descrição dela e pelo cabeçalho da base. Se aparecer transferência
  para humano em assunto de módulo ausente, é aqui que se corrige.
- **Buffers de agrupamento vivem em memória.** Restart com mensagem pendente
  perde a resposta daquele turno (a mensagem do cliente já está gravada). Vale
  enquanto for um processo só.
- **Modelo não foi trocado.** Segue `claude-opus-5`. Sonnet 5 sai ~40% mais
  barato e é decisão em aberto — a telemetria da 004 é o que dá base para
  decidir com número em vez de palpite.

## O que foi feito em 20/08/2026

Onze commits, de `d07d4df` a `0808af3`. O detalhe de cada achado está nos blocos
8 a 11 de [REVISAO-PROMPT.md](REVISAO-PROMPT.md); aqui fica o mapa.

### Prompt e base — a auditoria de 19/08 foi aplicada por inteiro

- **Ancoragem de preço reescrita como regra de turno.** A instrução mandava
  "aguarde 10 segundos", que o modelo não tem como cumprir — e o ramo "se não
  houver resposta, apresente o Anual" nunca disparava, porque o agente só roda
  quando chega mensagem. Agora: Mensal com a adesão, descartado na mesma frase →
  Assinatura descrita → Anual no turno seguinte, com teto de dois turnos. O "é o
  que eu indico" aparece **uma vez só**, no Anual.
- **Régua da Objeção 4** para desconto e "está caro", com a política nova: 10%
  para 65+, 10% por integrante em família de 3 ou mais, sem acúmulo, **e nenhuma
  negociação**. Pedido de desconto deixou de ser motivo de handoff.
- **As quatro regras de handoff que disparavam cedo demais** foram reescopadas —
  Financeiro, aula experimental, FITI e "dado fora da base".
- **Roteiro da frente 2 (aluno matriculado) começou:** objeto esquecido, app
  FITI, afastamento médico, troca de horário e cancelamento de contrato.
- **Todas as contradições da base fechadas** (bloco 3), mais o mapeamento de
  nível ↔ frequência da natação infantil.
- Novo `knowledge/suporte-fiti.md`.

### Código

- **O agente ganhou relógio** — data, dia da semana e hora em `America/Sao_Paulo`
  no system, depois do `cache_control`. Sem isso ele não respondia "tem aula
  hoje?" com a grade inteira no contexto.
- **O bloco de contato parou de sumir** quando não havia nome, o que levava junto
  o `is_prospect`.
- **Mensagens do consultor no WhatsApp deixaram de ser descartadas** — o
  `key.fromMe` era `return` puro, e tudo o que o humano digitava sumia.
- **Infra:** domínio, TLS, porta 3100 fechada, CORS.

### As duas leituras de transcrição

A primeira (bloco 8) achou que 31% das respostas do corpus nunca teriam sido
enviadas em produção, e que 6 conversas tinham handoff duplicado — uma com sete.
A segunda (bloco 10), já com o prompt novo, achou zero duplicados, zero preço
fora da base, e que a palavra "virtual" tinha sumido das aberturas.

**O padrão que se repetiu:** quase todo defeito encontrado veio de instrução
minha lida ao pé da letra — "uma linha mesmo" comeu o "virtual", "vá direto ao
assunto" comeu a identificação, "não adiante isenção de adesão" fez a Assinatura
ser apresentada sem a taxa. Vale a suspeita ao escrever a próxima regra.

## O que foi feito na sessão de 19/08/2026

### Segurança

| Correção | Verificação |
|---|---|
| `/admin/*` estava **totalmente aberto** (QR code do WhatsApp e histórico de clientes). Agora exige `ADMIN_API_KEY`, com fail-closed (503 se a variável não existir) | `401` sem chave, `403` com chave errada, `200` com a correta |
| Webhook secret era contornável **omitindo o header** (`if (headerSecret && ...)`) | `401` sem secret, `200` com o correto |
| Sem RLS nas tabelas | RLS nas 6, sem policies; GRANT só para `service_role` |
| Postgres e Redis publicados no host com senha `postgres/postgres` | `ports:` removidos; acesso via `docker compose exec` |

### Correção

- **`supabase is not defined`** em `webhook.js` — import faltante derrubava toda
  atualização de status de mensagem com `ReferenceError`.
- **Histórico da conversa vinha invertido** — `ascending: true` + `limit(20)`
  trazia as *primeiras* 20 mensagens, congelando a memória do bot no início da
  conversa. Validado: o bot agora entende "e para crianças?" logo após uma
  resposta sobre adultos.
- **Mensagem atual chegava duplicada** — gravada pelo webhook e depois reenviada.
  Corrigido com `excludeMessageId`.
- **Migration não era idempotente** — `CREATE TYPE` e `CREATE TRIGGER` sem
  proteção abortavam a re-execução.
- **Guard de boot** conferindo se a chave e a URL do Supabase são do mesmo
  projeto, e se a chave é `service_role`. Nasceu de um diagnóstico caro: chave
  válida de outro projeto produz `PGRST205`, que parece migration não aplicada.
- **Sem default de `SUPABASE_URL`** — um default já apontou para um projeto
  depois deletado. Agora a falta da variável é reportada no boot.

### Troca de provedor de IA: Gemini → Claude

O SDK `@google/generative-ai` estava fora de suporte desde 31/08/2025. Migrado
para `@anthropic-ai/sdk` com `claude-opus-5`.

O que mudou: SDK, model ID, formato do schema das tools (`parameters` →
`input_schema`, tipos minúsculos), papéis do histórico (`model` → `assistant`) e
a variável de ambiente. Handlers, guard contra inventar preço e lógica de handoff
ficaram intactos.

Três decisões que valem conhecer antes de mexer:

- **Prompt caching** — o system vai em dois blocos: prompt + knowledge (idênticos
  em toda mensagem) levam o breakpoint de cache; o contexto do contato fica
  **depois** dele. Se o contexto viesse antes, cada contato diferente
  invalidaria o cache. Medido: segunda chamada lê 100% do prefixo do cache.
  Há um log de `cache_leitura` — se ficar sempre em zero, algo variável entrou
  no prefixo.
- **Thinking fica ligado**, com `effort: 'low'`. Desligar reduziria latência,
  mas nesse modo o Opus 5 ocasionalmente escreve a chamada de tool como texto
  comum: o turno termina sem erro e a tool nunca executa — aqui seria um handoff
  pedido pelo cliente que ninguém recebe.
- **Loop manual** em vez do tool runner do SDK, porque o handoff precisa
  interromper o turno e retornar na hora para o webhook pausar o bot.

De brinde: `maxRetries: 3`. O SDK reenvia sozinho em 429 e 5xx — antes não havia
retry nenhum, e um 503 transitório derrubava o atendimento.

### Escopo do agente

Consultas de informação ao EVO **desativadas** por decisão sua — planos, valores,
modalidades e grade saem dos arquivos em `src/prompts/knowledge/`. As tools
`buscar_planos`, `buscar_horarios` e `buscar_modalidades` foram removidas.

Isso exigiu alinhar o que apontava para elas: o prompt semeado (regras 4 a 7), o
preâmbulo dos knowledge files em `ai-agent.js` (que agora declara os arquivos
como fonte única de verdade e proíbe inventar valor) e um `NO_KNOWLEDGE_GUARD`
para quando os arquivos não carregarem.

Verificado com os arquivos ainda em placeholder: perguntado o preço da natação
adulto, o bot **não inventou** — transferiu para humano.

## Tools pausadas

Em `src/services/ai-tools.js`. Declaração e handler continuam no arquivo; para
reativar, remova o nome de `PAUSED_TOOLS`.

| Tool | Por que está pausada |
|---|---|
| `emitir_voucher` | gera código que **não é persistido** — o cliente receberia voucher irresgatável. Precisa de tabela de vouchers antes. |

`cadastrar_prospect` e `agendar_aula_experimental` **saíram desta lista em
22/08/2026** e estão ativas.

Bloqueio duplo: além de não ser declarada, `executeTool` recusa executá-la caso o
modelo alucine a chamada.

**Tools ativas desde 22/08/2026:** `transferir_para_humano`, `buscar_cadastro`,
`cadastrar_prospect` e `agendar_aula_experimental`. A Leia conduz o agendamento
da aula experimental do começo ao fim — ver "A integração com o EVO".
`carregar_base` entrou em 26/08 (módulos da base sob demanda) e
**`definir_tipo_atendimento` em 31/08** — é ela que ramifica o funil, e o prompt
manda chamá-la uma vez por conversa, com `lead` como padrão na dúvida.

## Próxima sessão

### Onde retomar

Tudo está **no ar e funcionando**: migrations 001–017 aplicadas (conferidas em
09/10), prompt publicado, WhatsApp conectado, workers rodando, VPS em `05b70f6`.
Não há passo de instalação pendente. O working tree está limpo — o trabalho de
grade que ficava de fora dos commits desde 09/09 entrou em 09/10.

O acompanhamento tem a sua própria lista para começar a valer, na seção do topo
("Para o início").

O que vale fazer a seguir, em ordem de retorno:

**0. Conferir em conversa real o que mudou em 09/10.** Recado para a equipe e
avaliação física foram testados em simulação, não em produção. Os handoffs desde
o deploy mostram se os recados chegam com para quem, de quem e o quê, e se
alguma transferência ainda fala em horário de avaliação:

```sql
SELECT created_at, metadata->>'motivo_handoff' AS motivo
FROM wa_messages
WHERE created_at > '2026-10-09 14:07+00' AND metadata->>'motivo_handoff' IS NOT NULL
ORDER BY created_at DESC;
```

**1. Aferir o custo da API depois da mudança de cache.** É a única medição de
12/09 que ficou pela metade: o tráfego pós-deploy foi só de um perfil
(`nucleo+adulto`), e dentro de uma combinação só a estrutura antiga também
cacheava bem. O ganho aparece quando os perfis se alternam, e 09h–13h é quando
isso acontece. Rodar o mesmo levantamento e comparar com a média de US$
11,84/dia:

```sql
SELECT (created_at AT TIME ZONE 'America/Sao_Paulo')::date AS dia,
       SUM(cache_creation_tokens) AS escrita, SUM(cache_read_tokens) AS leitura,
       ROUND(SUM(custo_usd), 2) AS usd
FROM wa_ai_usage WHERE created_at > '2026-09-12' GROUP BY 1 ORDER BY 1;
```

A simulação prevê ~US$ 7,60/dia. Se sair muito acima, o suspeito é alguma coisa
variável tendo entrado nos blocos 1 ou 2 de `buildSystem` — ver o aviso na
seção de 12/09.

**2. Ler o que a devolução de handoff produziu.** A régua devolveu 10 conversas
à Leia às 16:56 de 12/09 e drena 10 por hora. São conversas que estavam paradas
há até 20 dias, e **nenhuma resposta dela foi lida ainda**. Vale ver se a
retomada faz sentido depois de tanto tempo, e se o consultor que tinha assumido
não se incomoda com a Leia voltando a falar:

```sql
SELECT l.id, l.full_name, e.summary, e.occurred_at
FROM crm_lead_events e JOIN crm_leads l ON l.id = e.lead_id
WHERE e.type = 'handoff_devolvido' ORDER BY e.occurred_at DESC;
```

**3. Ler o que a régua de silêncio escreveu.** Pendente desde 28/08 e ainda
sem dono: já são **282 retomadas enviadas** (`silencio_1` e `silencio_2`) para
gente real, e ninguém leu o texto de nenhuma. O roteiro proíbe comentar o sumiço
e manda retomar o assunto onde parou — se isso não estiver acontecendo, o ajuste
é em `instrucao()`, no `followup-worker.js`. Ganhou peso agora: com a devolução
de handoff, conversas paradas há semanas voltaram para a régua.

```sql
SELECT tipo, mensagem, sent_at FROM crm_followups
WHERE tipo LIKE 'silencio%' AND status = 'enviado' ORDER BY sent_at DESC LIMIT 20;
```

**4. Os 24 leads no vácuo do consultor.** A devolução de propósito não toca em
quem está esperando **gente** — última mensagem do cliente. Eles aparecem no
cartão "aguardando resposta" do painel. Se esse cartão não está sendo olhado, o
problema ali é de rotina, não de código.

**5. Cinco leads que parecem ter fechado e estão como pipeline aberto.** Saíram
na inspeção das candidatas a devolução: 257 ("Assinei"), 289 ("vou fazer pix"),
252 (pediu a chave pix), 67, 59. Se fecharam mesmo, o certo é `ganho` **com
valor** — e isso ninguém além de vocês pode preencher. Não recebem mensagem
indevida (a régua consulta o EVO antes de enviar), mas mantêm a conversão
subestimada.

**6. Conferir a ramificação com a conversa na mão.** Continua valendo de 31/08.
A classificação automática só sabe de contrato ativo no EVO; convênio,
fornecedor e engano dependem de a Leia acertar na conversa. Em 12/09 três
tiveram de ser classificados à mão (dois fornecedores e um número interno) —
sinal de que ela ainda não está pegando esses casos.

```sql
SELECT lead_id, summary, occurred_at FROM crm_lead_events
WHERE type = 'tipo_definido' AND actor = 'leia' ORDER BY occurred_at DESC;
```

**7. O aviso ativo de handoff.** Continua sendo pull: alguém precisa abrir o
painel. O destino (número do consultor, grupo, dono do lead) ficou para o
Leandro decidir. A infra de envio já está pareada.

**8. Alarme de saldo da API.** Ver "O saldo da API acaba sem aviso prévio".

**9. Merge de `crm-painel` para `main`.** A VPS roda o branch, e `main` está 68
commits atrás. Quando o time validar, o merge fecha o ciclo.

## Backlog conhecido (não tratado)

- **Handoff não notifica ninguém** — *melhorou, não fechou.* Desde 22/08 ele vira
  a etapa `aguardando_consultor` no funil, com o tempo parado visível na tabela e
  no cartão "Parados". Mas continua sendo **pull, não push**: alguém tem que
  abrir o painel. Falta o aviso ativo (WhatsApp para o consultor, e-mail, ou som
  na aba aberta).
- **Fila pode travar em `processing`** — se o processo cair após marcar o status,
  a linha nunca volta para `pending` e a query só busca `pending`.
- ~~**O poller do EVO não está agendado**~~ — roda no `evo-sync-worker` a cada
  15 min, e em 12/09/2026 passou a custar 1 requisição por ciclo em vez de 27.
- ~~**Webhook do EVO sem reprocesso automático**~~ — `reprocessarPendentes` é
  chamado no mesmo worker, 25 por ciclo.
- **`ActivityEnroll`, `CreateMembership` e `TransferProspect` nunca receberam
  evento** — assinados desde o começo, zero eventos. Para o `ActivityEnroll` a
  causa foi confirmada em 12/09 (a aula chega como `NewSale` de R$ 0); os outros
  dois seguem sem explicação e sem caso de uso pendente.
- **Zero testes commitados** — `npm test` aponta para `src/**/*.test.js`, que não
  existe. Continua valendo, e o CRM aumentou a superfície: o funil tem regras de
  transição (`somenteAvanco`, etapas finais) que são exatamente o tipo de coisa
  que teste unitário pega barato.
- ~~**Evolution na 8080 poderia ser fechada**~~ — **fechada em 22/08/2026.**
- **`ai_enabled` é gravado mas nunca lido** — só `status === 'human'` é checado.
- ~~**Nenhuma data ou hora entra no system prompt**~~ e ~~**o bloco de contato
  desaparece sem nome**~~ — **resolvidos em 20/08/2026.** `buildDynamicContext`
  em `ai-agent.js` monta a camada 3 sempre, com data, dia da semana e hora em
  `America/Sao_Paulo`, e com o contato completo mesmo sem nome. Fica **depois**
  do `cache_control`: antes do breakpoint a hora invalidaria o cache a cada
  minuto.
- **Telefone não é normalizado** antes das buscas no EVO.
- **A trilha só se classifica sozinha para `aluno`** — convênio, fornecedor e
  engano dependem de a Leia chamar `definir_tipo_atendimento` na conversa, ou de
  alguém marcar no painel. Nada no EVO responde essas três, e chutar gravaria
  erro permanente no contato. Enquanto ela não estiver chamando, o
  relacionamento cresce só pelo lado dos alunos.
- **A cota do EVO é contada por processo** — backend da VPS e script local somam
  contra o mesmo teto de 40/min sem se enxergarem. Um contador compartilhado
  (Redis já está no compose) resolveria; hoje a saída é baixar
  `EVO_CHAMADAS_POR_MINUTO` no ambiente do script.
- **A fila de handoff mistura as duas trilhas** — de propósito: o fornecedor
  também precisa de resposta. A linha mostra o tipo ao lado do telefone para
  quem for atender escolher a ordem, mas não há filtro nem separação de fila.
- ~~**CORS só lista `localhost`**~~ — `crm.apacademia.com.br` e o curinga
  `*.apacademia.com.br` entraram em `server.js`.

### Fora deste repositório

O arquivo `test-evo-experimental.js` do **AQUAP** tem o token do EVO em texto
puro e commitado. Vale rotacionar.

## Referência: endpoints do EVO

⚠️ **Desatualizado desde 22/08/2026.** A referência viva agora é
`src/services/evo-client.js`, escrito contra o swagger oficial
(`https://evo-integracao-api.w12app.com.br/swagger/v1/swagger.json`, 124
endpoints). A tabela abaixo fica pelo histórico dos erros que ela ajudou a achar.

Levantado por teste direto (`GET` apenas — nada foi escrito em produção).

| Endpoint | Status | Observação |
|---|---|---|
| `/api/v1/services` | **404** | é o que o código usava — não existe |
| `/api/v1/service` | `200` | serviços avulsos (ex. MATRÍCULA) — `nameService`, `value` |
| `/api/v1/membership` | `200` | **planos/mensalidades** — `nameMembership`, `value`, `duration` |
| `/api/v1/activities` | `200` | modalidades — `name`, `description` |
| `/api/v1/activities/schedule` | `200` | grade — `name`, `activityDate`, `startTime`, `instructor` |
| `/api/v1/prospects` | `200` | `idProspect`, `cellphone` |
| `/api/v1/members` | `200` | filtro `?phone=` funciona |

⚠️ O campo de ativido é **`inactive`**, não `isActive`. O código antigo filtrava
por `s.isActive !== false`, que com o campo ausente resultava em `true` — ou
seja, **planos inativos seriam oferecidos ao cliente**. Tratar isso se retomar
as consultas.
