import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { banco, comGestao, limpar, migrar } from "./apoio.js";
import { lerMes, moverDia, nomeNaData, porNoDia, tirarDoDia } from "../lib/servidor/calendario.js";
import { importarMeses } from "../lib/servidor/meses.js";
import { agendarTreino } from "../lib/servidor/programacao.js";
import { criarTreino, lerTreino, salvarTreino } from "../lib/servidor/treinos.js";
import { mostrandoNaAcademia } from "../lib/servidor/noar.js";
import { estadoTreino } from "../lib/treino.js";

let g, prof, tv, A, B;
const T0 = new Date("2027-01-02T13:00:00Z"), em = { agora: T0 };
const SEG = "2027-01-04", TER = "2027-01-05", QUA = "2027-01-06";
const as10 = (d) => new Date(`${d}T13:00:00Z`);
const item = (nome, data) => ({ nome, texto: "x", datas: [data], blocos: [{ id: "b", nome: "Força", formato: "Séries", minutos: null, exercicios: [{ id: "e", nome: "Supino", prescricao: "4 x 8" }] }] });
const naTV = async (d) => (await mostrandoNaAcademia(banco, g.academiaId, as10(d)))[0].nome;
const no = async (d) => (await lerMes(banco, prof, "2027-01")).find((x) => x.data === d).treinos.map((t) => t.nome);
before(migrar);
beforeEach(async () => {
  await comGestao();
  g = await banco.conta.findFirst();
  prof = await banco.conta.create({ data: { academiaId: g.academiaId, nome: "Lucas", email: "l@um.com", senhaHash: "x", situacao: "ATIVA" } });
  tv = await banco.tV.create({ data: { academiaId: g.academiaId, nome: "Sala 1", chaveHash: "k", vistaEm: T0 } });
});
after(async () => { await limpar(); await banco.$disconnect(); });
const importa = async (comTV) => {
  await importarMeses(banco, g, { arquivo: "a.pdf", itens: [item("Pernas · 04/01", SEG), item("Costas · 05/01", TER)], ...(comTV && { tvs: [tv.id], ini: "06:00", fim: "22:00" }) }, em);
  [A, B] = await Promise.all(["Pernas", "Costas"].map((n) => banco.treino.findFirst({ where: { nome: { startsWith: n } } })));
};

