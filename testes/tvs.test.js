import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "acorn";
import { banco, migrar, comGestao, SENHA, MIN } from "./apoio.js";
import { sinal, conectarTV, renomearTV, desconectarTV, listarTVs, verTV } from "../lib/servidor/tvs.js";

let gestao, prof;
before(migrar);
beforeEach(async () => {
  gestao = await comGestao();
  prof = await banco.conta.create({ data: { nome: "Lucas", email: "l@um.com", senhaHash: "x.y", academiaId: gestao.academiaId, situacao: "ATIVA" } });
});
after(() => banco.$disconnect());

const T0 = new Date("2026-12-28T12:00:00Z");
const em = (min) => new Date(T0.getTime() + min * MIN);
const conecta = (codigo, nome = "Sala 1", ator = gestao, agora = T0) => conectarTV(banco, ator, { codigo, nome }, { agora });
async function tvPronta(nome = "Sala 1") {
  const s = await sinal(banco, {}, { agora: T0 });
  assert.deepEqual(await conecta(s.codigo, nome), { ok: true });
  return s.chave;
}

test("CON-01 e CON-02 código de 6 dígitos, estável até vencer, e troca sozinho", async () => {
  const a = await sinal(banco, {}, { agora: T0 });
  assert.match(a.codigo, /^\d{6}$/);
  assert.equal(a.restam, 600);
  const b = await sinal(banco, { chave: a.chave }, { agora: em(9) });
  assert.deepEqual([b.codigo, b.chave, b.restam], [a.codigo, a.chave, 60]);
  const c = await sinal(banco, { chave: a.chave }, { agora: em(10) });
  assert.notEqual(c.codigo, a.codigo);
  assert.equal(c.chave, a.chave);
  assert.equal(await banco.codigoTV.count({ where: { chaveHash: a.chave } }), 0);
});

test("CON-01 chave inventada pela TV não é aceita", async () => {
  for (const chave of ["x", "a".repeat(43), 5, { a: 1 }]) assert.notEqual((await sinal(banco, { chave }, { agora: T0 })).chave, chave);
});

test("CON-03, CON-05 e CON-06 a gestão conecta e a TV continua conectada", async () => {
  const chave = await tvPronta("  Sala   1 ");
  for (const m of [0, 60 * 24 * 90]) {
    const s = await sinal(banco, { chave }, { agora: em(m) });
    assert.deepEqual(s, { estado: "conectada", nome: "Sala 1", academia: "Academia Um", cara: { cor: "#ff5c1a", recado: "", relogio: true, fundo: ["#08090b", "#15171c", "#2b2e35"], arranjo: "auto", titulo: "esquerda", fuso: -3 * 60 * MIN }, som: "NAO_ATIVADO", conteudo: { tipo: "academia" }, espera: 4000 });
  }
});

test("CON-02 e CON-04 código errado, vencido ou usado dá a mesma mensagem", async () => {
  const erro = { erro: "Código não encontrado. Confira o número na TV." };
  const s = await sinal(banco, {}, { agora: T0 });
  assert.deepEqual(await conecta(s.codigo === "000000" ? "000001" : "000000"), erro);
  assert.deepEqual(await conecta(s.codigo, "A", gestao, em(11)), erro);
  assert.deepEqual(await conecta(s.codigo.slice(0, 3) + " " + s.codigo.slice(3), "A"), { ok: true });
  assert.deepEqual(await conecta(s.codigo, "B"), erro);
});

test("CON-02 dois celulares com o mesmo código: só um conecta", async () => {
  const s = await sinal(banco, {}, { agora: T0 });
  const rs = await Promise.all([conecta(s.codigo, "A"), conecta(s.codigo, "B")]);
  assert.equal(rs.filter((r) => r.ok).length, 1);
  assert.equal(await banco.tV.count(), 1);
});

test("CON-07 depois de 5 códigos errados, espera 15 minutos", async () => {
  const s = await sinal(banco, {}, { agora: T0 });
  const ruim = s.codigo === "000000" ? "000001" : "000000";
  for (let i = 0; i < 5; i++) await conecta(ruim);
  assert.match((await conecta(s.codigo)).erro, /15 minutos/);
  const novo = await sinal(banco, { chave: s.chave }, { agora: em(16) });
  assert.ok((await conecta(novo.codigo, "A", gestao, em(16))).ok);
});

test("CON-03 nome obrigatório e sem repetir; o código continua valendo", async () => {
  await tvPronta("Sala 1");
  const s = await sinal(banco, {}, { agora: T0 });
  assert.match((await conecta(s.codigo, " ")).erro, /nome/);
  assert.match((await conecta(s.codigo, "x".repeat(41))).erro, /nome/);
  assert.match((await conecta(s.codigo, "sala 1")).erro, /Já existe/);
  assert.ok((await conecta(s.codigo, "Sala 2")).ok);
});

test("CON-03 e CON-17 professor não conecta, renomeia nem desconecta", async () => {
  const chave = await tvPronta();
  const { id } = await banco.tV.findFirst();
  const s = await sinal(banco, {}, { agora: T0 });
  const erro = { erro: "Essa área é da gestão." };
  assert.deepEqual(await conecta(s.codigo, "B", prof), erro);
  assert.deepEqual(await renomearTV(banco, prof, { id, nome: "B" }), erro);
  assert.deepEqual(await desconectarTV(banco, prof, { id }), erro);
  assert.equal((await sinal(banco, { chave }, { agora: T0 })).nome, "Sala 1");
});

