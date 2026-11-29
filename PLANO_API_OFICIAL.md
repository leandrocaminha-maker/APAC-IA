# Plano — migração do WhatsApp para a API oficial da Meta (Cloud API)

> Escrito em 24/11/2026, depois da terceira restrição do número principal (14/11, 16/11 e 24/11).
> É um plano: nada aqui foi executado. Os preços são da tabela oficial em reais vigente desde 01/10/2026;
> os volumes foram medidos no banco da Leia e na base da Evolution em 24/11/2026.
> O que a documentação da Meta não confirmou está listado no fim, e cada item é uma conferência a fazer antes da virada.

## Estado em 28/11/2026 — o que já saiu do papel

O estado de fato, com ids, código e o que se aprendeu, está na primeira seção
do [HANDOFF.md](HANDOFF.md). Em relação a este plano:

- **O piloto começou, pelo caminho A.** O número alternativo (11 98222-6548)
  foi registrado na Cloud API em 27/11, direto com a Meta. Envio de modelo,
  resposta livre dentro das 24 h, recebimento e leitura do custo pelo aviso
  de entrega funcionam. O ensaio com o número de teste da Meta não serviu:
  ele é americano e a Meta não entrega dele para o Brasil (erro 130497).
- **A ordem mudou, por decisão do responsável (28/11).** O segundo número
  passa a levar as mensagens internas à equipe e, em seguida, o
  ACOMPANHAMENTO. Isto substitui duas sugestões abaixo: a decisão 3 (avisos
  internos fora da API oficial) e a decisão 4 e a Fase 6 (acompanhamento por
  último, num número próprio). O número principal continua na Evolution.
- **Da Fase 1 existe só o começo:** o cliente de envio e a rota dos avisos,
  que escreve no log. Não há camada atrás da interface do `evolution.js`,
  janela de 24 h gravada, custo somado nem teto de gasto.
- **Da Fase 2:** um modelo aprovado (`aviso_numero_interno`, utility), em
  cerca de um dia.
- **A frente real do piloto** é o informativo do número novo à equipe, no
  horário de trabalho de cada um, a partir de 30/11.
- **Ainda não feito:** o ensaio de desfazer cronometrado, a verificação da
  empresa e a cotação de parceiro para a coexistência.

Do que a documentação não confirmava (fim deste documento): o item 2 está
respondido — o número tinha sido restringido duas vezes em outubro e a Meta o
registrou sem objeção; o item 5 em parte — a forma de pagamento foi
cadastrada pelo responsável e a cobrança passou a funcionar; o item 7 em
parte — o aviso traz o `context.id` da mensagem citada, mas a ponte não foi
testada com ele. Os demais seguem em aberto.

## Em resumo

- **Por que migrar.** As três restrições aconteceram com a Evolution, que imita o WhatsApp Web sem ser cliente oficial. Na API oficial não há pareamento, queda de sessão nem restrição por "cliente não oficial". O que passa a existir é preço por mensagem e a regra de só puxar conversa com modelo aprovado.
- **Ordem proposta.** Primeiro o número alternativo (o da pesquisa), como piloto: ninguém atende por ele, então a equipe não é afetada. Depois o número principal. Por último o acompanhamento do Prescrev.
- **Prazo estimado.** De 4 a 6 semanas até a virada do número principal: 2 a 3 de desenvolvimento, 1 a 2 de piloto. A estimativa é minha e depende da aprovação dos modelos pela Meta (até 24 h cada).
- **Custo estimado.** Cerca de R$ 280 por mês no número principal. O acompanhamento com os 580 adultos soma de R$ 85 a R$ 515 por mês, conforme a Meta classificar os modelos.
- **Se o custo estourar.** O gasto para de crescer no mesmo minuto em que a máquina para de enviar modelos: a cobrança é por mensagem entregue e a documentação lida não menciona contrato, mínimo nem multa. Devolver o número ao aplicativo é trabalho de um dia. Apagar o número da conta da Meta só é permitido 30 dias depois da última mensagem paga.

## Decisões que são do responsável

