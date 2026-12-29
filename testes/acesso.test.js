import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { banco, migrar, comGestao, caixa, SENHA, MIN } from "./apoio.js";
import { entrar, lerSessao, sair, cadastrar, cadastrarSemEmail, confirmarEmail, pedirNovaSenha, trocarSenha, mudarMinhaSenha } from "../lib/servidor/acesso.js";

let gestao, correio;
before(migrar);
beforeEach(async () => { gestao = await comGestao(); correio = caixa(); });
after(() => banco.$disconnect());

const T0 = new Date("2026-12-28T12:00:00Z");
const em = (min) => new Date(T0.getTime() + min * MIN);
const login = (senha = SENHA, agora = T0, email = "helena@um.com") => entrar(banco, { email, senha }, { agora });
const novo = { nome: "Lucas Prado", email: "lucas@um.com", senha: "outra-senha-2" };
const cadastra = (dados = novo, agora = T0) => cadastrar(banco, dados, { agora, enviar: correio.enviar });

test("ACE-01 entra e o papel vem da conta", async () => {
  const r = await login();
  const conta = await lerSessao(banco, r.codigo, { agora: T0 });
  assert.equal(conta.papel, "GESTAO");
  assert.equal(conta.academia.nome, "Academia Um");
  assert.equal(conta.senhaHash, undefined);
});

test("ACE-01 e-mail com maiúsculas e espaços é o mesmo e-mail", async () => {
  assert.ok((await login(SENHA, T0, "  Helena@UM.com ")).codigo);
});

test("ACE-02 senha errada e e-mail inexistente dão o mesmo erro", async () => {
  const a = await login("errada");
  const b = await login("errada", T0, "ninguem@um.com");
  assert.equal(a.erro, "E-mail ou senha não conferem.");
  assert.deepEqual(a, b);
});

test("ACE-05 a sexta tentativa espera 15 minutos, mesmo com a senha certa", async () => {
  for (let i = 0; i < 5; i++) assert.match((await login("errada", em(i))).erro, /não conferem/);
  assert.match((await login(SENHA, em(5))).erro, /15 minutos/);
  assert.match((await login(SENHA, em(18))).erro, /15 minutos/);
  assert.ok((await login(SENHA, em(19.1))).codigo);
});

test("ACE-05 vale igual para e-mail sem conta", async () => {
  for (let i = 0; i < 5; i++) await login("errada", T0, "ninguem@um.com");
  assert.match((await login("errada", T0, "ninguem@um.com")).erro, /15 minutos/);
});

test("ACE-05 tentativas simultâneas não passam do limite", async () => {
  const rs = await Promise.all(Array.from({ length: 12 }, () => login("errada")));
  assert.equal(rs.filter((r) => /não conferem/.test(r.erro)).length, 5);
});

test("ACE-05 entrar com sucesso zera a contagem", async () => {
  for (let i = 0; i < 4; i++) await login("errada");
  assert.ok((await login()).codigo);
  for (let i = 0; i < 4; i++) await login("errada");
  assert.ok((await login()).codigo);
});

test("ACE-22 a sessão dura 30 dias", async () => {
  const { codigo } = await login();
  assert.ok(await lerSessao(banco, codigo, { agora: em(30 * 24 * 60 - 1) }));
  assert.equal(await lerSessao(banco, codigo, { agora: em(30 * 24 * 60) }), null);
});

test("ACE-09 sair encerra a sessão, e o banco não guarda o código", async () => {
  const { codigo } = await login();
  assert.equal(await banco.sessao.count({ where: { hash: codigo } }), 0);
  await sair(banco, codigo);
  assert.equal(await lerSessao(banco, codigo, { agora: T0 }), null);
  assert.equal(await lerSessao(banco, undefined, { agora: T0 }), null);
});