test("CON-10 guarda o som informado e ignora valor estranho", async () => {
  const chave = await tvPronta();
  assert.equal((await sinal(banco, { chave, som: "FUNCIONANDO" }, { agora: T0 })).som, "FUNCIONANDO");
  assert.equal((await sinal(banco, { chave, som: "ALTO" }, { agora: T0 })).som, "FUNCIONANDO");
  assert.equal((await sinal(banco, { chave, som: "SEM_SOM" }, { agora: T0 })).som, "SEM_SOM");
});

test("CON-12 e CON-13 professor vê a lista, e 60 segundos sem sinal é sem conexão", async () => {
  const chave = await tvPronta();
  await sinal(banco, { chave }, { agora: em(1) });
  const lista = async (min) => (await listarTVs(banco, prof, { agora: em(min) }))[0];
  assert.equal((await lista(1.9)).conectada, true);
  assert.equal((await lista(2)).conectada, false);
  assert.deepEqual(Object.keys(await lista(1)).sort(), ["ate", "aula", "comAds", "conectada", "conteudo", "depois", "envioId", "id", "juntos", "manual", "motivo", "nome", "publico", "som", "treinoId", "treinoIds", "uso", "vigilia"]);
});

test("CON-17 renomear aparece na TV; desconectar volta ao código com outra chave", async () => {
  const chave = await tvPronta();
  await tvPronta("Sala 2");
  const { id } = await banco.tV.findFirst({ where: { nome: "Sala 1" } });
  assert.match((await renomearTV(banco, gestao, { id, nome: "SALA 2" })).erro, /Já existe/);
  assert.ok((await renomearTV(banco, gestao, { id, nome: "SALA 1" })).ok, "mudar só a letra do próprio nome");
  assert.equal((await sinal(banco, { chave }, { agora: T0 })).nome, "SALA 1");
  assert.ok((await desconectarTV(banco, gestao, { id })).ok);
  const s = await sinal(banco, { chave }, { agora: T0 });
  assert.equal(s.estado, "codigo");
  assert.notEqual(s.chave, chave);
});

test("GER-07 TV de outra academia não aparece nem muda", async () => {
  const outra = await banco.academia.create({ data: { nome: "Dois" } });
  const tv = await banco.tV.create({ data: { academiaId: outra.id, nome: "Alheia", chaveHash: "h", vistaEm: T0 } });
  assert.deepEqual(await listarTVs(banco, gestao), []);
  assert.equal(await verTV(banco, gestao, tv.id), null);
  assert.ok((await renomearTV(banco, gestao, { id: tv.id, nome: "Minha" })).erro);
  assert.ok((await desconectarTV(banco, gestao, { id: tv.id })).erro);
  assert.equal((await banco.tV.findFirst()).nome, "Alheia");
});

test("CON-18 o código da tela da TV roda em navegador antigo (ES5)", () => {
  parse(readFileSync(new URL("../public/sistema/tv.js", import.meta.url), "utf8"), { ecmaVersion: 5 });
  parse(readFileSync(new URL("../public/sistema/tv-guarda.js", import.meta.url), "utf8"), { ecmaVersion: 5 });
});

test("CON-23 até 2 TVs por academia, mesmo com dois celulares juntos; desconectar abre vaga", async () => {
  const novo = async () => (await sinal(banco, {}, { agora: em(0) })).codigo;
  const [a, b, c] = [await novo(), await novo(), await novo()];

  const r = await Promise.all([conecta(a, "A"), conecta(b, "B"), conecta(c, "C")]);
  assert.equal(r.filter((x) => x.ok).length, 2);
  const i = r.findIndex((x) => x.erro);
  assert.match(r[i].erro, /até 2 TVs/);
  await desconectarTV(banco, gestao, { id: (await banco.tV.findFirst()).id });
  assert.ok((await conecta([a, b, c][i], "Nova")).ok, "o código recusado continua valendo");
});

test("ALU-07 a TV que volta com o mesmo nome fica com o mesmo endereço", async () => {
  await tvPronta("Sala 1");
  const { id, publico } = await banco.tV.findFirst();
  assert.ok((await desconectarTV(banco, gestao, { id })).ok);
  await tvPronta("Sala 2");
  const outra = await banco.tV.findFirst();
  assert.notEqual(outra.publico, publico);
  await tvPronta("SALA 1");
  const volta = await banco.tV.findFirst({ where: { nome: "SALA 1" } });
  assert.equal(volta.publico, publico);
  assert.equal(await banco.enderecoDeTV.count(), 0);
  for (let i = 0; i < 2; i++) { const tv = await banco.tV.findFirst({ where: { publico } }); assert.ok((await desconectarTV(banco, gestao, { id: tv.id })).ok); await tvPronta("Sala 1"); }
  assert.equal((await banco.tV.findFirst({ where: { nome: "Sala 1" } })).publico, publico);
});

test("CON-26 a TV conta se consegue ficar acordada; valor estranho e tela antiga não mudam", async () => {
  const { chave, codigo } = await sinal(banco, {}, { agora: em(0) });
  await conecta(codigo, "Sala");
  const v = async (d) => { await sinal(banco, { chave, ...d }, { agora: em(1) }); return (await listarTVs(banco, gestao, { agora: em(1) }))[0].vigilia; };
  assert.deepEqual([await v({}), await v({ vigilia: "video" }), await v({ vigilia: "x" }), await v({}), await v({ vigilia: "trava" })], [null, "video", "video", "video", "trava"]);
});
