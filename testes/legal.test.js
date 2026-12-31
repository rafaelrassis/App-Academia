import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { banco, comGestao, migrar, SENHA } from "./apoio.js";
import { aceitarConvite, convidar } from "../lib/servidor/contas.js";
import { criarAcesso, linkDeAcesso } from "../lib/servidor/area.js";
import { salvarAluno } from "../lib/servidor/alunos.js";
import { aceitar, dadosDoAluno, faltaAceitar, legalNoAr, salvarLegal } from "../lib/servidor/legal.js";
import { privacidade, termos, VERSAO } from "../lib/legal.js";

const DADOS = { nome: "Fulano de Tal", documento: "111.222.333-44", email: "contato@exemplo.com", cidade: "Campinas, SP", noAr: true };
const codigo = (l) => new URL(l).searchParams.get("codigo");
let gestao;
before(migrar);
beforeEach(async () => { await banco.dadosLegais.deleteMany(); gestao = { ...(await comGestao()), papel: "GESTAO" }; });
after(() => banco.$disconnect());
const ligar = async (mais) => { await banco.conta.update({ where: { id: gestao.id }, data: { equipe: true } }); return salvarLegal(banco, gestao, { ...DADOS, ...mais }); };

test("LEG-01 e 02: só a equipe preenche, e nada aparece antes de ir ao ar", async () => {
  assert.ok((await salvarLegal(banco, gestao, DADOS)).erro);
  assert.ok((await ligar({ noAr: false })).ok);
  assert.equal(await legalNoAr(banco), null);
  assert.equal(await faltaAceitar(banco, { contaId: gestao.id }), false);
  for (const ruim of [{ documento: "123" }, { nome: " " }, { email: "x" }, { cidade: "" }]) assert.ok((await ligar(ruim)).erro);
  await ligar(); await ligar({ documento: "CPF 111.222.333-44" }); // salvar de novo não repete o prefixo
  assert.equal((await legalNoAr(banco)).documento, "CPF 111.222.333-44");
});

test("LEG-04 e 05: o aceite guarda a versão, uma vez, e nasce com a conta", async () => {
  await ligar();
  assert.equal(await faltaAceitar(banco, { contaId: gestao.id }), true);
  await aceitar(banco, { contaId: gestao.id }); await aceitar(banco, { contaId: gestao.id });
  assert.equal(await faltaAceitar(banco, { contaId: gestao.id }), false);
  assert.deepEqual((await banco.aceite.findMany()).map((a) => a.versao), [VERSAO]);
  const l = await convidar(banco, gestao);
  assert.ok((await aceitarConvite(banco, { codigo: codigo(l.link), nome: "Lucas Prado", email: "l@um.com", senha: SENHA, aceita: true })).ok);
  const prof = await banco.conta.findUnique({ where: { email: "l@um.com" } });
  assert.equal(await faltaAceitar(banco, { contaId: prof.id }), false);
  await banco.aceite.updateMany({ data: { versao: "2020-01-01" } }); // texto novo pede de novo
  assert.equal(await faltaAceitar(banco, { contaId: prof.id }), true);
});

test("LEG-04 e 06: o aluno aceita ao criar o login e baixa só o que é dele, sem segredos", async () => {
  await ligar();
  const { id } = await salvarAluno(banco, gestao, { nome: "Bia Souza", telefone: "", nota: "observação interna", treinos: [] });
  await salvarAluno(banco, gestao, { nome: "Outra Pessoa", telefone: "", nota: "", treinos: [] });
  const r = await criarAcesso(banco, { codigo: codigo((await linkDeAcesso(banco, gestao, { id })).link), email: "bia@x.com", senha: SENHA, aceita: true });
  assert.ok(r.ok);
  assert.equal(await faltaAceitar(banco, { alunoId: id }), false);
  const { publico, senhaHash } = await banco.aluno.findUnique({ where: { id } }), t = JSON.stringify(await dadosDoAluno(banco, id));
  assert.ok(t.includes("Bia Souza") && t.includes("bia@x.com"));
  for (const x of [publico, senhaHash, "Outra Pessoa", "observação interna"]) assert.ok(!t.includes(x));
});

test("LEG-03: os textos trazem quem responde", () => {
  for (const f of [termos, privacidade]) { const t = JSON.stringify(f(DADOS)); for (const k of ["nome", "documento", "email", "cidade"]) assert.ok(t.includes(DADOS[k])); assert.ok(!t.includes("undefined")); }
});
