import { createHash } from "node:crypto";
import { noCiclo, soAds } from "../anuncio.js";
import { juntar } from "../treino.js";
import { ENCERRAR_EM, MOTIVO_AULA, viva } from "../aula.js";
import { temAviso } from "./aviso.js";
import { desenharQR } from "./qr.js";
import { horaDeAvisar } from "./celular.js";
import { aberta, ate, doDia, faixa, instante, noFuso, proximaTroca, quandoAbre, valendo } from "../horario.js";

const SEM_SINAL = 60_000; // CON-13
export const CONFERE = 30 * 60_000; // com aviso, a TV só confere de meia em meia hora
const RESPONDE = 10_000;
export function estaConectada(tv, agora) {
  if (agora - tv.vistaEm < SEM_SINAL) return true;
  if (!temAviso() || agora - tv.vistaEm > CONFERE + 5 * 60_000) return false;
  return !(tv.chamadaEm > tv.vistaEm && agora - tv.chamadaEm > RESPONDE);
}

// A aula sem os blocos, que são grandes. Quem chama `mostrando` lê as TVs assim.
export const COM_AULA = { aula: { omit: { blocos: true }, include: { por: { select: { nome: true } }, academia: { select: { avisoAula: true } } } } };

// Horários de hoje, por TV. `tvs` da mesma academia.
export async function gradeDeHoje(banco, tvs, agora, fuso) {
  const hoje = noFuso(agora, fuso);
  const todos = await banco.horario.findMany({ where: { tvId: { in: tvs.map((t) => t.id) }, OR: [{ dia: hoje.dia, data: null }, { data: hoje.data }] } });
  return { hoje, de: (tv) => doDia(todos.filter((h) => h.tvId === tv.id), hoje) };
}

// O fim por falta de toque (AUL-22), ou antes a hora de avisar o celular (AUL-37).
const proximoPasso = (aula, agora) => { const avisa = horaDeAvisar(aula); return avisa > agora ? avisa : new Date(aula.toqueEm.getTime() + ENCERRAR_EM); };

// O que cada TV mostra agora e por quê, na ordem de PRO-01. Toda tela e a própria TV perguntam aqui.
// `casa`: a academia, com fuso e funcionamento.
export async function mostrando(banco, tvs, agora, casa) {
  if (!tvs.length) return [];
  const { fuso, funcionamento } = casa;
  const { hoje, de } = await gradeDeHoje(banco, tvs, agora, fuso);
  const escolhas = tvs.map((tv) => {
    const grade = soAds(tv) ? [] : de(tv); // ADS-17
    const troca = fimDaVez(grade, hoje, funcionamento);
    // Quando a tela pode mudar sem ninguém mexer: a TV acorda nessa hora.
    const abre = funcionamento?.[hoje.dia]?.ini ?? 0;
    const mudaEm = instante(hoje.data, Math.min(troca, abre > hoje.min ? abre : 1440), fuso);
    if (tv.manualAte > agora) {
      const fim = noFuso(tv.manualAte, fuso).min || 1440;
      return { tv, manual: true, treinoId: tv.manualTreinoId, mais: tv.manualMais, propaganda: tv.manualPropaganda, porque: (veio) => `${veio ? "Enviado" : "Trocado"} à mão, ${ate(fim)}`, troca, mudaEm };
    }
    if (soAds(tv)) return { tv, manual: false, treinoId: null, propaganda: aberta(funcionamento, hoje), ...(!aberta(funcionamento, hoje) && { fechada: quandoAbre(funcionamento, hoje) }), porque: () => (aberta(funcionamento, hoje) ? "Esta TV passa só propaganda" : "Fora do horário de funcionamento"), troca, mudaEm };
    const h = valendo(grade, hoje.min);
    // Fechada só troca o conteúdo padrão: aula, envio e programação foram escolhas de alguém (PRO-16).
    if (!h && !aberta(funcionamento, hoje)) return { tv, manual: false, treinoId: null, fechada: quandoAbre(funcionamento, hoje), porque: () => "Fora do horário de funcionamento", troca, mudaEm };
    const porque = h ? `${h.data ? "Só hoje" : "Programação"}, ${faixa(h.inteiro)}` : "Conteúdo padrão";
    return { tv, manual: false, treinoId: h ? h.treinoId : tv.padraoTreinoId, mais: h ? h.mais : tv.padraoMais, propaganda: h ? h.propaganda : tv.padraoPropaganda, porque: () => porque, troca, mudaEm };
  });
  // ADS-18: na TV só de treino, a programação passa sem anúncio. O que alguém escolheu à mão vale.
  for (const x of escolhas) if (x.tv.uso === "treino" && !x.manual) x.propaganda = false;
  const ids = [...new Set(escolhas.flatMap((x) => [x.treinoId, ...(x.mais ?? [])]).filter(Boolean))];
  const treinos = new Map((ids.length ? await banco.treino.findMany({
    where: { id: { in: ids }, envioAtualId: { not: null } }, select: { id: true, arquivadoEm: true, envioAtual: { select: { id: true, nome: true } } },
  }) : []).map((t) => [t.id, t]));
  const ciclos = new Map(await Promise.all(escolhas.filter((x) => x.propaganda).map(async ({ tv }) => [tv.id, await lerCiclo(banco, tv.academiaId, hoje.data, tv.id)])));
  return escolhas.map(({ tv, manual, treinoId, mais = [], propaganda, fechada, porque, troca, mudaEm }) => {
    // PRO-20: os que revezam. Quem saiu da lista de treinos sai daqui sozinho.
    const ts = [treinos.get(treinoId), ...mais.map((id) => treinos.get(id)).filter((x) => x && !x.arquivadoEm)].filter(Boolean);
    const [t] = ts, ads = ciclos.get(tv.id), treinoIds = ts.map((x) => x.id), vezes = ts.length > 1;
    const versao = t && (vezes ? `rod-${createHash("sha256").update(JSON.stringify([casa.rodizio, ts.map((x) => x.envioAtual.id)])).digest("hex").slice(0, 12)}${tv.juntos ? "-j" : ""}` : t.envioAtual.id), juntos = vezes && tv.juntos;
    const nome = juntar(ts.map((x) => x.envioAtual.nome)), versoes = ts.map((x) => x.envioAtual.id), segundos = vezes ? casa.rodizio : undefined;
    if (viva(tv.aula, agora)) {
      const { aula } = tv;
      return { tv, aula, treinoIds, mudaEm: proximoPasso(aula, agora), manual: false, treinoId: aula.treinoId, envioId: `aula-${aula.id}`, nome: aula.nome, motivo: MOTIVO_AULA(aula.por.nome), ate: "até o fim da aula", depois: t?.id ?? null };
    }
    if (propaganda && t && ads.anuncios.length) { // ADS-13
      return { tv, manual, mudaEm, treinoId: t.id, treinoIds, envioId: `${versao}-${ads.id}-${casa.treinoNaTela}`, base: casa.treinoNaTela, versoes, segundos, juntos, anuncios: ads.anuncios, comAds: true, nome: `${nome}, com propaganda`, motivo: porque(true), ate: ate(troca) };
    }
    if (propaganda && !t) { // ADS-06 e 07
      const vai = ads.anuncios.length > 0;
      return { tv, manual, mudaEm, treinoId: null, treinoIds, envioId: vai ? ads.id : null, anuncios: vai ? ads.anuncios : undefined, nome: vai ? "Propaganda" : "Tela da academia", motivo: `${porque(false)}${vai ? "" : ". Nenhum anúncio ativo para esta TV"}`, ate: ate(troca) };
    }
    return { tv, manual, mudaEm, treinoId: t?.id ?? null, treinoIds, envioId: versao ?? null, versoes, segundos, juntos, comAds: !!propaganda, nome: nome || (fechada === undefined ? "Tela da academia" : "Academia fechada"), fechada, motivo: porque(!!t), ate: ate(troca) };
  });
}