1. **O caminho do número principal** (seção "Os dois caminhos"). Decide-se ao fim do piloto, com o custo real na mão. Sem decisão, vale o caminho A.
2. **O teto de gasto mensal.** Sugestão: R$ 400 para o número principal. Ao bater o teto, a máquina para de enviar modelos de marketing e segue respondendo.
3. **Avisos internos à equipe** (gerência, agenda de testes, briefing do professor). Sugestão: ficam fora da API oficial, no número alternativo. São textos longos e variáveis, que cabem mal num modelo fixo.
4. **Acompanhamento do Prescrev.** Sugestão: entra na última fase e num número próprio, que ganha as suas 1.000 respostas gratuitas por mês.

## O que muda no dia a dia

| | Hoje (Evolution) | Com a API oficial |
| --- | --- | --- |
| Conexão | Pareamento por QR com o celular; cai e pode ser restrito | Sem celular, sem pareamento, sem queda de sessão |
| Responder a quem escreveu (até 24 h) | Texto livre, Leia e consultoras | Igual. As primeiras 1.000 respostas do mês são gratuitas, depois R$ 0,035 cada |
| Puxar conversa depois de 24 h | Texto livre, sem custo, com risco de restrição | Só modelo aprovado pela Meta, com campos (nome, data, horário). R$ 0,32 se for marketing, R$ 0,035 se for utility |
| Retomada da Leia (follow-up) | Texto escrito pela IA a cada envio | Texto fixo do modelo. A IA só escolhe o modelo e preenche os campos |
| Consultora reabrindo conversa | Escreve o que quiser | Fora das 24 h, o painel oferece só os modelos |
| WhatsApp no celular da recepção | Funciona. Saem dele cerca de 990 mensagens por mês (22% do que o número envia), para cerca de 220 conversas | **Caminho A:** deixa de abrir no celular, tudo passa pelo painel. **Caminho B:** continua funcionando |
| Histórico das conversas | No celular e no painel | No painel (o banco guarda tudo desde agosto). No caminho A, o histórico do aplicativo se perde |
| Grupos e ligações pelo WhatsApp | Existem no aplicativo | No caminho A, o número sai dos grupos e a ligação deixa de tocar no celular (conferir com a equipe se alguém usa) |

## Os dois caminhos para o número principal

| | A — só a API, direto com a Meta | B — coexistência (aplicativo e API no mesmo número) |
| --- | --- | --- |
| Intermediário | Nenhum. Sem taxa de plataforma encontrada | Exige um parceiro da Meta (Solution Partner ou Tech Provider). Custo do parceiro a cotar |
| Aplicativo no celular | Deixa de funcionar para este número | Continua. O que sai do aplicativo é gratuito e chega ao nosso sistema por aviso da Meta, repassado pelo parceiro |
| Aberturas frias | Todas passam pelos modelos, com preço e medida | Pelo aplicativo continuam livres e gratuitas: o hábito da repescagem manual não muda |
| Limitações | As da tabela acima | Na entrada, todos os aparelhos conectados são desligados (depois, até 4). Listas de transmissão, mensagem temporária e visualização única ficam desativadas. Se o celular principal ficar cerca de 14 dias sem uso, a Meta desliga a API |
| Desfazer | Um dia de trabalho, e o histórico do aplicativo já se perdeu na ida | Minutos: no celular, Configurações › Conta › Plataforma Business › Desconectar. O histórico fica |
| O que falta confirmar | Tempo entre desligar da API e o número voltar ao aplicativo | Se o Brasil é atendido e há quanto tempo o número precisa estar no aplicativo |

**Recomendação.** Fazer o piloto no caminho A, no número alternativo. Em paralelo, cotar um parceiro e confirmar a coexistência para o Brasil. No fim do piloto, escolher: B se a equipe não puder abrir mão do celular e o parceiro custar pouco; A nos outros casos, porque é o único em que toda abertura fria passa por um ponto medido.

## Fases

### Fase 0 — Preparação (1 semana, em paralelo com a Fase 1)

- Portfólio empresarial na Meta com o CNPJ e **verificação da empresa**. A conta nova começa em 250 pessoas por dia fora da janela, e o nosso uso é de cerca de 40; a verificação sobe o limite para 2.000, e é ao subir de limite que a Meta revisa o nome de exibição.
- Forma de pagamento em reais, faturada pela Facebook Brasil. A moeda é fixada na criação da conta.
- Confirmar que os dois números estão no WhatsApp Business (e não no WhatsApp comum) e anotar o PIN de verificação em duas etapas de cada um. O PIN é exigido para registrar e para desfazer.
- Esperar a restrição atual cair antes de mexer no número principal.

