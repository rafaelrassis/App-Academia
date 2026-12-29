import { test } from "node:test";
import assert from "node:assert/strict";
import { cabecalho, datar, juntarQuebradas, lerTabela, semana, separarDias } from "../lib/meses.js";
import { diaDaData } from "../lib/horario.js";

const HOJE = "2026-12-29";
const c = (l) => { const r = cabecalho(l, HOJE); return r && [r.tipo, r.data ?? null, r.dia ?? null, r.resto]; };

test("PDF-12: reconhece os jeitos de escrever o dia", () => {
  assert.deepEqual(c("04/01/2027"), ["data", "2027-01-04", null, ""]);
  assert.deepEqual(c("Segunda-feira, 04/01 - Pernas"), ["data", "2027-01-04", 0, "Pernas"]);
  assert.deepEqual(c("SEG 04.01"), ["data", "2027-01-04", 0, ""]);
  assert.deepEqual(c("4/1 (segunda)"), null);
  assert.deepEqual(c("04/01 (segunda): Costas"), ["data", "2027-01-04", 0, "Costas"]);
  assert.deepEqual(c("Treino do dia 05/01: Peito e tríceps"), ["data", "2027-01-05", null, "Peito e tríceps"]);
  assert.deepEqual(c("5 de janeiro de 2027"), ["data", "2027-01-05", null, ""]);
  assert.deepEqual(c("Terça, 5 de março"), ["data", "2027-03-05", 1, ""]);
  assert.deepEqual(c("30/12"), ["data", "2026-12-30", null, ""]);
  assert.deepEqual(c("Sábado"), ["semana", null, 5, ""]);
  assert.deepEqual(c("Terça: Agachamento 4 x 10"), ["semana", null, 1, "Agachamento 4 x 10"]);
  assert.deepEqual(c("Treino A - Peito"), ["ordem", null, null, "Peito"]);
  assert.deepEqual(c("Dia 12"), ["ordem", null, null, ""]);
  for (const nao of ["1/2 agachamento 4 x 10", "Segunda volta mais forte", "Ter atenção à postura", "10 min corrida", "Quarta posição 3 x 10", "Domingada", "Treino de força", "31/02", "3 x 10", "Dia de descanso", "Treino aeróbico"]) assert.equal(c(nao), null, nao);
});

test("PDF-12: semanas", () => {
  assert.deepEqual(semana("Semana 3", HOJE), { inicio: null, numero: 3 });
  assert.deepEqual(semana("2ª SEMANA", HOJE), { inicio: null, numero: 2 });
  assert.deepEqual(semana("Semana de 04/01 a 10/01", HOJE), { inicio: "2027-01-04", numero: null });
  assert.deepEqual(semana("Semana 2 (11/01 a 17/01)", HOJE), { inicio: "2027-01-11", numero: 2 });
  assert.equal(semana("Semana pesada", HOJE), null);
});

const sep = (l) => separarDias(l, HOJE);
test("PDF-13: datas escritas, com 'Dia 4' dentro do mês e página repetida", () => {
  const r = sep(["Planejamento", "Segunda 04/01 - Pernas", "Agachamento 4 x 10", "Segunda 04/01 - Pernas", "Leg press 3 x 12", "Terça", "05/01", "Treino A", "Supino 4 x 8"]);
  assert.equal(r.tipo, "datas");
  assert.deepEqual(r.dias.map((d) => [d.data, d.titulo, d.linhas]), [["2027-01-04", "Pernas", ["Agachamento 4 x 10", "Leg press 3 x 12"]], ["2027-01-05", "", ["Treino A", "Supino 4 x 8"]]]);
  assert.deepEqual(sep(["Janeiro 2027", "Dia 4", "Supino 4 x 8", "Dia 6 - Costas", "Remada 4 x 8", "FEVEREIRO", "Dia 1", "Prancha 40 s"]).dias.map((d) => d.data), ["2027-01-04", "2027-01-06", "2027-02-01"]);
  assert.deepEqual(sep(["Semana de 04/01 a 10/01", "Segunda", "Supino 4 x 8", "Quarta", "Remada 4 x 8", "Semana de 11/01 a 17/01", "Segunda", "Prancha 40 s"]).dias.map((d) => d.data), ["2027-01-04", "2027-01-06", "2027-01-11"]);
});

