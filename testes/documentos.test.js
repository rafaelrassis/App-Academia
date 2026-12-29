import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { banco, comGestao, limpar, migrar } from "./apoio.js";
import { baixarDocumento, contarDocumentos, enviarDocumento, filaDaEquipe, liberarDocumento, listarDocumentos } from "../lib/servidor/documentos.js";
import { enviarEmail, temEmail } from "../lib/servidor/correio.js";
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

test("PDF-24: avisa a equipe por e-mail, uma vez por documento", async () => {
  await banco.conta.create({ data: { academiaId: eu.academiaId, nome: "Saiu", email: "saiu@x.com", senhaHash: "x", situacao: "DESATIVADA", equipe: true } });
  const cartas = [], enviar = async (c) => { cartas.push(c); };
  for (let i = 0; i < 2; i++) await enviarDocumento(banco, g, doc(), { enviar });
  assert.deepEqual(cartas.map((c) => [c.para, c.assunto, c.equipe]), [["equipe@x.com", "Formato novo: Academia Um", true]]);
  assert.match(cartas[0].texto, /ficha\.xlsx[\s\S]*\/sistema\/equipe/);
});

test("PDF-24 e ACE-23: sem domínio, a chave do Resend serve só para a equipe", async (t) => {
  const antes = { ...process.env }, pedidos = [];
  t.after(() => { for (const k of ["RESEND_API_KEY", "EMAIL_REMETENTE", "NODE_ENV"]) if (antes[k] === undefined) delete process.env[k]; else process.env[k] = antes[k]; });
  t.mock.method(globalThis, "fetch", async (_, o) => { pedidos.push(JSON.parse(o.body)); return { ok: true }; });
  Object.assign(process.env, { NODE_ENV: "production", RESEND_API_KEY: "teste" }); delete process.env.EMAIL_REMETENTE;
  assert.equal(temEmail(), false);
  await assert.rejects(enviarEmail({ para: "a@b.com", assunto: "x", texto: "y" }), /EMAIL_REMETENTE/);
  await enviarEmail({ para: "a@b.com", assunto: "x", texto: "y", equipe: true });
  assert.deepEqual(pedidos.map((p) => p.from), ["Treino na TV <onboarding@resend.dev>"]);
  process.env.EMAIL_REMETENTE = "Eu <eu@meu.com>";
  assert.equal(temEmail(), true);
});
