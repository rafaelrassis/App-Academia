import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { banco, comGestao, limpar, migrar } from "./apoio.js";
import { abrirNoFeriado, desmarcarFeriado, feriadoPerto, lerMes, marcarFeriado, moverDia, nomeNaData, porNoDia, tirarDoDia } from "../lib/servidor/calendario.js";
import { feriadosDe } from "../lib/feriados.js";
import { pularDias } from "../lib/meses.js";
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

const SEG11 = "2027-01-11", dia = (n) => `2027-01-${String(n).padStart(2, "0")}`;
// Duas semanas de segunda a sexta, a partir de 04/01, mais um sábado especial em 09/01.
const mesCheio = async (comTV) => {
  const uteis = [4, 5, 6, 7, 8, 11, 12, 13, 14, 15].map(dia);
  await importarMeses(banco, g, { arquivo: "a.pdf", itens: [...uteis.map((d, i) => item(`T${i} · ${d.slice(8)}/01`, d)), item("Especial · 09/01", dia(9))], ...(comTV && { tvs: [tv.id], ini: "06:00", fim: "22:00" }) }, em);
};
const mapa = async () => Object.fromEntries((await lerMes(banco, prof, "2027-01")).filter((d) => d.treinos.length).map((d) => [Number(d.data.slice(8)), d.treinos.map((t) => t.nome).join()]));

test("CAL-09, 10 e critério 3: feriado empurra os seguintes, sem fim de semana, com as TVs", async () => {
  await mesCheio(true);
  const antes = await mapa();
  assert.deepEqual((await marcarFeriado(banco, g, { data: SEG }, em)).previsto, { treinos: 10, volta: TER, ate: dia(18) });
  assert.deepEqual(await mapa(), antes); // só mostrou
  assert.ok((await marcarFeriado(banco, g, { data: SEG, certo: true }, em)).ok);
  assert.deepEqual(await mapa(), { 5: "T0 · 05/01", 6: "T1 · 06/01", 7: "T2 · 07/01", 8: "T3 · 08/01", 9: "Especial · 09/01", 11: "T4 · 11/01", 12: "T5 · 12/01", 13: "T6 · 13/01", 14: "T7 · 14/01", 15: "T8 · 15/01", 18: "T9 · 18/01" });
  assert.notEqual(await naTV(SEG), "T0 · 04/01");
  assert.deepEqual([await naTV(TER), await naTV(dia(18))], ["T0 · 05/01", "T9 · 18/01"]);
  // Outro feriado: o primeiro continua vazio.
  assert.ok((await marcarFeriado(banco, g, { data: SEG11, certo: true }, em)).ok);
  assert.deepEqual([(await mapa())[4], (await mapa())[11], (await mapa())[12], (await mapa())[19]], [undefined, undefined, "T4 · 12/01", "T9 · 19/01"]);
  assert.match((await marcarFeriado(banco, g, { data: SEG11 }, em)).erro, /já está marcado/);
});

test("CAL-11: desmarcar traz tudo de volta, e recusa se alguém mudou depois", async () => {
  await mesCheio(true);
  const antes = await mapa();
  await marcarFeriado(banco, g, { data: SEG, certo: true }, em);
  assert.equal((await lerMes(banco, prof, "2027-01")).find((d) => d.data === SEG).feriado, true);
  assert.deepEqual(await desmarcarFeriado(banco, g, { data: SEG, trazer: true }, em), { ok: true, desmarcou: SEG, treinos: 10 });
  assert.deepEqual(await mapa(), antes);
  assert.equal(await naTV(dia(15)), "T9 · 15/01");
  await marcarFeriado(banco, g, { data: SEG, certo: true }, em);
  const t = await banco.treino.findFirst({ where: { nome: "T3 · 08/01" } });
  await tirarDoDia(banco, g, { treino: t.id, data: dia(8) }, em);
  assert.match((await desmarcarFeriado(banco, g, { data: SEG, trazer: true }, em)).erro, /mudou depois/);
  assert.ok((await desmarcarFeriado(banco, g, { data: SEG }, em)).ok);
  assert.equal((await mapa())[5], "T0 · 05/01");
});

