import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { banco, comGestao, limpar, migrar } from "./apoio.js";
import { desfazerImportacao, diasOcupados, filaDeConferir, importarMeses, lerParaRepetir, listarImportacoes, proximoDia, treinosDoDia } from "../lib/servidor/meses.js";
import { hojeNasTVs } from "../lib/servidor/programacao.js";
import { arquivarTreino, conferirPdf, listarTreinos } from "../lib/servidor/treinos.js";
import { mostrandoNaAcademia } from "../lib/servidor/noar.js";
import { estadoTreino } from "../lib/treino.js";
import { repetirEm } from "../lib/meses.js";

let g, prof, tv;
const T0 = new Date("2027-01-02T13:00:00Z"), SEG = new Date("2027-01-04T13:00:00Z"); // 10h
const item = (nome, ...datas) => ({ nome, texto: "original", datas, blocos: [{ id: "b", nome: "Força", formato: "Séries", minutos: null, exercicios: [{ id: "e", nome: "Supino", prescricao: "4 x 8" }] }] });
const ITENS = [item("A", "2027-01-04", "2027-01-08"), item("B", "2027-01-05")];
const base = { arquivo: "janeiro.pdf", modalidade: "Musculação", itens: ITENS };
before(migrar);
beforeEach(async () => {
  await comGestao();
  g = await banco.conta.findFirst();
  prof = await banco.conta.create({ data: { academiaId: g.academiaId, nome: "Lucas", email: "l@um.com", senhaHash: "x", situacao: "ATIVA" } });
  tv = await banco.tV.create({ data: { academiaId: g.academiaId, nome: "Sala 1", chaveHash: "k", vistaEm: T0 } });
});
test("ENV-22: importar meses já com um bloco por vez, só em treino com mais de um bloco", async () => {
  const a = item("A", "2027-01-04"), itens = [{ ...a, blocos: [...a.blocos, { ...a.blocos[0], id: "c", nome: "Final" }] }, ITENS[1]];
  assert.ok((await importarMeses(banco, g, { ...base, itens, tvs: [tv.id], umBloco: true, ini: "06:00", fim: "22:00" }, { agora: T0 })).ok);
  assert.deepEqual((await banco.envio.findMany({ orderBy: { nome: "asc" } })).map((e) => [e.nome, e.umBloco]), [["A", true], ["B", false]]);
});
after(async () => { await limpar(); await banco.$disconnect(); });

test("PDF-17: o professor importa e cada treino aparece no seu dia, sem depender de TV", async () => {
  const r = await importarMeses(banco, prof, base, { agora: T0 });
  assert.deepEqual([r.ok, r.treinos, r.dias, r.ocupados], [true, 2, 3, []]);
  assert.deepEqual((await treinosDoDia(banco, prof, "2027-01-08")).map((t) => [t.nome, t.pdfResumo]), [["A", "1 bloco e 1 exercício lido de janeiro.pdf"]]);
  assert.deepEqual(await treinosDoDia(banco, prof, "2027-01-06"), []);
  const p = await proximoDia(banco, prof, "2027-01-05");
  assert.deepEqual([p.data, p.treinos.map((t) => t.nome)], ["2027-01-08", ["A"]]);
  assert.equal(await proximoDia(banco, prof, "2027-01-08"), null);
  assert.deepEqual(Object.keys(await diasOcupados(banco, prof, "2027-01-05")).sort(), ["2027-01-05", "2027-01-08"]);
  assert.ok((await listarTreinos(banco, prof)).every((t) => estadoTreino(t) === "Rascunho" && t.modalidade === "Musculação"));
  assert.match((await importarMeses(banco, prof, { ...base, tvs: [tv.id], ini: "06:00", fim: "22:00" }, { agora: T0 })).erro, /gestão/);
  assert.equal(await banco.treino.count(), 2);
});

test("PDF-32: treino de data que já passou entra sem dia, só quando a pessoa pede", async () => {
  assert.match((await importarMeses(banco, prof, { ...base, itens: [item("Velho")] }, { agora: T0 })).erro, /Escolha a data/);
  const r = await importarMeses(banco, prof, { ...base, itens: [{ ...item("Velho"), semDia: true }, ITENS[1]] }, { agora: T0 });
  assert.deepEqual([r.treinos, r.dias, await banco.treino.count(), await banco.diaDeTreino.count()], [2, 1, 2, 1]);
});

test("PDF-18: a gestão programa as TVs, e horário que já existe na data fica", async () => {
  const velho = await banco.horario.create({ data: { tvId: tv.id, data: "2027-01-05", ini: 600, fim: 660 } });
  const r = await importarMeses(banco, g, { ...base, tvs: [tv.id], ini: "06:00", fim: "22:00" }, { agora: T0 });
  assert.deepEqual(r.ocupados, [{ tv: "Sala 1", data: "2027-01-05" }]);
  assert.ok(await banco.horario.findUnique({ where: { id: velho.id } }));
  const [v] = await mostrandoNaAcademia(banco, g.academiaId, SEG);
  assert.deepEqual([v.nome, v.motivo], ["A", "Só hoje, 06:00 às 22:00"]);
  assert.equal((await hojeNasTVs(banco, prof, { agora: SEG }))[0].nome, "A");
  assert.ok((await listarTreinos(banco, g)).every((t) => estadoTreino(t) === "Fora da TV"));
});

