// Relatório de uso (spec 15).
import { diaDaData, noFuso } from "../horario.js";
import { ENCERRAR_EM } from "../aula.js";
import { acessoNa } from "./unidades.js";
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
    for (const a of l) { const k = chave(a), x = m.get(k) ?? { chave: k, nome: nome(a), aulas: 0, ms: 0 }; x.aulas++; x.ms += a.ms; m.set(k, x); }
    return [...m.values()].sort((a, b) => b.aulas - a.aulas || b.ms - a.ms || a.nome.localeCompare(b.nome, "pt-BR")).map(({ ms, ...x }) => ({ ...x, minutos: Math.round(ms / 60_000) }));
  };
  const porDia = Array(7).fill(0);
  for (const a of l) porDia[diaDaData(a.data)]++;
  return {
    dias: n, de: primeiro, anunciantes: await lerExibicoes(banco, ator.academiaId, primeiro), aulas: l.length, minutos: Math.round(l.reduce((s, a) => s + a.ms, 0) / 60_000),
    professores: somar((a) => a.porId, (a) => a.por.nome), treinos: somar((a) => a.treinoId ?? a.nome, (a) => a.nome).slice(0, 10), porDia,
  };
}

// REL-10. `unidades` vem da sessão; o papel é conferido de novo aqui.
export async function lerTodas(banco, ator, dias, { agora = new Date() } = {}) {
  const l = [];
  for (const u of ator.unidades) {
    const a = await acessoNa(banco, ator.id, u.id);
    if (a?.papel === "GESTAO" && a.situacao === "ATIVA") l.push({ id: u.id, nome: u.nome, ...await lerRelatorio(banco, a, dias, { agora }) });
  }
  const juntar = (campo, chave, soma) => {
    const m = new Map();
    for (const u of l) for (const x of u[campo]) {
      const y = m.get(chave(x)) ?? { nome: x.nome, onde: [], ...Object.fromEntries(soma.map((k) => [k, 0])) };
      for (const k of soma) y[k] += x[k];
      y.onde.push(u.nome); m.set(chave(x), y);
    }
    return [...m.values()].sort((a, b) => b[soma[0]] - a[soma[0]] || a.nome.localeCompare(b.nome, "pt-BR"));
  };
  const total = (k) => l.reduce((s, u) => s + u[k], 0);
  return {
    dias: l[0]?.dias ?? 30, de: l.map((u) => u.de).sort()[0], aulas: total("aulas"), minutos: total("minutos"),
    unidades: l.map(({ id, nome, aulas, minutos, anunciantes }) => ({ id, nome, aulas, minutos, vezes: anunciantes.reduce((s, x) => s + x.vezes, 0) })),
    professores: juntar("professores", (x) => x.chave, ["aulas", "minutos"]), anunciantes: juntar("anunciantes", (x) => x.nome.toLowerCase(), ["vezes", "segundos"]),
  };
}