test("CAL-01: o mês vem em semanas inteiras, com a TV e o horário", async () => {
  await importa(true);
  const m = await lerMes(banco, prof, "2027-01");
  assert.deepEqual([m[0].data, m.at(-1).data, m.length], ["2026-12-28", "2027-01-31", 35]);
  assert.deepEqual(m.find((d) => d.data === SEG).treinos, [{ id: A.id, nome: "Pernas · 04/01", conferir: true, tvs: ["Sala 1, 06:00 às 22:00"] }]);
  assert.deepEqual(m.filter((d) => d.fora).map((d) => d.data), ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31"]);
});

test("CAL-04, 07 e critério 1: o horário da TV e a data no nome vão junto", async () => {
  await importa(true);
  const t = await lerTreino(banco, g, A.id);
  t.blocos[0].exercicios[0].nome = "Leg press"; // mudança não enviada
  await salvarTreino(banco, g, t, em);
  assert.ok((await moverDia(banco, g, { treino: A.id, de: SEG, para: QUA }, em)).ok);
  assert.notEqual(await naTV(SEG), "Pernas · 04/01");
  assert.equal(await naTV(QUA), "Pernas · 06/01");
  const d = await lerTreino(banco, g, A.id);
  assert.deepEqual([d.nome, d.envioAtual.blocos[0].exercicios[0].nome, estadoTreino(d)], ["Pernas · 06/01", "Supino", "Mudanças não enviadas"]);
  assert.equal(nomeNaData("Desafio 04/01", SEG, TER), "Desafio 04/01");
});

test("CAL-03 e critério 2: dia ocupado pergunta, troca ou junta", async () => {
  await importa(true);
  const pede = (modo) => moverDia(banco, g, { treino: A.id, de: SEG, para: TER, modo }, em);
  assert.deepEqual(await pede(), { ocupado: ["Costas · 05/01"] });
  assert.match((await pede("juntar")).erro, /Sala 1 já tem um horário/); // mesma TV, mesma hora
  assert.deepEqual([await no(SEG), await naTV(SEG)], [["Pernas · 04/01"], "Pernas · 04/01"]);
  assert.deepEqual((await pede("trocar")).trocou, ["Costas · 04/01"]);
  assert.deepEqual([await no(SEG), await no(TER), await naTV(SEG), await naTV(TER)], [["Costas · 04/01"], ["Pernas · 05/01"], "Costas · 04/01", "Pernas · 05/01"]);
});

test("CAL-05: na programação das TVs, só a gestão muda; fora dela, o professor também", async () => {
  await importa(true);
  assert.match((await moverDia(banco, prof, { treino: A.id, de: SEG, para: QUA }, em)).erro, /gestão/);
  assert.match((await tirarDoDia(banco, prof, { treino: A.id, data: SEG }, em)).erro, /gestão/);
  await banco.horario.deleteMany();
  assert.ok((await moverDia(banco, prof, { treino: A.id, de: SEG, para: TER, modo: "juntar" }, em)).ok);
  assert.equal((await no(TER)).length, 2);
});

test("CAL-02 e 06: recusas, pôr e tirar", async () => {
  await importa(true);
  const erros = [[{ para: "2027-01-01" }, /já passou/], [{ para: "" }, /Escolha a data/], [{ para: SEG }, /já está/], [{ para: "2030-01-01" }, /2 anos/], [{ de: "2026-12-30", para: QUA }, /já passou/], [{ de: QUA, para: TER }, /não está mais/]];
  for (const [m, erro] of erros) assert.match((await moverDia(banco, g, { treino: A.id, de: SEG, ...m }, em)).erro, erro);
  assert.match((await tirarDoDia(banco, g, { treino: A.id, data: SEG }, { agora: as10(TER) })).erro, /já passou/);
  const outra = await banco.academia.create({ data: { nome: "Outra" } }), de = { ...g, academiaId: outra.id };
  assert.match((await moverDia(banco, de, { treino: A.id, de: SEG, para: QUA }, em)).erro, /não está mais/);
  assert.match((await tirarDoDia(banco, de, { treino: A.id, data: SEG }, em)).erro, /não está mais/);
  assert.ok((await porNoDia(banco, de, { treino: A.id, data: QUA }, em)).erro);
  assert.ok((await tirarDoDia(banco, g, { treino: A.id, data: SEG }, em)).ok);
  assert.deepEqual(await no(SEG), []);
  assert.equal(await banco.horario.count({ where: { data: SEG } }), 0);
  assert.ok(await banco.treino.findUnique({ where: { id: A.id } }));
  assert.ok((await porNoDia(banco, prof, { treino: A.id, data: QUA }, em)).ok);
  assert.match((await porNoDia(banco, prof, { treino: A.id, data: QUA }, em)).erro, /já está/);
  assert.equal((await no(QUA)).length, 1);
});

test("CAL-08: agendar para uma data aparece no calendário", async () => {
  await importa(false);
  const { id } = await criarTreino(banco, g, { nome: "Feriado", copiaDe: A.id });
  const { versao } = await banco.treino.findUnique({ where: { id } });
  const r = await agendarTreino(banco, g, { id, versao, tvs: [tv.id], quando: "data", data: QUA, ini: "08:00", fim: "09:00" }, em);
  assert.ok(r.ok, JSON.stringify(r));
  assert.deepEqual((await lerMes(banco, prof, "2027-01")).find((d) => d.data === QUA).treinos.map((t) => [t.nome, t.tvs]), [["Feriado", ["Sala 1, 08:00 às 09:00"]]]);
});