test("ACE-14 valida nome, e-mail e senha de 8 caracteres", async () => {
  assert.match((await cadastra({ ...novo, senha: "1234567" })).erro, /8 caracteres/);
  assert.match((await cadastra({ ...novo, nome: "  " })).erro, /nome/);
  assert.match((await cadastra({ ...novo, email: "lucas" })).erro, /e-mail/);
  assert.equal(correio.cartas.length, 0);
});

test("ACE-15 o pedido só chega à gestão depois do e-mail confirmado", async () => {
  await cadastra();
  assert.equal(await banco.conta.count({ where: { email: novo.email } }), 0);
  assert.match((await login(novo.senha, T0, novo.email)).erro, /Confirme seu e-mail/);
  assert.match((await login("errada", T0, novo.email)).erro, /não conferem/);
  assert.deepEqual(await confirmarEmail(banco, correio.codigo(), { agora: T0 }), { ok: true });
  const c = await banco.conta.findUnique({ where: { email: novo.email } });
  assert.deepEqual([c.situacao, c.papel, c.academiaId], ["AGUARDANDO", "PROFESSOR", gestao.academiaId]);
});

test("ACE-15 o link de confirmação vale uma vez e vence em 24 horas", async () => {
  await cadastra();
  const cod = correio.codigo();
  assert.ok((await confirmarEmail(banco, cod, { agora: em(24 * 60) })).erro);
  const rs = await Promise.all([1, 2].map(() => confirmarEmail(banco, cod, { agora: T0 })));
  assert.equal(rs.filter((r) => r.ok).length, 1);
  assert.equal(await banco.conta.count({ where: { email: novo.email } }), 1);
});

test("ACE-15 cadastro de outra pessoa com o meu e-mail não define a minha senha", async () => {
  await cadastra({ ...novo, senha: "do-invasor-1" });
  await cadastra();
  await confirmarEmail(banco, correio.codigo(), { agora: T0 });
  assert.ok((await login("do-invasor-1", T0, novo.email)).erro);
  assert.ok((await login(novo.senha, T0, novo.email)).codigo);
  assert.ok((await confirmarEmail(banco, correio.codigo(0), { agora: T0 })).erro);
});

test("ACE-16 conta aguardando entra, mas a sessão diz que está aguardando", async () => {
  await cadastra();
  await confirmarEmail(banco, correio.codigo(), { agora: T0 });
  const { codigo } = await login(novo.senha, T0, novo.email);
  assert.equal((await lerSessao(banco, codigo, { agora: T0 })).situacao, "AGUARDANDO");
});

test("ACE-20 e-mail que já tem conta recebe a mesma resposta e avisa o dono", async () => {
  const a = await cadastra();
  const b = await cadastra({ ...novo, email: "helena@um.com" });
  assert.deepEqual(a, b);
  assert.equal(correio.cartas[1].para, "helena@um.com");
  assert.match(correio.cartas[1].texto, /já tem conta/);
  assert.ok((await login()).codigo, "a senha do dono não muda");
});

test("cadastro repetido manda no máximo 3 e-mails por hora", async () => {
  for (let i = 0; i < 5; i++) assert.deepEqual(await cadastra(), { ok: true });
  assert.equal(correio.cartas.length, 3);
  await cadastra(novo, em(61));
  assert.equal(correio.cartas.length, 4);
});

const pede = (email = "helena@um.com", agora = T0) => pedirNovaSenha(banco, { email }, { agora, enviar: correio.enviar });

test("ACE-03 a resposta é a mesma, exista ou não a conta", async () => {
  assert.deepEqual(await pede(), await pede("ninguem@um.com"));
  assert.equal(correio.cartas.length, 1);
});

test("ACE-04 o link vale 1 hora e uma única vez", async () => {
  await pede();
  const cod = correio.codigo();
  const troca = (agora, senha = "nova-senha-3") => trocarSenha(banco, { codigo: cod, senha }, { agora });
  assert.ok((await troca(em(60))).erro);
  assert.match((await troca(T0, "curta")).erro, /8 caracteres/);
  const rs = await Promise.all([troca(em(59)), troca(em(59))]);
  assert.equal(rs.filter((r) => r.ok).length, 1);
  assert.ok((await login("nova-senha-3")).codigo);
  assert.ok((await login(SENHA)).erro);
});

