import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { banco, migrar, comGestao, limpar, caixa, SENHA } from "./apoio.js";
import { entrar, lerSessao } from "../lib/servidor/acesso.js";
import { instalar, listarContas, contarPedidos, responderPedido, mudarPapel, desativar, reativar } from "../lib/servidor/contas.js";
import { gerarHash } from "../lib/servidor/senha.js";

let gestao, correio, hash;
before(async () => { migrar(); hash = await gerarHash(SENHA); });
beforeEach(async () => { gestao = await comGestao(); correio = caixa(); });
after(() => banco.$disconnect());

const conta = (nome, dados = {}) => banco.conta.create({
  data: { nome, email: `${nome}@um.com`, senhaHash: hash, academiaId: gestao.academiaId, situacao: "ATIVA", ...dados },
});
const situacao = async (id) => (await banco.conta.findUnique({ where: { id } })).situacao;
const responde = (ator, id, aprovar) => responderPedido(banco, ator, { id, aprovar }, { enviar: correio.enviar });

test("ACE-17 e ACE-19 aprovar libera como professor e avisa por e-mail", async () => {
  const p = await conta("lucas", { situacao: "AGUARDANDO" });
  assert.equal(await contarPedidos(banco, gestao), 1);
  assert.deepEqual(await responde(gestao, p.id, true), { ok: true });
  const c = await banco.conta.findUnique({ where: { id: p.id } });
  assert.deepEqual([c.situacao, c.papel], ["ATIVA", "PROFESSOR"]);
  assert.equal(correio.cartas[0].para, "lucas@um.com");
  assert.match(correio.cartas[0].texto, /aprovado/);
  assert.equal(await contarPedidos(banco, gestao), 0);
});

test("ACE-17 recusar tira o acesso, e a gestão ainda pode aprovar depois", async () => {
  const p = await conta("lucas", { situacao: "AGUARDANDO" });
  const { codigo } = await entrar(banco, { email: p.email, senha: SENHA });
  await responde(gestao, p.id, false);
  assert.equal(await lerSessao(banco, codigo), null);
  assert.match((await entrar(banco, { email: p.email, senha: SENHA })).erro, /não foi aprovado/);
  await responde(gestao, p.id, true);
  assert.equal(await situacao(p.id), "ATIVA");
});

test("ACE-17 dois cliques respondem o pedido uma vez só", async () => {
  const p = await conta("lucas", { situacao: "AGUARDANDO" });
  await Promise.all([responde(gestao, p.id, true), responde(gestao, p.id, true)]);
  assert.equal(correio.cartas.length, 1);
  assert.ok((await responde(gestao, p.id, false)).erro, "conta ativa não é mais um pedido");
  assert.equal(await situacao(p.id), "ATIVA");
});

test("ACE-08 professor não faz ação da gestão e nada muda", async () => {
  const prof = await conta("lucas");
  const p = await conta("ana", { situacao: "AGUARDANDO" });
  const NEGADO = { erro: "Essa área é da gestão." };
  assert.deepEqual(await responde(prof, p.id, true), NEGADO);
  assert.deepEqual(await mudarPapel(banco, prof, { id: prof.id, papel: "GESTAO" }), NEGADO);
  assert.deepEqual(await desativar(banco, prof, { id: gestao.id }), NEGADO);
  assert.deepEqual(await reativar(banco, prof, { id: p.id }), NEGADO);
  await assert.rejects(listarContas(banco, prof));
  assert.equal(await situacao(p.id), "AGUARDANDO");
  assert.equal(correio.cartas.length, 0);
});

test("ACE-10 desativar derruba na hora; reativar devolve", async () => {
  const prof = await conta("lucas");
  const { codigo } = await entrar(banco, { email: prof.email, senha: SENHA });
  assert.deepEqual(await desativar(banco, gestao, { id: prof.id }), { ok: true });
  assert.equal(await lerSessao(banco, codigo), null);
  assert.match((await entrar(banco, { email: prof.email, senha: SENHA })).erro, /desativada/);
  await reativar(banco, gestao, { id: prof.id });
  assert.ok((await entrar(banco, { email: prof.email, senha: SENHA })).codigo);
});

test("ACE-10 o papel novo vale na sessão aberta", async () => {
  const prof = await conta("lucas");
  const { codigo } = await entrar(banco, { email: prof.email, senha: SENHA });
  await mudarPapel(banco, gestao, { id: prof.id, papel: "GESTAO" });
  assert.equal((await lerSessao(banco, codigo)).papel, "GESTAO");
  assert.ok((await mudarPapel(banco, gestao, { id: prof.id, papel: "DONO" })).erro);
});

test("ACE-17 só conta ativa muda de papel", async () => {
  const p = await conta("ana", { situacao: "AGUARDANDO" });
  assert.ok((await mudarPapel(banco, gestao, { id: p.id, papel: "GESTAO" })).erro);
  assert.ok((await reativar(banco, gestao, { id: p.id })).erro, "reativar não pula a aprovação");
});

test("ACE-11 a última gestão não sai", async () => {
  await conta("inativa", { papel: "GESTAO", situacao: "DESATIVADA" });
  assert.match((await desativar(banco, gestao, { id: gestao.id })).erro, /pelo menos uma/);
  assert.match((await mudarPapel(banco, gestao, { id: gestao.id, papel: "PROFESSOR" })).erro, /pelo menos uma/);
});

test("ACE-11 duas gestões se desativando ao mesmo tempo: uma fica", async () => {
  const outra = await conta("bia", { papel: "GESTAO" });
  await Promise.all([desativar(banco, gestao, { id: outra.id }), desativar(banco, outra, { id: gestao.id })]);
  assert.equal(await banco.conta.count({ where: { papel: "GESTAO", situacao: "ATIVA" } }), 1);
});

test("ACE-13 a gestão não vê nem muda conta de outra academia", async () => {
  const b = await banco.academia.create({ data: { nome: "Academia Dois" } });
  const alheia = await conta("zeca", { academiaId: b.id });
  const pedido = await conta("rui", { academiaId: b.id, situacao: "AGUARDANDO" });
  assert.ok((await desativar(banco, gestao, { id: alheia.id })).erro);
  assert.ok((await responde(gestao, pedido.id, true)).erro);
  assert.equal(await situacao(alheia.id), "ATIVA");
  assert.deepEqual((await listarContas(banco, gestao)).map((c) => c.id), [gestao.id]);
  assert.equal(await contarPedidos(banco, gestao), 0);
});

test("ACE-21 a instalação cria a primeira gestão uma vez só", async () => {
  const dados = { academia: "X", nome: "Y", email: "y@x.com", senha: SENHA };
  await assert.rejects(instalar(banco, dados), /já foi instalado/);
  await limpar();
  await assert.rejects(instalar(banco, { ...dados, senha: "curta" }), /8 caracteres/);
  assert.equal(await banco.academia.count(), 0);
  assert.equal((await instalar(banco, dados)).papel, "GESTAO");
});
