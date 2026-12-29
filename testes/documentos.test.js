import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { banco, comGestao, limpar, migrar } from "./apoio.js";
import { baixarDocumento, contarDocumentos, enviarDocumento, filaDaEquipe, liberarDocumento, listarDocumentos } from "../lib/servidor/documentos.js";
import { lerLinhas, lerMeses, lerPaginas } from "../lib/pdf.js";

let g, eu;
before(migrar);
beforeEach(async () => {
  await comGestao();
  g = await banco.conta.findFirst();
  const outra = await banco.academia.create({ data: { nome: "Outra" } });
  eu = await banco.conta.create({ data: { academiaId: outra.id, nome: "Equipe", email: "equipe@x.com", senhaHash: "x", situacao: "ATIVA", equipe: true } });
});
after(async () => { await limpar(); await banco.$disconnect(); });
const doc = (n = 1, nome = "ficha.xlsx") => ({ nome, dados: Buffer.from(`conteudo ${n}`) });

test("PDF-22: envia uma vez, mostra em análise e respeita os limites", async () => {
  assert.deepEqual(await enviarDocumento(banco, g, doc()), { ok: true });
  assert.deepEqual(await enviarDocumento(banco, g, doc()), { ok: true, repetido: true });
  const [d] = await listarDocumentos(banco, g);
  assert.deepEqual([d.arquivo, d.liberadoEm, "dados" in d], ["ficha.xlsx", null, false]);
  assert.match((await enviarDocumento(banco, g, doc(1, "virus.exe"))).erro, /PDF, Word/);
  assert.match((await enviarDocumento(banco, g, { nome: "a.pdf", dados: Buffer.alloc(3_500_001) })).erro, /3,5 MB/);
  assert.match((await enviarDocumento(banco, g, { nome: "a.pdf" })).erro, /Escolha/);
  for (let n = 2; n <= 10; n++) await enviarDocumento(banco, g, doc(n));
  assert.match((await enviarDocumento(banco, g, doc(11))).erro, /10 documentos/);
  assert.deepEqual(await listarDocumentos(banco, eu), []);
});

test("PDF-23: só a equipe vê os das outras academias, baixa e libera", async () => {
  await enviarDocumento(banco, g, doc());
  const { id } = await banco.documentoNovo.findFirst();
  // Dizer que é da equipe não basta: vale o que está no banco.
  const falso = { ...g, equipe: true };
  assert.deepEqual([await filaDaEquipe(banco, falso), await baixarDocumento(banco, falso, id), await contarDocumentos(banco, falso)], [null, null, 0]);
  assert.match((await liberarDocumento(banco, falso, { id })).erro, /equipe/);
  assert.equal(await contarDocumentos(banco, eu), 1);
  assert.equal((await filaDaEquipe(banco, eu))[0].academia.nome, "Academia Um");
  assert.equal(Buffer.from((await baixarDocumento(banco, eu, id)).dados).toString(), "conteudo 1");
  assert.deepEqual(await liberarDocumento(banco, eu, { id }), { ok: true });
  assert.equal(await baixarDocumento(banco, eu, id), null);
  assert.ok((await listarDocumentos(banco, g))[0].liberadoEm);
  assert.deepEqual(await enviarDocumento(banco, g, doc()), { ok: true }); // não leu certo: volta para a fila
  assert.equal(await contarDocumentos(banco, eu), 1);
});

test("PDF-22: só formato não entendido conta como novo", async () => {
  assert.ok(lerMeses([], "2026-12-29").novo && lerMeses(["Oi", "tudo bem"], "2026-12-29").novo && lerLinhas(["Oi"]).novo);
  assert.equal((await lerPaginas({ name: "a.xlsx", type: "", size: 9 })).novo, true);
  assert.ok(!(await lerPaginas(null)).novo && !(await lerPaginas({ name: "a.pdf", type: "", size: 21 * 1024 * 1024 })).novo);
});
