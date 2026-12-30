// Relatório de uso (spec 15).
import { diaDaData, noFuso } from "../horario.js";
import { ENCERRAR_EM } from "../aula.js";
import { lerExibicoes } from "./exibicoes.js";
import { fusoDa } from "./noar.js";

export const PERIODOS = [7, 30, 90];
const MINIMO = 5 * 60_000; // REL-02: menos que isso é teste

export async function lerRelatorio(banco, ator, dias, { agora = new Date() } = {}) {
  if (ator.papel !== "GESTAO") throw new Error("Essa área é da gestão.");
  const n = PERIODOS.includes(dias) ? dias : 30, fuso = await fusoDa(banco, ator.academiaId);
  const primeiro = new Date(Date.parse(`${noFuso(agora, fuso).data}T00:00:00Z`) - (n - 1) * 86_400_000).toISOString().slice(0, 10);
  const l = (await banco.aula.findMany({
    where: { academiaId: ator.academiaId, comecaEm: { gte: new Date(agora.getTime() - (n + 1) * 86_400_000) } },
    select: { treinoId: true, porId: true, nome: true, comecaEm: true, encerradaEm: true, toqueEm: true, por: { select: { nome: true } } }, orderBy: { comecaEm: "desc" },
  })).map((a) => {
    // Esquecida aberta: vale até o último toque.
    const fim = a.encerradaEm ?? (agora - a.toqueEm < ENCERRAR_EM ? agora : a.toqueEm);
    return { ...a, data: noFuso(a.comecaEm, fuso).data, ms: fim - a.comecaEm };
  }).filter((a) => a.data >= primeiro && a.ms >= MINIMO);
  const somar = (chave, nome) => {
    const m = new Map();
    for (const a of l) { const k = chave(a), x = m.get(k) ?? { nome: nome(a), aulas: 0, ms: 0 }; x.aulas++; x.ms += a.ms; m.set(k, x); }
    return [...m.values()].sort((a, b) => b.aulas - a.aulas || b.ms - a.ms || a.nome.localeCompare(b.nome, "pt-BR")).map(({ ms, ...x }) => ({ ...x, minutos: Math.round(ms / 60_000) }));
  };
  const porDia = Array(7).fill(0);
  for (const a of l) porDia[diaDaData(a.data)]++;
  return {
    dias: n, de: primeiro, anunciantes: await lerExibicoes(banco, ator.academiaId, primeiro), aulas: l.length, minutos: Math.round(l.reduce((s, a) => s + a.ms, 0) / 60_000),
    professores: somar((a) => a.porId, (a) => a.por.nome), treinos: somar((a) => a.treinoId ?? a.nome, (a) => a.nome).slice(0, 10), porDia,
  };
}
