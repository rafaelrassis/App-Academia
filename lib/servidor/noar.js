import { MOTIVO_AULA, viva } from "../aula.js";
import { ate, doDia, faixa, instante, noFuso, proximaTroca, valendo } from "../horario.js";

const SEM_SINAL = 60_000; // CON-13
export const estaConectada = (tv, agora) => agora - tv.vistaEm < SEM_SINAL;

// A aula sem os blocos, que são grandes. Quem chama `mostrando` lê as TVs assim.
export const COM_AULA = { aula: { omit: { blocos: true }, include: { por: { select: { nome: true } } } } };

// Horários de hoje, por TV. `tvs` da mesma academia.
export async function gradeDeHoje(banco, tvs, agora, fuso) {
  const hoje = noFuso(agora, fuso);
  const todos = await banco.horario.findMany({ where: { tvId: { in: tvs.map((t) => t.id) }, OR: [{ dia: hoje.dia, data: null }, { data: hoje.data }] } });
  return { hoje, de: (tv) => doDia(todos.filter((h) => h.tvId === tv.id), hoje) };
}

// O que cada TV mostra agora e por quê, na ordem de PRO-01. Toda tela e a própria TV perguntam aqui.
export async function mostrando(banco, tvs, agora, fuso) {
  if (!tvs.length) return [];
  const { hoje, de } = await gradeDeHoje(banco, tvs, agora, fuso);
  const escolhas = tvs.map((tv) => {
    const grade = de(tv);
    const troca = proximaTroca(grade, hoje.min);
    if (tv.manualAte > agora) {
      const fim = noFuso(tv.manualAte, fuso).min || 1440;
      return { tv, manual: true, treinoId: tv.manualTreinoId, porque: (veio) => `${veio ? "Enviado" : "Trocado"} à mão, ${ate(fim)}`, troca };
    }
    const h = valendo(grade, hoje.min);
    const porque = h ? `${h.data ? "Só hoje" : "Programação"}, ${faixa(h.inteiro)}` : "Conteúdo padrão";
    return { tv, manual: false, treinoId: h ? h.treinoId : tv.padraoTreinoId, porque: () => porque, troca };
  });
  const ids = [...new Set(escolhas.map((x) => x.treinoId).filter(Boolean))];
  const treinos = new Map((ids.length ? await banco.treino.findMany({
    where: { id: { in: ids }, envioAtualId: { not: null } }, select: { id: true, envioAtual: { select: { id: true, nome: true } } },
  }) : []).map((t) => [t.id, t]));
  return escolhas.map(({ tv, manual, treinoId, porque, troca }) => {
    const t = treinos.get(treinoId);
    if (viva(tv.aula, agora)) {
      const { aula } = tv;
      return { tv, aula, manual: false, treinoId: aula.treinoId, envioId: `aula-${aula.id}`, nome: aula.nome, motivo: MOTIVO_AULA(aula.por.nome), ate: "até o fim da aula", depois: t?.id ?? null };
    }
    return { tv, manual, treinoId: t?.id ?? null, envioId: t?.envioAtual.id ?? null, nome: t?.envioAtual.nome ?? "Tela da academia", motivo: porque(!!t), ate: ate(troca) };
  });
}

export const fusoDa = async (banco, academiaId) => (await banco.academia.findUnique({ where: { id: academiaId }, select: { fuso: true } })).fuso;

export async function mostrandoNaAcademia(banco, academiaId, agora) {
  const [fuso, tvs] = await Promise.all([fusoDa(banco, academiaId), banco.tV.findMany({ where: { academiaId }, orderBy: { nome: "asc" }, include: COM_AULA })]);
  return mostrando(banco, tvs, agora, fuso);
}

// Até quando vale um envio ou troca feito agora nesta TV (ENV-07).
export async function fimDoManual(banco, tvs, agora, fuso) {
  const { hoje, de } = await gradeDeHoje(banco, tvs, agora, fuso);
  return new Map(tvs.map((tv) => [tv.id, instante(hoje.data, proximaTroca(de(tv), hoje.min), fuso)]));
}