test("PDF-19: desfazer arquiva tudo e tira das TVs; professor só o que é dele", async () => {
  const deles = await importarMeses(banco, g, { ...base, tvs: [tv.id], ini: "06:00", fim: "22:00" }, { agora: T0 });
  assert.match((await desfazerImportacao(banco, prof, deles)).erro, /Só quem importou/);
  const outro = await banco.academia.create({ data: { nome: "Outra" } });
  assert.match((await desfazerImportacao(banco, { ...g, academiaId: outro.id }, deles)).erro, /já foi desfeita/);
  await arquivarTreino(banco, g, { id: "x" });
  assert.deepEqual(await desfazerImportacao(banco, g, deles, { agora: T0 }), { ok: true, treinos: 2 });
  assert.equal(await banco.horario.count() + await banco.diaDeTreino.count(), 0);
  assert.deepEqual(await listarImportacoes(banco, g), []);
  const meu = await importarMeses(banco, prof, base, { agora: T0 });
  assert.equal((await listarImportacoes(banco, prof))[0].treinos, 2);
  assert.ok((await desfazerImportacao(banco, prof, meu)).ok);
});

test("PDF-11: recusas não deixam nada pela metade", async () => {
  const casos = [[{ itens: [] }, /pelo menos um/], [{ itens: [item("A", "2027-01-01")] }, /já passou/], [{ itens: [item("A")] }, /data de A/], [{ itens: [item("", "2027-01-04")] }, /nome/], [{ itens: [item("A", "4/1")] }, /formato/], [{ itens: Array(201).fill(ITENS[0]) }, /200/], [{ tvs: [tv.id], ini: "22:00", fim: "06:00" }, /início e fim/], [{ tvs: ["x"], ini: "06:00", fim: "22:00" }, /TV/]];
  for (const [m, erro] of casos) assert.match((await importarMeses(banco, g, { ...base, ...m }, { agora: T0 })).erro, erro);
  assert.equal(await banco.treino.count() + await banco.importacao.count(), 0);
});

test("200 treinos em duas TVs cabem em uma importação", async () => {
  const d = (n) => new Date(Date.UTC(2027, 0, 4 + n)).toISOString().slice(0, 10);
  const t = Date.now();
  const r = await importarMeses(banco, g, { ...base, itens: Array.from({ length: 200 }, (_, n) => item(`T${n}`, d(n))), tvs: [tv.id], ini: "06:00", fim: "22:00" }, { agora: T0 });
  assert.equal(r.dias, 200);
  assert.ok(Date.now() - t < 4000);
});

test("PDF-33: usar de novo leva cada treino ao mesmo dia da semana", async () => {
  const itens = [{ ...item("Quarta, 16/12"), semDia: true, era: ["2026-12-16"] }, item("Pernas · 04/01", "2027-01-04"), item("Solto", "2027-01-05", "2027-01-07")];
  const { id } = await importarMeses(banco, prof, { ...base, itens }, { agora: T0 });
  await banco.treino.updateMany({ where: { nome: "Solto" }, data: { pdfResumo: null, pdfTexto: null } });
  await banco.diaDeTreino.deleteMany({ where: { treino: { nome: "Pernas · 04/01" } } }); // o calendário mudou, vale o arquivo
  const ve = async () => (await lerParaRepetir(banco, prof, id)).treinos.map((t) => [t.titulo, t.datas, t.conferido]);
  const certo = [["", ["2026-12-16"], false], ["Pernas", ["2027-01-04"], false], ["Solto", ["2027-01-05", "2027-01-07"], true]];
  assert.deepEqual(await ve(), certo);
  // Importação antiga, sem as datas guardadas: vale o dia marcado ou o nome.
  await banco.treino.updateMany({ data: { diasNoArquivo: [] } });
  assert.deepEqual(await ve(), certo);
  const r = await lerParaRepetir(banco, prof, id);
  assert.equal(r.modalidade, "Musculação");
  assert.deepEqual(repetirEm(r.treinos, "2027-02-01"), [["2027-02-03"], ["2027-02-22"], ["2027-02-23", "2027-02-25"]]);
  assert.deepEqual(repetirEm(r.treinos, "2027-02-04"), [[], ["2027-02-22"], ["2027-02-23", "2027-02-25"]]);
  await importarMeses(banco, prof, { ...base, itens: [{ ...item("Novo", "2027-02-23"), conferido: true }] }, { agora: T0 });
  assert.equal((await banco.treino.findFirst({ where: { nome: "Novo" } })).pdfResumo, null);
  assert.equal(await lerParaRepetir(banco, { ...prof, academiaId: "outra" }, id), null);
  await desfazerImportacao(banco, prof, { id }, { agora: T0 });
  assert.equal(await lerParaRepetir(banco, prof, id), null);
});

test("PDF-34: a fila começa no dia mais próximo e perde quem foi conferido", async () => {
  await importarMeses(banco, prof, { ...base, itens: [item("Depois", "2027-01-08"), item("Antes", "2027-01-04"), { ...item("Solto"), semDia: true }, { ...item("Visto", "2027-01-05"), conferido: true }] }, { agora: T0 });
  const fila = async (hoje) => (await filaDeConferir(banco, prof, hoje)).map((t) => [t.nome, t.data]);
  assert.deepEqual(await fila("2027-01-02"), [["Antes", "2027-01-04"], ["Depois", "2027-01-08"], ["Solto", null]]);
  assert.deepEqual(await fila("2027-01-05"), [["Depois", "2027-01-08"], ["Antes", null], ["Solto", null]], "o que passou vai para o fim");
  await conferirPdf(banco, prof, { id: (await filaDeConferir(banco, prof, "2027-01-02"))[0].id });
  assert.deepEqual((await fila("2027-01-02")).map(([n]) => n), ["Depois", "Solto"]);
  assert.deepEqual(await filaDeConferir(banco, { ...prof, academiaId: "outra" }, "2027-01-02"), []);
});
