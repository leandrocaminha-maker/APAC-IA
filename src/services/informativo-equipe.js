/**
 * src/services/informativo-equipe.js
 * O informativo do número novo de avisos, à equipe, pela API oficial.
 *
 * É a primeira mensagem interna que sai pelo segundo número (11 98222-6548,
 * na Cloud API desde 27/11/2026): o modelo `aviso_numero_interno`, aprovado
 * pela Meta, com o nome de quem recebe e o botão "Recebi". O toque — ou
 * qualquer resposta escrita, que é o que resta a quem lê no tablet, onde o
 * botão não aparece — abre a janela de 24 h com aquela pessoa.
 *
 * Cada um recebe UMA vez, e dentro do próprio horário de trabalho (decisão
 * do responsável em 28/11/2026):
 *
 *   - quem ativou o EQUIPE (`acomp_equipe`): o horário da lista do Prescrev,
 *     o mesmo critério da agenda de testes (`pessoasNoTurno`);
 *   - gerente e coordenação (config do painel gerencial): dia útil, entre o
 *     `horaInicio` e o `horaFim` dos avisos do painel — é o horário que as
 *     mensagens deles já respeitam.
 *
 * Roda no ciclo dos encaminhamentos (5 min). Nasce DESLIGADO: liga com
 * `WA_OFICIAL_INFORMATIVO=true`. Quem já recebeu fica no marcador
 * `oficial:informativo` (`crm_controle`), que é também o registro do envio:
 * o que sai por este número não entra em `wa_messages`.
 */
import { config } from '../config.js';
import { logger } from '../lib/logger.js';
import { supabase } from '../lib/supabase.js';
import { controle } from './controle.js';
import { carregarConfig } from './gerencia.js';
import { dentroDoHorario, diaUtil } from './gerencia-regras.js';
import { pessoasNoTurno } from './acompanhamento/agenda-testes.js';
import { primeiroNome } from './acompanhamento/render.js';
import { whatsappOficial } from './whatsapp-oficial.js';

export const MARCA = 'oficial:informativo';
export const MODELO = { nome: 'aviso_numero_interno', idioma: 'pt_BR' };

/**
 * Quem recebe NESTE ciclo. PURA.
 *
 * @param {object} p
 * @param {{phone:string,nome:string}[]} p.noTurno - Do acompanhamento, já filtrados pelo horário.
 * @param {{phone:string,nome:string}[]} p.gerencia - Gerente e coordenação.
 * @param {boolean} p.gerenciaNoHorario
 * @param {Record<string,string>} p.enviados - telefone → quando saiu.
 * @returns {{phone:string,nome:string}[]} Sem repetir telefone e sem quem já recebeu.
 */
export function quemRecebeAgora({ noTurno = [], gerencia = [], gerenciaNoHorario = false, enviados = {} }) {
  const vistos = new Set(Object.keys(enviados));
  const lista = [];
  for (const p of [...noTurno, ...(gerenciaNoHorario ? gerencia : [])]) {
    if (!p?.phone || vistos.has(p.phone)) continue;
    vistos.add(p.phone);
    lista.push({ phone: p.phone, nome: primeiroNome(p.nome) || 'equipe' });
  }
  return lista;
}

/** Gerente e coordenação, com o nome que o contato tem no painel. */
async function daGerencia(avisos) {
  const telefones = [...new Set([...(avisos.gerente || []), ...(avisos.coordenacao || [])])];
  if (!telefones.length) return [];
  const { data } = await supabase.from('wa_contacts').select('phone, name').in('phone', telefones);
  const nomes = new Map((data || []).map(c => [c.phone, c.name]));
  return telefones.map(phone => ({ phone, nome: nomes.get(phone) || '' }));
}

/** Um ciclo: manda a quem está no horário e ainda não recebeu. */
export async function enviarInformativoDaEquipe(agora = new Date()) {
  if (!config.whatsappOficial.informativo || !whatsappOficial.configurado()) return { enviados: 0 };

  const marca = (await controle.lerMarcador(MARCA))?.valor || {};
  const enviados = { ...(marca.enviados || {}) };

  const [noTurno, cfg] = await Promise.all([pessoasNoTurno(agora), carregarConfig()]);
  const avisos = cfg.avisos || {};
  const lista = quemRecebeAgora({
    noTurno,
    gerencia: await daGerencia(avisos),
    gerenciaNoHorario: diaUtil(agora) && dentroDoHorario(agora, avisos),
    enviados,
  });
  if (!lista.length) return { enviados: 0 };

  let saiu = 0;
  for (const p of lista) {
    try {
      await whatsappOficial.enviarModelo(p.phone, MODELO.nome, MODELO.idioma, [p.nome]);
      enviados[p.phone] = agora.toISOString();
      saiu += 1;
      // O carimbo a cada envio: uma queda no meio não repete a quem já foi.
      await controle.carimbarMarcador(MARCA, { ...marca, enviados });
    } catch (err) {
      // Fica para o próximo ciclo. O erro da Meta vem com o código.
      logger.warn(`[oficial] Informativo a ${p.nome} (${p.phone}) falhou: ${err.message}`);
    }
  }
  if (saiu) logger.info(`[oficial] Informativo do número novo: ${saiu} enviado(s) neste ciclo, ${Object.keys(enviados).length} no total`);
  return { enviados: saiu };
}
