import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { banco, migrar, comGestao } from "./apoio.js";
import { erroArquivo, lerLinhas } from "../lib/pdf.js";
import { conferirPdf, criarTreino, lerTreino } from "../lib/servidor/treinos.js";
import { limparBlocos, problema } from "../lib/treino.js";

before(migrar);
after(() => banco.$disconnect());

const LINHAS = ["Treino da semana · Pernas", "Bicicleta leve 5 min", "Força - 4 séries", "Agachamento com barra 4 x 8 90s", "4 x 10 Leg press", "Beba água", "Finalizador - AMRAP 10", "Prancha 40 s", "Alongamento"];

test("PDF-03 a 05 e critérios 1 e 2: blocos, formato, minutos e prescrição", () => {
  const { nome, blocos } = lerLinhas(LINHAS);
  assert.equal(nome, "Treino da semana · Pernas");
  assert.deepEqual(blocos.map((b) => [b.nome, b.formato, b.minutos]), [["Bloco 1", "Séries", null], ["Força", "Séries", null], ["Finalizador", "AMRAP", 10]]);
  assert.deepEqual(blocos[1].exercicios.map((x) => [x.nome, x.prescricao]), [["Agachamento com barra", "4 x 8 90s"], ["Leg press", "4 x 10"]]);
  assert.equal(problema({ nome, blocos }), null);
});

test("PDF-08, PDF-09 e critério 3: cada erro tem mensagem própria", () => {
  assert.match(erroArquivo(null), /Escolha/);
  assert.match(erroArquivo({ name: "a.png", type: "image/png", size: 9 }), /precisa ser um PDF/);
  assert.match(erroArquivo({ name: "a.pdf", type: "", size: 11 * 1024 * 1024 }), /10 MB/);
  assert.equal(erroArquivo({ name: "A.PDF", type: "", size: 9 }), null);
  assert.match(lerLinhas([]).erro, /Não há texto/);
  assert.match(lerLinhas(["Só um título", "sem nada"]).erro, /Nenhum exercício/);
});

test("o leitor publicado é o da versão instalada do pdfjs-dist", () => {
  const le = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
  assert.ok(le("../public/sistema/pdf.worker.min.mjs") === le("../node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs"));
});

test("PDF muito grande cabe nos limites do treino", () => {
  const { blocos } = lerLinhas(["Título", ...Array.from({ length: 40 }, (_, i) => [`Bloco ${i} - 999 min`, ...Array(50).fill("Exercício " + "x".repeat(200) + " 4 x 10")]).flat()]);
  assert.ok(limparBlocos(blocos));
});

test("PDF-06 e 07: nasce com o texto para conferir, e 'Já conferi' apaga", async () => {
  const gestao = await comGestao();
  const { nome, blocos, texto } = lerLinhas(LINHAS);
  const { id } = await criarTreino(banco, gestao, { nome, pdf: { arquivo: "pernas.pdf", blocos, texto } });
  const t = await lerTreino(banco, gestao, id);
  assert.equal(t.pdfResumo, "3 blocos e 4 exercícios lidos de pernas.pdf");
  assert.match(t.pdfTexto, /Beba água/);
  await conferirPdf(banco, { ...gestao, academiaId: "outra" }, { id });
  assert.ok((await lerTreino(banco, gestao, id)).pdfTexto);
  await conferirPdf(banco, gestao, { id });
  const d = await lerTreino(banco, gestao, id);
  assert.deepEqual([d.pdfResumo, d.pdfTexto, d.versao], [null, null, t.versao]);
  assert.match((await criarTreino(banco, gestao, { nome, pdf: { blocos: [{ id: 1 }], texto } })).erro, /formato/);
});