test("CAL-09: treino repetido em vários dias, dia vazio, conflito na TV e permissão", async () => {
  await importarMeses(banco, g, { arquivo: "a.pdf", itens: [{ ...item("A", SEG), datas: [SEG, TER, QUA] }, { ...item("B", SEG), datas: [dia(7)] }] }, em);
  assert.match((await marcarFeriado(banco, prof, { data: SEG, certo: true }, em)).erro, /gestão/);
  assert.match((await marcarFeriado(banco, g, { data: "2027-01-01" }, em)).erro, /já passou/);
  assert.equal((await marcarFeriado(banco, g, { data: dia(20) }, em)).previsto.treinos, 0);
  assert.ok((await marcarFeriado(banco, g, { data: SEG, certo: true }, em)).ok);
  assert.deepEqual(await mapa(), { 5: "A", 6: "A", 7: "A", 11: "B" }); // 04/01 é feriado; a sexta não é dia de treino aqui
  const b = await banco.treino.findFirst({ where: { nome: "B" } });
  await banco.horario.createMany({ data: [{ tvId: tv.id, data: dia(11), ini: 480, fim: 540, treinoId: b.id }, { tvId: tv.id, data: dia(12), ini: 480, fim: 540, propaganda: true }] });
  assert.match((await marcarFeriado(banco, g, { data: dia(11), certo: true }, em)).erro, /Sala 1 já tem um horário/);
  assert.equal((await mapa())[11], "B");
  const outra = await banco.academia.create({ data: { nome: "Outra" } });
  assert.match((await desmarcarFeriado(banco, { ...g, academiaId: outra.id }, { data: SEG }, em)).erro, /não está mais/);
});

test("CAL-12: os feriados de 2026 e 2027 batem com a lista oficial", async () => {
  const de = (ano) => feriadosDe(ano).map((f) => `${f.data.slice(5)}${f.facultativo ? "*" : ""}`).join(" ");
  assert.equal(de(2026), "01-01 02-16* 02-17* 04-03 04-21 05-01 06-04* 09-07 10-12 11-02 11-15 11-20 12-25");
  assert.equal(de(2027), "01-01 02-08* 02-09* 03-26 04-21 05-01 05-27* 09-07 10-12 11-02 11-15 11-20 12-25");
  const mes = await lerMes(banco, prof, "2027-04");
  assert.equal(mes.find((d) => d.data === "2027-04-21").nacional.nome, "Tiradentes");
  assert.equal(mes.find((d) => d.data === "2027-04-21").feriado, false);
});

test("PDF-36: pular empurra até haver um dia vazio, sem cair no fim de semana", () => {
  const s = (...l) => l.map((d) => [`2027-04-${d}`]), pula = (l, ...dias) => pularDias(l, new Set(dias.map((d) => `2027-04-${d}`)));
  assert.deepEqual(pula(s(19, 20, 21, 22, 23, 26), 21), s(19, 20, 22, 23, 26, 27));
  assert.deepEqual(pula(s(19, 21, 23, 28), 21), s(19, 23, 26, 28)); // seg, qua e sex: segunda 26 estava vazia
  assert.deepEqual(pula([["2027-04-21", "2027-04-22"], ["2027-04-21"]], 21), [["2027-04-22", "2027-04-28"], ["2027-04-22"]]);
  assert.deepEqual(pula(s(21), 21), s(28));
  assert.deepEqual(pula(s(19, 20), 21), s(19, 20));
});

test("CAL-13: avisa só a gestão, a uma semana, até marcar ou dizer que abre", async () => {
  const perto = async (d, ator = g) => (await feriadoPerto(banco, ator, d))?.data ?? null;
  assert.equal(await perto("2027-04-13"), null);
  assert.equal(await perto("2027-04-14"), "2027-04-21");
  assert.equal(await perto("2027-04-14", prof), null);
  assert.match((await abrirNoFeriado(banco, prof, { data: "2027-04-21" }, em)).erro, /gestão/);
  assert.match((await abrirNoFeriado(banco, g, { data: "2027-04-22" }, em)).erro, /nacional/);
  assert.ok((await abrirNoFeriado(banco, g, { data: "2027-04-21" }, em)).ok);
  assert.equal(await perto("2027-04-14"), null);
  assert.equal(await perto("2027-02-05"), "2027-02-08");
  assert.ok((await marcarFeriado(banco, g, { data: "2027-02-08", certo: true }, em)).ok);
  assert.equal(await perto("2027-02-05"), "2027-02-09");
});
