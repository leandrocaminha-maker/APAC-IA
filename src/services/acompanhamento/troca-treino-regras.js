/**
 * src/services/acompanhamento/troca-treino-regras.js
 * A entrada pela troca de treino (migration 024) — as regras, PURAS.
 *
 * Decisões do responsável em 03/12/2026. Quem recebe o convite, o que é
 * crítico e as frases são do Prescrev (`src/lib/troca-de-treino`, a rota
 * assinada /api/acompanhamento/troca-de-treino): aqui mora só o que é do
 * APAC — quem da carteira está na semana da troca, o que é um "sim" e a
 * frase com os marcadores preenchidos.
 */

/** O convite sai quando o treino em curso vence em até tantos dias (o Prescrev diz o mesmo número). */
export const DIAS_ANTES_DA_VALIDADE = 7;
/** A leitura do treino na carteira precisa ser recente: o treino novo lançado ontem tira o aluno da troca. */
export const HORAS_DA_LEITURA = 48;
/** Convite sem formulário depois disso: encerra. */
export const DIAS_ESPERANDO_O_FORMULARIO = 30;
/** O recado do aluno ao professor, cortado. */
export const TAMANHO_DO_RECADO = 300;

export const SENT_BY_TROCA = 'bot:troca_treino';

const ms = (d) => Date.parse(`${String(d).slice(0, 10)}T12:00:00Z`);
const diasEntre = (de, ate) => Math.round((ms(ate) - ms(de)) / 864e5);

/** "17/12". */
export const ddmm = (dia) => `${String(dia).slice(8, 10)}/${String(dia).slice(5, 7)}`;

/**
 * O treino em curso que vence em até `dias`, sem o seguinte lançado — ou null.
 * Os treinos como a carteira os guarda (`resumirTreinos`): início e validade
 * em AAAA-MM-DD.
 */
export function treinoQueVence(treinos, hoje, dias = DIAS_ANTES_DA_VALIDADE) {
  const lista = [...(treinos ?? [])].filter(t => t?.inicio)
    .sort((a, b) => String(a.inicio).localeCompare(String(b.inicio)));
  const emCurso = lista.filter(t => t.inicio <= hoje).at(-1) ?? null;
  if (!emCurso?.validade) return null;
  if (lista.some(t => t.inicio > hoje)) return null; // o treino novo já está no EVO
  const faltam = diasEntre(hoje, emCurso.validade);
  return faltam >= 0 && faltam <= dias ? emCurso : null;
}

/**
 * Quem da carteira está na semana da troca: lido há pouco, com o treino em
 * curso vencendo em até `dias` e sem o seguinte.
 * @returns {{ id_member: number, nome: string|null, treino_id: string, validade: string, professor_evo: number|null, professor_evo_nome: string|null }[]}
 */
export function candidatosDaTroca(carteira, { agora = new Date(), hoje, dias = DIAS_ANTES_DA_VALIDADE } = {}) {
  const corte = agora.getTime() - HORAS_DA_LEITURA * 3600_000;
  const saida = [];
  for (const a of carteira ?? []) {
    if (!a?.lido_em || Date.parse(a.lido_em) < corte || a.erro) continue;
    const t = treinoQueVence(a.treinos, hoje, dias);
    if (!t || t.id == null) continue;
    saida.push({
      id_member: a.id_member, nome: a.nome ?? null, treino_id: String(t.id), validade: String(t.validade).slice(0, 10),
      professor_evo: Number.isInteger(t.professor_id) ? t.professor_id : null,
      professor_evo_nome: t.professor ?? null,
    });
  }
  return saida.sort((a, b) => a.validade.localeCompare(b.validade) || a.id_member - b.id_member);
}

const plano = (texto) => String(texto ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  .replace(/[^a-z0-9 ]/g, ' ').replace(/ +/g, ' ').trim();

const AFIRMATIVAS = [
  'sim', 's', 'pode', 'pode ser', 'pode sim', 'pode marcar', 'fica bom', 'fica otimo', 'ta bom', 'ta otimo', 'esta bom',
  'otimo', 'perfeito', 'combinado', 'confirmo', 'confirmado', 'confirmar', 'fechado', 'ok', 'okay', 'blz', 'beleza',
  'bora', 'isso', 'claro', 'com certeza', 'show', 'top', 'marcado', 'pode reservar', 'reserva', 'quero',
];
/** O que desfaz o "sim": outro horário, uma condição, uma dúvida. */
const RESSALVA = /\b(nao|outro|outra|mas|porem|prefiro|melhor|depois|talvez|so que|se der|duvida|qual|quando|que horas|consigo)\b/;

/**
 * A resposta é um "sim" ao horário oferecido? Curta, começando por uma
 * afirmativa e sem ressalva. Na dúvida, não é: vai ao professor, que
 * combina — marcar o horário errado custa mais do que perguntar.
 */
export function ehAceite(texto) {
  const bruto = String(texto ?? '').trim();
  if (/^(👍|👌|✅)+$/u.test(bruto)) return true;
  const t = plano(bruto);
  if (!t || t.split(' ').length > 6 || RESSALVA.test(t) || bruto.includes('?')) return false;
  return AFIRMATIVAS.some(a => t === a || t.startsWith(`${a} `));
}

/** A frase com os marcadores dados; o que não vem fica como está. */
export function preencher(modelo, valores = {}) {
  let texto = String(modelo ?? '');
  for (const [chave, valor] of Object.entries(valores)) {
    if (valor == null) continue;
    texto = texto.replaceAll(`{${chave}}`, String(valor));
  }
  return texto;
}

/** O recado do aluno como vai ao professor: uma linha, sem aspas duplas, cortado. */
export function recadoDoAluno(texto) {
  const limpo = String(texto ?? '').replace(/\s+/g, ' ').replaceAll('"', "'").trim();
  return limpo.length > TAMANHO_DO_RECADO ? `${limpo.slice(0, TAMANHO_DO_RECADO - 1)}…` : limpo;
}

/**
 * O que a linha da troca pede agora, de quem escreveu (PURO):
 *   'nada'     não é com a troca de treino (ou o formulário ainda não chegou)
 *   'marcar'   aceitou o horário oferecido
 *   'recado'   escreveu outra coisa: vai ao professor
 */
export function oQueFazerComAResposta(linha, texto) {
  if (!linha || linha.status !== 'recebido') return 'nada';
  if (!linha.critico && linha.oferta && !linha.encontro && ehAceite(texto)) return 'marcar';
  return 'recado';
}
