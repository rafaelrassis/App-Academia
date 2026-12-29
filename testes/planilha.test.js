import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { abrirCsv } from "../lib/planilha.js";
import { erroArquivo, lerLinhas, lerMeses, lerPaginas } from "../lib/pdf.js";
import { limparBlocos } from "../lib/treino.js";

const HOJE = "2026-12-29";
const arquivo = (nome, dados) => new File([dados], nome);
const abre = (nome) => arquivo(nome.split("/").at(-1), readFileSync(new URL(nome, import.meta.url)));
const ler = async (a) => { const p = await lerPaginas(a, undefined, HOJE); return p.erro ? p : lerMeses(p.linhas, HOJE); };
const ficha = (t) => t.blocos.map((b) => [b.nome, ...b.exercicios.map((x) => `${x.nome} | ${x.prescricao}`)]);

test("PDF-26: uma linha por exercício, com data, célula juntada, carga e texto livre", async () => {
  const r = await ler(abre("planilhas/datas.xlsx"));
  assert.deepEqual(r.treinos.map((t) => [t.data, t.titulo]), [["2027-01-04", "Pernas"], ["2027-01-05", "Costas"]]);
  assert.deepEqual(ficha(r.treinos[0]), [["Bloco 1", "Agachamento | 4 x 8-12 · 60 kg · 90s", "Prancha | 3 x até a falha"]]);
  assert.deepEqual(ficha(r.treinos[1]), [["Bloco 1", "Remada | 4 x 8 a 10 · moderada · 1 min", "Alongar bem | "]]);
  assert.match(r.treinos[0].texto, /Agachamento: 4 x 8-12/);
  assert.ok(r.treinos.every((t) => limparBlocos(t.blocos)));
});

test("PDF-26: um grupo de colunas por dia, lado a lado", async () => {
  const r = await ler(abre("planilhas/lado.xlsx"));
  assert.deepEqual([r.tipo, r.treinos.map((t) => t.dia)], ["semana", [0, 1]]);
  assert.deepEqual(r.treinos.map(ficha), [[["Bloco 1", "Supino | 4 x 10", "Tríceps | 3 x 12"]], [["Bloco 1", "Leg press | 3 x 12", "Panturrilha | 5 x 20", "Afundo | 3 x 8"]]]);
});

test("PDF-27: uma folha por treino, com blocos no meio", async () => {
  const r = await ler(abre("planilhas/folhas.xlsx"));
  assert.deepEqual([r.tipo, r.treinos.map((t) => t.titulo)], ["ordem", ["Peito", "Costas"]]);
  assert.deepEqual(ficha(r.treinos[1]), [["AQUECIMENTO", "Corrida leve | 5 min"], ["Força", "Costas na máquina | 4 x 10"]]);
});

test("PDF-20 e 25: o exemplo em Excel é igual ao mês do exemplo em PDF", async () => {
  const r = await ler(abre("../public/sistema/exemplo/exemplo-treinos.xlsx"));
  assert.deepEqual([r.tipo, r.treinos.length, r.vazios, r.treinos[0].titulo, r.treinos.at(-1).semana], ["semana", 12, 0, "Pernas", 4]);
  assert.deepEqual(ficha(r.treinos[0]).map((b) => b.length), [3, 3, 3]);
  assert.deepEqual(r.treinos[0].blocos[2].formato, "AMRAP");
});

test("PDF-25: CSV do Excel em português, com acento do Windows; e sem alto de colunas", async () => {
  const csv = Buffer.from('Dia;Exercício;Séries;Reps\r\nSegunda;Supino "reto";4;10\r\n;"Tríceps; polia";3;12\r\nTerça;Remada;4;8\r\n', "latin1");
  const r = await ler(arquivo("a.csv", csv));
  assert.deepEqual(r.treinos.map(ficha), [[["Bloco 1", 'Supino "reto" | 4 x 10', "Tríceps; polia | 3 x 12"]], [["Bloco 1", "Remada | 4 x 8"]]]);
  assert.deepEqual(abrirCsv(new TextEncoder().encode("a,b\n1,2"))[0].linhas, [["a", "b"], ["1", "2"]]);
  const colunas = await ler(arquivo("b.csv", "Segunda;Quarta\nSupino 4x10;Agachamento 4x12\nTríceps 3x12;Leg press 3x15"));
  assert.deepEqual(colunas.treinos.map((t) => [t.dia, t.blocos[0].exercicios.length]), [[0, 2], [2, 2]]);
  const { linhas } = await lerPaginas(arquivo("c.csv", "Exercício;Séries;Reps\nSupino;4;10"), undefined, HOJE);
  assert.deepEqual(ficha(lerLinhas(linhas)), [["Bloco 1", "Supino | 4 x 10"]]);
});

test("PDF-25: arquivo com defeito, vazio e o .xls antigo", async () => {
  assert.match((await ler(arquivo("a.xlsx", "isto não é uma planilha"))).erro, /não abriu/);
  assert.match((await ler(arquivo("a.csv", "\n\n;;\n"))).erro, /vazia/);
  assert.match(erroArquivo(arquivo("a.xls", "x")), /salve como .xlsx/);
});
