import { readFileSync } from "node:fs";
import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { banco, migrar, comGestao } from "./apoio.js";
import { LIMITE_LOGO } from "../lib/aparencia.js";
import { logoPorId, salvarLogo } from "../lib/servidor/casa.js";
import { mandarRecado, recadoAgora, tirarRecado } from "../lib/servidor/recado.js";
import { conectarTV, sinal } from "../lib/servidor/tvs.js";
import { intervalo, minutosDe, aSeguir, noMinuto } from "../lib/aula.js";
import { sugestoes } from "../lib/exercicios.js";

let g, prof, chave;
before(migrar);
after(() => banco.$disconnect());
const T0 = new Date("2026-12-28T13:00:00Z"), mais = (min) => new Date(T0.getTime() + min * 60_000);
beforeEach(async () => {
  g = await comGestao();
  prof = await banco.conta.create({ data: { nome: "Lucas Reis", email: "l@um.com", senhaHash: "x.y", academiaId: g.academiaId, situacao: "ATIVA" } });
  const s = await sinal(banco, {}, { agora: T0 });
  chave = s.chave;
  await conectarTV(banco, g, { codigo: s.codigo, nome: "Sala" }, { agora: T0 });
  await banco.academia.update({ where: { id: g.academiaId }, data: { recado: "Fixo" } });
});
const cara = async (agora) => { const { recado, naHora } = (await sinal(banco, { chave }, { agora })).cara; return [recado, naHora]; };

test("REC-01 a 04: o professor manda, vence sozinho e o fixo volta", async () => {
  for (const x of [{ texto: " ", dura: "15" }, { texto: "a".repeat(81), dura: "15" }, { texto: "Oi", dura: "9" }]) assert.ok((await mandarRecado(banco, prof, x, { agora: T0 })).erro);
  assert.ok((await mandarRecado(banco, prof, { texto: "Aula na sala 2", dura: "15" }, { agora: T0 })).ok);
  assert.deepEqual(await cara(mais(14)), ["Aula na sala 2", true]);
  assert.deepEqual(await cara(mais(15)), ["Fixo", undefined]);
  await mandarRecado(banco, g, { texto: "Dia todo", dura: "dia" }, { agora: T0 });
  const casa = () => banco.academia.findUnique({ where: { id: g.academiaId } });
  assert.deepEqual(recadoAgora(await casa(), T0), { texto: "Dia todo", por: "Helena Dias", ate: "até o fim do dia" });
  assert.equal((await casa()).recadoAte.toISOString(), "2026-12-29T03:00:00.000Z");
  await tirarRecado(banco, prof);
  assert.deepEqual([recadoAgora(await casa(), T0), await cara(T0)], [null, ["Fixo", undefined]]);
});

test("APA-11 e 12: só a gestão põe o logo, trocar muda o endereço", async () => {
  const png = (n = 120) => Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), Buffer.alloc(n)]).toString("base64");
  assert.ok((await salvarLogo(banco, prof, png())).erro);
  for (const x of ["", "PHN2Zz4=", png(LIMITE_LOGO), 3]) assert.ok((await salvarLogo(banco, g, x)).erro, String(x).slice(0, 9));
  const a = await salvarLogo(banco, g, png()), b = await salvarLogo(banco, g, png(130));
  assert.notEqual(a.id, b.id);
  assert.equal(await logoPorId(banco, a.id), null);
  assert.equal((await logoPorId(banco, b.id)).tipo, "image/png");
  const c = (await sinal(banco, { chave }, { agora: T0 })).cara;
  assert.deepEqual([c.logo, c.placa], [b.id, false]);
  await salvarLogo(banco, g, null);
  assert.equal((await sinal(banco, { chave }, { agora: T0 })).cara.logo, undefined);
});