### Fase 1 — Camada de envio e recebimento (1 a 2 semanas)

Hoje 24 arquivos chamam `evolution.js`, e todo o recebimento passa por `routes/webhook.js`. O trabalho é pôr a API oficial atrás da mesma interface, com uma chave por número (`evolution` ou `oficial`), para que voltar seja trocar a chave.

- Envio: texto, mídia, áudio, reação, botões e lista. Tudo isso existe na API oficial.
- Recebimento: rota nova para os avisos da Meta. A mídia vem por identificador, com endereço que vence em 5 minutos; transcrição de áudio e descrição de imagem continuam iguais depois do download.
- **Janela de 24 h gravada por conversa.** Fora dela, o envio de texto livre é recusado no nosso código antes de chegar à Meta.
- **Custo medido por mensagem**, lido do aviso de entrega da Meta, e o teto mensal em cima dele.
- Identificador novo do cliente (BSUID): quem adotar nome de usuário pode chegar sem telefone. É o mesmo tipo de problema do `@lid`, já tratado no webhook.
- Sai o que só existe por causa da Evolution, para o número migrado: QR, monitor de conexão e recomeço depois de restrição. A pista de envio e o portão das aberturas ficam, como proteção de ritmo.
- `numeroExiste` não tem equivalente: o envio a número sem WhatsApp passa a falhar com erro, e o código trata.

### Fase 2 — Modelos de mensagem (1 semana, em paralelo)

Cada modelo passa por aprovação da Meta (até 24 h) e é ela quem define a categoria. Conta não verificada tem limite de 250 modelos.

| Frente | Modelos | Categoria provável |
| --- | --- | --- |
| Retomada da Leia (silêncio e sondagem depois da aula) | 2 a 4 | Marketing |
| Lembrete da aula experimental e conversa de depois da aula | 2 | Utility |
| Avisos da avaliação física | 1 por etapa | Utility |
| Consultora reabrindo conversa | 3 a 5 genéricos | Marketing e utility |
| "Continuação do atendimento", para o dia da virada | 1 | Utility |
| Campanhas | 1 por campanha | Marketing |

### Fase 3 — Painel (1 semana)

- Mostrar em cada conversa se a janela de 24 h está aberta e quanto falta.
- Fora da janela, trocar a caixa de texto pela escolha de modelo.
- No caminho A, conferir o uso pelo celular: gravar áudio, mandar foto e documento. O celular envia hoje cerca de 170 mídias por mês.
- Mostrar o gasto do mês e o que falta para o teto.

### Fase 4 — Piloto no número alternativo (1 a 2 semanas)

- Antes, ensaio com o número de teste que a Meta fornece.
- Registrar o número da pesquisa na API oficial e rodar por ele uma frente real e pequena. Sugestão: os avisos da avaliação.
- **Saída do piloto:** custo real por mensagem comparado com a estimativa, categoria que a Meta deu a cada modelo, taxa de entrega e um ensaio de desfazer cronometrado. Esse ensaio responde o item que a documentação não informa.

### Fase 5 — Virada do número principal (1 dia, em horário de pouco movimento)

Caminho A:

1. Avisar a equipe e exportar do celular o que quiserem guardar.
2. Esvaziar a fila de envio e desligar a instância da Evolution.
3. Apagar a conta no aplicativo ("Apagar minha conta"). A documentação fala em até 3 minutos para o número ficar livre.
4. Registrar o número na API oficial, com o código por SMS ou ligação, o PIN e o nome de exibição.
5. Trocar a chave do número para `oficial` e subir o backend.
6. Quem escreveu antes da virada não tem janela aberta na API: a primeira resposta sai pelo modelo "continuação do atendimento", até a pessoa escrever de novo. A documentação diz isso para a coexistência; para o caminho A é leitura minha, a conferir no piloto.

No caminho B, os passos 3 e 4 viram a entrada pelo parceiro, e o aplicativo não é apagado.

### Fase 6 — Acompanhamento do Prescrev (depois de um mês de operação)