test("trocar a senha derruba as sessões e libera o bloqueio", async () => {
  const { codigo } = await login();
  for (let i = 0; i < 5; i++) await login("errada");
  await pede();
  await trocarSenha(banco, { codigo: correio.codigo(), senha: "nova-senha-3" }, { agora: T0 });
  assert.equal(await lerSessao(banco, codigo, { agora: T0 }), null);
  assert.ok((await login("nova-senha-3")).codigo);
});

test("nova senha manda no máximo 3 e-mails por hora", async () => {
  for (let i = 0; i < 5; i++) await pede();
  assert.equal(correio.cartas.length, 3);
});

test("ACE-10 conta desativada não recebe link nem troca a senha", async () => {
  await pede();
  await banco.conta.update({ where: { id: gestao.id }, data: { situacao: "DESATIVADA" } });
  assert.ok((await trocarSenha(banco, { codigo: correio.codigo(), senha: "nova-senha-3" }, { agora: T0 })).erro);
  await pede();
  assert.equal(correio.cartas.length, 1);
});

test("ACE-23 sem e-mail, o pedido vai direto para a gestão e não mexe em conta que já existe", async () => {
  assert.deepEqual(await cadastrarSemEmail(banco, novo, { agora: T0 }), { ok: true });
  const conta = await banco.conta.findUnique({ where: { email: novo.email.trim().toLowerCase() } });
  assert.deepEqual([conta.situacao, conta.papel], ["AGUARDANDO", "PROFESSOR"]);
  assert.deepEqual(await cadastrarSemEmail(banco, { ...novo, nome: "Outra", senha: "outra-senha-1" }, { agora: T0 }), { ok: true });
  assert.equal((await banco.conta.findUnique({ where: { id: conta.id } })).senhaHash, conta.senhaHash);
  assert.ok((await cadastrarSemEmail(banco, { ...novo, senha: "curta" }, { agora: T0 })).erro);
  await banco.conta.createMany({ data: Array.from({ length: 49 }, (_, i) => ({ academiaId: conta.academiaId, nome: "P", email: `p${i}@um.com`, senhaHash: "x.y" })) });
  assert.match((await cadastrarSemEmail(banco, { ...novo, email: "mais@um.com" }, { agora: T0 })).erro, /muitos pedidos/);
});

test("ACE-24 a pessoa troca a própria senha; só este aparelho continua", async () => {
  const este = (await login()).codigo, outro = (await login()).codigo;
  const ator = await lerSessao(banco, este, { agora: T0 });
  const troca = (atual, nova, agora = T0) => mudarMinhaSenha(banco, ator, { atual, nova, codigo: este }, { agora });
  assert.match((await troca("errada", "senha-nova-9")).erro, /atual não confere/);
  assert.match((await troca(SENHA, "curta")).erro, /8 caracteres/);
  assert.match((await troca(SENHA, SENHA)).erro, /diferente/);
  assert.deepEqual(await troca(SENHA, "senha-nova-9"), { ok: true });
  assert.ok(await lerSessao(banco, este, { agora: T0 }));
  assert.equal(await lerSessao(banco, outro, { agora: T0 }), null);
  assert.ok((await login(SENHA)).erro);
  assert.ok((await login("senha-nova-9")).codigo);
});

test("ACE-24 e ACE-05 senha atual errada tem limite", async () => {
  const este = (await login()).codigo, ator = await lerSessao(banco, este, { agora: T0 });
  for (let i = 0; i < 5; i++) await mudarMinhaSenha(banco, ator, { atual: "errada", nova: "senha-nova-9", codigo: este }, { agora: em(i) });
  assert.match((await mudarMinhaSenha(banco, ator, { atual: SENHA, nova: "senha-nova-9", codigo: este }, { agora: em(5) })).erro, /15 minutos/);
});