test("PDF-14: dias da semana, com e sem 'Semana N', e repetição", () => {
  const l = ["Semana 1", "Segunda", "A 4 x 1", "Quinta", "B 4 x 1", "Semana 2", "Segunda", "C 4 x 1", "Quinta", "D 4 x 1"];
  const esperado = [["2027-01-04"], ["2027-01-07"], ["2027-01-11"], ["2027-01-14"]];
  assert.deepEqual(datar(sep(l), { inicio: "2027-01-04" }), esperado);
  assert.deepEqual(datar(sep(l.filter((x) => !x.startsWith("Semana"))), { inicio: "2027-01-04" }), esperado);
  // Começa no meio da semana: a segunda que já passou fica sem data.
  assert.deepEqual(datar(sep(l), { inicio: "2027-01-06" }), [[], ["2027-01-07"], ["2027-01-11"], ["2027-01-14"]]);
  assert.deepEqual(datar(sep(["Segunda", "A 4 x 1", "Sexta", "B 4 x 1"]), { inicio: "2027-01-04", ate: "2027-01-24" }), [["2027-01-04", "2027-01-11", "2027-01-18"], ["2027-01-08", "2027-01-15", "2027-01-22"]]);
});

test("PDF-15: Treino A, B e C giram pelos dias de treino até a data", () => {
  const r = sep(["Treino A", "Supino 4 x 8", "Treino B - Costas", "Remada 4 x 8", "Treino C", "Agachamento 4 x 8"]);
  assert.equal(r.tipo, "ordem");
  assert.deepEqual(datar(r, { inicio: "2027-01-08", treinaEm: [0, 2, 4] }), [["2027-01-08"], ["2027-01-11"], ["2027-01-13"]]);
  const d = datar(r, { inicio: "2027-01-04", ate: "2027-03-31", treinaEm: [0, 2, 4] });
  assert.equal(d.flat().length, 38);
  assert.equal(new Set(d.flat()).size, 38);
  assert.ok(d.flat().every((x) => [0, 2, 4].includes(diaDaData(x)) && x <= "2027-03-31"));
  assert.deepEqual(datar(r, { inicio: "2027-01-04", treinaEm: [] }).flat(), []);
});

test("PDF-16: prescrição quebrada em outra linha volta para o exercício", () => {
  assert.deepEqual(juntarQuebradas(["Força", "Supino reto", "4 x 10 · 90s", "Remada 4 x 8", "3 x 12", "Corrida", "10 min", "4 x 10 Leg press"]), ["Força", "Supino reto 4 x 10 · 90s", "Remada 4 x 8", "3 x 12", "Corrida 10 min", "4 x 10 Leg press"]);
});

test("PDF-16: tabela com um dia por coluna e as semanas ao lado", () => {
  const i = (str, x, y) => ({ str, x, y, w: str.length * 5, h: 10 });
  const topo = [i("Janeiro 2027", 200, 800), i("Segunda", 110, 780), i("Quarta", 260, 780), i("Sexta", 410, 780)];
  const corpo = (y, n, meio) => [i(`Semana ${n}`, 20, y - meio), i("Supino", 100, y), i(`${n} x 10`, 100, y - 12), i("Remada 3 x 8", 250, y), i("Prancha 40 s", 400, y - 12), i("Leg press 4 x 12", 100, y - 24)];
  for (const meio of [0, 12]) {
    const linhas = lerTabela([...topo, ...corpo(750, 1, meio), ...corpo(690, 2, meio)], HOJE);
    const r = sep(juntarQuebradas(linhas));
    assert.deepEqual(r.dias.map((d) => [d.semana, d.dia, d.linhas]), [1, 2].flatMap((n) => [[n, 0, [`Supino ${n} x 10`, "Leg press 4 x 12"]], [n, 2, ["Remada 3 x 8"]], [n, 4, ["Prancha 40 s"]]]));
  }
  assert.equal(lerTabela([i("Segunda 04/01", 20, 780), i("Supino", 20, 760), i("4 x 10", 200, 760)], HOJE), null);
  assert.equal(lerTabela([i("Treino A", 20, 780), i("04/01/2027", 300, 780)], HOJE), null);
});
