-- ============================================================
-- APAC-IA SALES — a entrada pela troca de treino
--
-- Rode no SQL Editor do Supabase. É IDEMPOTENTE.
--
-- ⚠️ Auto-expose está DESLIGADO: sem o GRANT do bloco final a API responde
-- PGRST205 e parece migration não aplicada.
--
-- 03/12/2026, decisões do responsável. A agenda de consultas presenciais não
-- comporta trazer os alunos ativos ao Prescrev no ritmo desejado. Nesta fase,
-- o aluno da carteira de musculação (023) entra SEM consulta, na semana da
-- troca do treino:
--
--   1. o treino em curso vence em até 7 dias, sem o seguinte lançado, e o
--      Prescrev diz que ele ainda não está lá: sai o CONVITE, com o link do
--      questionário;
--   2. o formulário chega ao Prescrev: o professor do treino no EVO é
--      avisado, com o crítico da triagem ou não (crítico = consulta
--      presencial);
--   3. aos demais, a oferta de um horário para o encontro no início do
--      treino; "sim" marca e reserva a sessão no EVO, e qualquer outra
--      resposta vai ao professor, que marca pelo cartão do cliente.
--
-- Uma linha por (aluno, treino): o convite é do treino que está vencendo, e
-- o treino seguinte, meses depois, é outra linha — se o aluno ainda não
-- estiver no Prescrev.
--
--   status   fora        não recebe o convite (o motivo diz: já avaliado,
--                        anamnese recente, sem celular)
--            pendente    o convite espera a hora e o teto do dia
--            simulado    o envio está desligado: é o que sairia
--            convidado   o convite saiu; espera o formulário
--            recebido    o formulário chegou; avisos, oferta e encontro
--            encerrado   passou do prazo sem formulário
--            falhou      o envio falhou 3 vezes
-- ============================================================

CREATE TABLE IF NOT EXISTS acomp_troca_treino (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_member          INTEGER NOT NULL,
  treino_id          TEXT NOT NULL,
  validade           DATE,
  professor_evo      INTEGER,
  professor_evo_nome TEXT,

  nome               TEXT,
  phone              TEXT,
  email              TEXT,

  status             TEXT NOT NULL CHECK (status IN
                       ('fora', 'pendente', 'simulado', 'convidado', 'recebido', 'encerrado', 'falhou')),
  motivo             TEXT,
  texto              TEXT,
  tentativas         INTEGER NOT NULL DEFAULT 0,

  convidado_em       TIMESTAMPTZ,
  conferido_em       TIMESTAMPTZ,

  -- O que o Prescrev devolveu quando o formulário chegou.
  recebido_em        TIMESTAMPTZ,
  cliente_id         UUID,
  critico            BOOLEAN,
  professor          JSONB,     -- { profile_id, nome } ou nulo: a coordenação escolhe
  oferta             JSONB,     -- o horário sugerido ao aluno, ou nulo
  atividades_evo     JSONB,     -- as atividades da musculação na agenda do EVO
  frases             JSONB,     -- o que ainda pode ser dito: ao aluno e à equipe
  caminho            TEXT,      -- o quadro resumo, no Prescrev

  aluno_avisado_em   TIMESTAMPTZ,
  aviso_equipe_em    TIMESTAMPTZ,

  -- A resposta do aluno que não é "sim": vai ao professor no turno dele.
  recado             TEXT,
  recado_em          TIMESTAMPTZ,
  recado_entregue_em TIMESTAMPTZ,

  encontro           JSONB,     -- a marcação, quando o aluno aceita o horário

  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE (id_member, treino_id)
);

CREATE INDEX IF NOT EXISTS idx_troca_treino_status ON acomp_troca_treino (status, convidado_em);
CREATE INDEX IF NOT EXISTS idx_troca_treino_phone ON acomp_troca_treino (phone);

COMMENT ON TABLE acomp_troca_treino IS
  'A entrada pela troca de treino (03/12/2026): o convite com o link do questionário a quem está com o treino '
  'de musculação vencendo e ainda não está no Prescrev, a chegada do formulário, o aviso à equipe e o encontro.';

ALTER TABLE acomp_troca_treino ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON acomp_troca_treino TO service_role;