test("AUL-24 e 25: EMOM de 1 minuto, Tabata de 20 e 10 segundos", () => {
  const v = (f, m, s) => { const i = intervalo(f, m, s * 1000); return [i.passo, i.resta, i.texto]; };
  assert.equal(intervalo("AMRAP", 10, 0), null);
  assert.deepEqual([0, 59.5, 60, 130].map((s) => v("EMOM", 12, s)), [[0, 60, "Minuto 1 de 12"], [0, 1, "Minuto 1 de 12"], [1, 60, "Minuto 2 de 12"], [2, 50, "Minuto 3 de 12"]]);
  assert.deepEqual([0, 19.1, 20, 29.5, 30].map((s) => v("Tabata", 4, s)), [[0, 20, "Força, série 1 de 8"], [0, 1, "Força, série 1 de 8"], [1, 10, "Descanso, série 1 de 8"], [1, 1, "Descanso, série 1 de 8"], [2, 20, "Força, série 2 de 8"]]);
  assert.equal(v("EMOM", null, 60)[2], "Minuto 2");
});

test("AUL-28: o exercício do minuto no EMOM, só quando o bloco numera; a TV faz a mesma conta", () => {
  const xs = (...n) => n.map((nome) => ({ nome })), vez = (l, s, f = "EMOM") => noMinuto(f, l, intervalo(f, 12, s * 1000)).flatMap((v, i) => (v ? [i] : []));
  const l = xs("MIN 1 - Corda", "MIN 2 - Prancha", "Abdominal", "Minuto 3 Remada");
  assert.deepEqual([0, 59, 60, 120, 180, 660].map((s) => vez(l, s)), [[0], [0], [1, 2], [3], [0], [3]]);
  assert.deepEqual(vez(xs("MIN 1 - 10 Burpees", "MIN 2 - REST"), 60), [1]);
  for (const sem of [xs("Corda", "Prancha"), xs("MIN 1 a 3 - Corda", "MIN 4 - Prancha"), xs("Mina terrestre", "Corda"), xs("MIN 1 - Corda")]) assert.deepEqual(vez(sem, 0), []);
  assert.deepEqual(vez(l, 0, "Tabata"), []);
  assert.deepEqual(noMinuto("EMOM", l, null), [false, false, false, false]);
  const fonte = readFileSync(new URL("../public/sistema/tv.js", import.meta.url), "utf8"), i = fonte.indexOf("function minutosDe"), daTV = Function(`${fonte.slice(i, fonte.indexOf("function relogio", i))}; return minutosDe;`)();
  for (const lista of [l, xs("MIN 1 a 3 - A", "MIN 4 - B"), xs("A", "MIN 2 - B")]) assert.deepEqual(daTV(lista), minutosDe(lista));
});

test("AUL-29: nos 10 segundos finais, o próximo exercício; a TV faz a mesma conta", () => {
  const l = [["MIN 1 - Corda", "50"], ["MIN 2: Prancha", ""], ["Abdominal", "10"], ["Minuto 3", ""]].map(([nome, prescricao]) => ({ nome, prescricao }));
  const fonte = readFileSync(new URL("../public/sistema/tv.js", import.meta.url), "utf8"), i = fonte.indexOf("function minutosDe"), daTV = Function(`${fonte.slice(i, fonte.indexOf("function relogio", i))}; return aSeguir;`)();
  const em = (s, min = 4, f = "EMOM", x = l) => { const a = [f, x, intervalo(f, min, s * 1000), min]; assert.equal(daTV(...a), aSeguir(...a)); return aSeguir(...a); };
  assert.deepEqual([0, 49.9, 50, 59.9, 60, 110, 170, 230].map((s) => em(s)), ["", "", "Prancha + Abdominal 10", "Prancha + Abdominal 10", "", "Minuto 3", "Corda 50", ""]);
  assert.equal(em(230, null), "Prancha + Abdominal 10"); // bloco livre não tem último minuto
  assert.deepEqual([em(50, 4, "Tabata"), em(50, 4, "EMOM", l.slice(2, 3)), aSeguir("EMOM", l, null, 4)], ["", "", ""]);
});

test("TRE-24 sugestões: os da academia primeiro, sem repetir", () => {
  const l = sugestoes(["burpee", "Exercício da casa"]);
  assert.deepEqual(l.slice(0, 2), ["burpee", "Exercício da casa"]);
  assert.equal(l.filter((x) => /^burpee$/i.test(x)).length, 1);
  assert.ok(l.includes("Supino com barra"));
});