// Os anúncios que passam hoje nesta TV (ADS-04, 09 e 19); sem TV, todos. O id muda quando algo neles muda.
export async function lerCiclo(banco, academiaId, hoje, tvId) {
  const l = await banco.anuncio.findMany({ where: { academiaId }, orderBy: [{ ordem: "asc" }, { id: "asc" }], include: { imagem: { select: { id: true } }, video: { select: { id: true, partes: true, tipo: true } } } });
  const anuncios = noCiclo(l, hoje, tvId).map(({ id, titulo, texto, anunciante, segundos, imagem, video, link }) => ({ id, titulo, texto, segundos, ...(anunciante && { anunciante }), ...(video && { video }), ...(link && { qr: desenharQR(link) }), ...(imagem && { imagem: imagem.id }) }));
  return { id: `ads-${createHash("sha256").update(JSON.stringify(anuncios)).digest("hex").slice(0, 12)}`, anuncios };
}

// A próxima troca da programação ou o fechamento, o que vier antes (ENV-07 e PRO-17).
function fimDaVez(grade, hoje, funcionamento) {
  const fecha = funcionamento?.[hoje.dia]?.fim ?? 1440;
  return Math.min(proximaTroca(grade, hoje.min), fecha > hoje.min ? fecha : 1440);
}

export const casaDa = (banco, academiaId) => banco.academia.findUnique({ where: { id: academiaId }, select: { fuso: true, funcionamento: true, treinoNaTela: true, rodizio: true } });
export const fusoDa = async (banco, academiaId) => (await banco.academia.findUnique({ where: { id: academiaId }, select: { fuso: true } })).fuso;

export async function mostrandoNaAcademia(banco, academiaId, agora) {
  const [casa, tvs] = await Promise.all([casaDa(banco, academiaId), banco.tV.findMany({ where: { academiaId }, orderBy: { nome: "asc" }, include: COM_AULA })]);
  return mostrando(banco, tvs, agora, casa);
}

// Até quando vale um envio ou troca feito agora nesta TV (ENV-07).
export async function fimDoManual(banco, tvs, agora, { fuso, funcionamento }) {
  const { hoje, de } = await gradeDeHoje(banco, tvs, agora, fuso);
  return new Map(tvs.map((tv) => [tv.id, instante(hoje.data, fimDaVez(de(tv), hoje, funcionamento), fuso)]));
}