- A régua tem hoje **139 modelos** (106 de rotina). Cada um precisaria de aprovação, e os de incentivo tendem a ser classificados como marketing, que custa 9 vezes mais.
- Antes de submeter: reduzir a rotina a um conjunto menor e reescrever o que estiver no limite como aviso prático.
- Entrada escalonada dos alunos ativos, para não bater no limite diário de pessoas fora da janela.

## Controle de custo

- **O que custa.** Cerca de 80% do gasto é marketing: retomadas, campanhas e conversas reabertas. Responder custa um nono disso.
- **Teto mensal no nosso código.** Ao bater o teto, a máquina para os modelos de marketing e mantém as respostas e os modelos de utility. Não encontrei na documentação um limite de gasto oferecido pela própria Meta.
- **Medição.** O painel mostra o gasto do mês por categoria, calculado do aviso de entrega de cada mensagem. A conferência é contra a fatura mensal.
- **Pior caso.** Com teto de R$ 400, o gasto que ainda corre depois dele é o das respostas dentro da janela e dos modelos de utility: perto de R$ 60 por mês no volume de hoje.

## Como desfazer, e em quanto tempo

| Objetivo | Como | Prazo |
| --- | --- | --- |
| **Parar o gasto** | Desligar os modelos de marketing (teto ou chave manual). As respostas continuam | Imediato |
| **Parar tudo** | Desligar o envio pela API. A Meta cobra só mensagem entregue | Imediato. A fatura do mês fecha com o que já foi entregue |
| **Devolver o número ao aplicativo (caminho A)** | Desregistrar o número pela API, registrar no WhatsApp Business com o código por SMS, parear a Evolution de novo e trocar a chave | Um dia de trabalho. A documentação não diz quanto tempo o número leva para ficar livre; o piloto mede |
| **Sair da coexistência (caminho B)** | No celular: Configurações › Conta › Plataforma Business › Desconectar | Minutos. O aplicativo nunca parou |
| **Apagar o número da conta da Meta** | Pelo gerenciador, por um administrador | Só 30 dias depois da última mensagem paga. Não é preciso para parar a cobrança |

Três avisos sobre desfazer:

- **Voltar é voltar ao risco de hoje.** A Evolution continua sendo um cliente não oficial, com as mesmas restrições.
- **No caminho A, o histórico do aplicativo no celular não volta.** O do painel fica inteiro.
- **O PIN de duas etapas é exigido** para registrar de novo e para apagar o número. Sem ele, o caminho passa por um e-mail da Meta.

## O que a documentação não confirmou

Cada item é uma conferência antes da virada. Os dois primeiros podem mudar a decisão.

1. **Contrato, mínimo ou multa.** Nenhuma página lida os menciona, mas a página de fatura e linha de crédito não foi lida.
2. **Registrar um número que está restrito ou acabou de sair de restrição**, e se o histórico de restrição o acompanha na API.
3. Quanto tempo o número leva para voltar ao aplicativo depois de desregistrado.
4. Coexistência: se o Brasil é atendido e o tempo mínimo de uso do número no aplicativo.
5. Formas de pagamento no Brasil (cartão, boleto, Pix) e quando a fatura fecha.
6. Impostos sobre a nota da Facebook Brasil.
7. Se a mensagem citada chega identificada no recebimento. A ponte professor–aluno depende disso.
8. Limites de formato dos campos de um modelo (quebra de linha, tamanho). Pesa nos avisos internos.

## Números usados neste plano

- **Preço no Brasil, por mensagem entregue (desde 01/10/2026):** marketing R$ 0,3217; utility, authentication e service R$ 0,0350; as primeiras 1.000 respostas livres por número por mês são gratuitas.
- **Volume mensal do número principal, ritmo normal:** cerca de 2.400 respostas dentro da janela, 690 modelos de marketing e 280 de utility.
- **De onde o número envia hoje (30 dias):** 4.432 mensagens, das quais 991 pelo celular, 743 pelo painel com assinatura de consultora e o restante pela máquina.
- **Fontes:** documentação de desenvolvedores da Meta (preços, limites de mensagens, registro e desregistro de número, coexistência, modelos, mídia), lida em 24/11/2026, e a tabela de preços em reais baixada pelo responsável.
