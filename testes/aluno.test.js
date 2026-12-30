import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { banco, migrar, comGestao, SENHA } from "./apoio.js";
import { entrar, lerSessao } from "../lib/servidor/acesso.js";
import { anotarCarga, apagarAluno, arquivarAluno, cargasDoAluno, fichaDoAluno, listarAlunos, salvarAluno, terminarTreino } from "../lib/servidor/alunos.js";
import * as area from "../lib/servidor/area.js";
import * as men from "../lib/servidor/mensalidades.js";
import * as pag from "../lib/servidor/pagamento.js";
import { escolherPlano, lerCobranca, lerPlanos, marcarPaga, salvarPlano } from "../lib/servidor/cobranca.js";
import { abrirAcademia } from "../lib/servidor/equipe.js";
import { criarTreino, salvarTreino } from "../lib/servidor/treinos.js";
import { abrirSite, ligarDominio, listarDominios, pedirDominio, salvarSite } from "../lib/servidor/site.js";
import { lerDominio } from "../lib/site.js";
import { lerMedida } from "../lib/aluno.js";
import { novoBloco, novoId } from "../lib/treino.js";

const T0 = new Date("2026-12-30T15:00:00Z"), DIA = 86_400_000, em = (n) => ({ agora: new Date(T0.getTime() + n * DIA) });
const codigoDe = (l) => new URL(l).searchParams.get("codigo");
let gestao, id, api, mp;
const publico = async () => (await listarAlunos(banco, gestao)).find((a) => a.id === id).publico;
const novo = async (nome = "Bia Souza") => (await salvarAluno(banco, gestao, { nome, telefone: "", nota: "", treinos: [] })).id;
const cobrancas = async (q = em(0)) => (await men.lerMensalidades(banco, gestao, q)).cobrancas;

before(async () => {
  migrar();
  // Um Mercado Pago de mentira: `mp.pagamentos` é o que ele responde.
  api = createServer(async (req, res) => {
    let corpo = ""; for await (const p of req) corpo += p;
    const u = new URL(req.url, "http://x"), manda = (s, j) => { res.writeHead(s, { "content-type": "application/json" }); res.end(JSON.stringify(j)); };
    mp.pedidos.push({ caminho: u.pathname, auth: req.headers.authorization, corpo: corpo && JSON.parse(corpo) });
    if (mp.cai) return manda(500, {});
    if (!req.headers.authorization.startsWith("Bearer APP_USR-")) return manda(401, {});
    if (u.pathname === "/users/me") return manda(200, { nickname: "ACADEMIAUM" });
    if (u.pathname === "/checkout/preferences") return manda(201, { init_point: mp.url });
    if (u.pathname === "/v1/payments/search") return manda(200, { results: mp.pagamentos.filter((p) => p.external_reference === u.searchParams.get("external_reference")) });
    const p = mp.pagamentos.find((x) => `/v1/payments/${x.id}` === u.pathname);
    return p ? manda(200, p) : manda(404, {});
  }).listen(0);
  await new Promise((ok) => api.once("listening", ok));
  process.env.MP_API = `http://localhost:${api.address().port}`;
});
beforeEach(async () => {
  mp = { pedidos: [], pagamentos: [], url: "https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=1" };
  process.env.COFRE_CHAVE = "c".repeat(40); process.env.APP_URL = "https://app.teste";
  await comGestao();
  await banco.plano.deleteMany(); await banco.contaMP.deleteMany();
  gestao = await lerSessao(banco, (await entrar(banco, { email: "helena@um.com", senha: SENHA })).codigo);
  id = await novo();
});
after(async () => { api.close(); await banco.$disconnect(); });

async function matriculado({ valor = "100", dia = 5, taxa = "" } = {}) {
  assert.ok((await men.salvarPlanoDeAluno(banco, gestao, { nome: "Mensal", valor }, em(0))).ok);
  const { planos } = await men.lerMensalidades(banco, gestao, em(0));
  assert.deepEqual(await men.matricular(banco, gestao, { aluno: id, plano: planos[0].id, dia, taxa }, em(0)), { ok: true });
  return planos[0].id;
}

test("MEN-02 a 04: plano, taxa e cobrança que aparece sozinha", async () => {
  const plano = await matriculado({ taxa: "50,00" });
  assert.deepEqual((await cobrancas()).map((c) => [c.titulo, c.centavos, c.venceEm, c.situacao]), [["Taxa de matrícula", 5000, "2026-12-30", "aberta"]]);
  await men.salvarPlanoDeAluno(banco, gestao, { id: plano, nome: "Mensal", valor: "120" }, em(10));
  const l = (await cobrancas(em(40))).filter((c) => c.titulo.startsWith("Mens"));
  assert.deepEqual(l.map((c) => [c.titulo, c.centavos, c.situacao]), [["Mensalidade de janeiro de 2027", 10000, "atrasada"], ["Mensalidade de fevereiro de 2027", 12000, "atrasada"]]);
  assert.equal(await men.contarAlunosAtrasados(banco, gestao, "2027-02-08", em(40)), 1);
  assert.match((await men.tirarPlanoDeAluno(banco, gestao, { id: plano })).erro, /Há aluno/);
  await men.matricular(banco, gestao, { aluno: id, plano: "", dia: 5 }, em(40));
  assert.equal((await cobrancas(em(100))).length, 3);
  for (const d of [{ dia: 29 }, { dia: 5, taxa: "abc" }, { dia: 5, plano: "x" }]) assert.ok((await men.matricular(banco, gestao, { aluno: id, plano, ...d })).erro);
});

test("MEN-04, critério 2: arquivado não gera cobrança e a volta não cobra o tempo fora", async () => {
  await matriculado();
  await arquivarAluno(banco, gestao, { id }, em(10)); // já nasceu a de janeiro
  assert.equal((await cobrancas(em(100))).length, 1);
  await arquivarAluno(banco, gestao, { id, volta: true }, em(100)); // 09/04/2027
  assert.deepEqual((await cobrancas(em(140))).map((c) => c.venceEm), ["2027-01-05", "2027-05-05"]);
});

test("MEN-01, 05 e GER-07: só a gestão da própria academia", async () => {
  await matriculado({ taxa: "50" });
  const [c] = await cobrancas(), prof = { ...gestao, papel: "PROFESSOR" };
  assert.equal(await men.lerMensalidades(banco, prof), null);
  const outra = await abrirAcademia(banco, gestao, { nome: "B" });
  assert.ok(outra.erro); // não é da equipe
  const b = (await banco.academia.create({ data: { nome: "B" } })).id, deB = { ...gestao, academiaId: b };
  assert.ok((await men.marcarCobranca(banco, deB, { id: c.id, acao: "pagar", forma: "pix" })).erro);
  assert.ok((await men.marcarCobranca(banco, gestao, { id: c.id, acao: "pagar", forma: "online" })).erro);
  await men.marcarCobranca(banco, gestao, { id: c.id, acao: "pagar", forma: "dinheiro" }, em(0));
  let r = await men.lerMensalidades(banco, gestao, em(0));
  assert.deepEqual([r.recebido, r.aberto, r.cobrancas[0].forma], [5000, 0, "dinheiro"]);
  assert.ok((await men.marcarCobranca(banco, gestao, { id: c.id, acao: "dispensar" })).erro);
  await men.marcarCobranca(banco, gestao, { id: c.id, acao: "desfazer" });
  await men.marcarCobranca(banco, gestao, { id: c.id, acao: "dispensar" });
  assert.equal((await cobrancas()).length, 0);
  assert.equal((await men.abrirCobranca(banco, c.id)).situacao, "dispensada");
  assert.ok((await apagarAluno(banco, gestao, { id })).ok);
  assert.equal(await banco.parcela.count(), 0); // MEN-09
});

test("MEN-06 e 07: a página da cobrança mostra só o necessário", async () => {
  await matriculado({ taxa: "50" });
  const [c] = await cobrancas();
  assert.equal((await men.abrirCobranca(banco, c.id)).pix, null);
  assert.ok((await men.salvarPix(banco, gestao, { chave: "pix@um.com", nome: "Academia Um", cidade: "São Paulo" })).ok);
  const p = await men.abrirCobranca(banco, c.id, em(0));
  assert.equal(p.nome, "Bia"); assert.match(p.pix, /^000201.*540550\.00/); assert.ok(!JSON.stringify(p).includes("Souza"));
  await men.marcarCobranca(banco, gestao, { id: c.id, acao: "pagar", forma: "pix" });
  const q = await men.abrirCobranca(banco, c.id);
  assert.deepEqual([q.situacao, q.pix, q.online], ["paga", null, false]); // critério 3
  for (const ruim of ["x", null, c.id.replace(/.$/, "z")]) assert.equal(await men.abrirCobranca(banco, ruim), null);
});

const CHAVE = "APP_USR-1234567890123456-segredo";
test("PAG-03: a chave fica cifrada, e sem o cofre não liga", async () => {
  assert.deepEqual(await pag.contaDaAcademia(banco, gestao, { chave: CHAVE }), { ok: true });
  const c = await banco.contaMP.findUnique({ where: { dono: gestao.academiaId } });
  assert.ok(!c.chave.includes("segredo")); assert.equal(pag.decifrar(c.chave), CHAVE); assert.equal(c.nome, "ACADEMIAUM");
  assert.deepEqual((await men.lerMensalidades(banco, gestao)).mp, { nome: "ACADEMIAUM" });
  assert.match((await pag.contaDaAcademia(banco, gestao, { chave: "123" })).erro, /Access Token/);
  assert.match((await pag.contaDaAcademia(banco, gestao, { chave: "TEST-1234567890123456-xxxxxx" })).erro, /não aceitou/);
  assert.ok((await pag.contaDaEquipe(banco, gestao, { chave: CHAVE })).erro);
  await pag.contaDaAcademia(banco, gestao, { desliga: true });
  delete process.env.COFRE_CHAVE;
  assert.match((await pag.contaDaAcademia(banco, gestao, { chave: CHAVE })).erro, /cofre/);
  await banco.conta.update({ where: { id: gestao.id }, data: { papel: "PROFESSOR" } });
  process.env.COFRE_CHAVE = "c".repeat(40);
  assert.ok((await pag.contaDaAcademia(banco, gestao, { chave: CHAVE })).erro);
});

test("PAG-01, 04 a 06: só vale o que o Mercado Pago confirma", async () => {
  await matriculado({ taxa: "50" });
  await pag.contaDaAcademia(banco, gestao, { chave: CHAVE });
  const [c] = await cobrancas(), ref = `p-${c.id}`, ve = () => banco.parcela.findUnique({ where: { id: c.id } });
  assert.deepEqual(await pag.abrirPagamento(banco, ref), { ok: true, url: mp.url });
  const { corpo } = mp.pedidos.at(-1);
  assert.deepEqual([corpo.external_reference, corpo.items[0].unit_price, corpo.notification_url], [ref, 50, `https://app.teste/m/aviso?ref=${ref}`]);
  mp.url = "https://mercadopago.com.golpe.io/x";
  assert.ok((await pag.abrirPagamento(banco, ref)).erro);
  // Critério 1: aviso falso, pagamento de outra cobrança, moeda e valor errados (critério 2).
  await pag.conferirPagamento(banco, ref, { pagamento: "999" });
  const bom = { id: 7, status: "approved", currency_id: "BRL", transaction_amount: 50, external_reference: ref };
  for (const ruim of [{ external_reference: "p-outra" }, { currency_id: "ARS" }, { transaction_amount: 49.99 }, { transaction_amount_refunded: 10 }, { status: "pending" }]) {
    mp.pagamentos = [{ ...bom, ...ruim }];
    await pag.conferirPagamento(banco, ref, { pagamento: "7" });
    assert.equal((await ve()).pagaEm, null);
  }
  mp.pagamentos = [bom];
  await pag.conferirPagamento(banco, ref); // sem o número: acha pela referência
  assert.deepEqual([(await ve()).forma, (await ve()).pagamento, !!(await ve()).pagaEm], ["online", "7", true]);
  assert.ok((await pag.abrirPagamento(banco, ref)).erro);
  mp.cai = true;
  await assert.rejects(pag.conferirPagamento(banco, ref));
  assert.ok((await ve()).pagaEm);
  mp.cai = false; mp.pagamentos = [{ ...bom, status: "refunded" }];
  await pag.conferirPagamento(banco, ref, { pagamento: "7" });
  assert.deepEqual([(await ve()).pagaEm, (await ve()).pagamento], [null, null]);
  // Marcada à mão: a devolução não reabre, e o pagamento em dobro aparece.
  await men.marcarCobranca(banco, gestao, { id: c.id, acao: "pagar", forma: "dinheiro" });
  mp.pagamentos = [{ ...bom, id: 8 }];
  await pag.conferirPagamento(banco, ref);
  assert.equal((await cobrancas()).find((x) => x.id === c.id).dobro, true);
  mp.pagamentos = [{ ...bom, id: 8, status: "charged_back" }];
  await pag.conferirPagamento(banco, ref);
  assert.deepEqual([(await ve()).forma, (await ve()).pagamento, !!(await ve()).pagaEm], ["dinheiro", null, true]);
});

test("PAG-01: a mensalidade da academia usa a conta da equipe", async () => {
  await banco.conta.update({ where: { id: gestao.id }, data: { equipe: true } });
  await pag.contaDaEquipe(banco, gestao, { chave: CHAVE });
  await salvarPlano(banco, gestao, { nome: "P", valor: "99,90", tvs: 2 });
  const { planos } = await lerPlanos(banco, gestao);
  await escolherPlano(banco, gestao, { academia: gestao.academiaId, plano: planos[0].id, dia: 5 }, em(0));
  const c = await lerCobranca(banco, gestao, em(10)), m = c.mensalidades[0], ref = `m-${m.id}`;
  assert.equal(c.online, true);
  assert.ok((await pag.abrirPagamento(banco, ref, { academiaId: "outra" })).erro);
  assert.ok((await pag.abrirPagamento(banco, ref, { academiaId: gestao.academiaId })).ok);
  mp.pagamentos = [{ id: 5, status: "approved", currency_id: "BRL", transaction_amount: 99.9, external_reference: ref }];
  await pag.conferirPagamento(banco, ref, { pagamento: "5" });
  assert.equal((await lerPlanos(banco, gestao, em(10))).mensalidades[0].forma, "online");
  await marcarPaga(banco, gestao, { id: m.id, paga: false });
  assert.equal((await banco.mensalidade.findFirst()).pagamento, null);
});

const abrirConta = async (aluno, email = "bia@x.com", senha = "senha-da-bia", q = em(0)) => area.criarAcesso(banco, { codigo: codigoDe((await area.linkDeAcesso(banco, gestao, { id: aluno }, q)).link), email, senha }, q);
test("ARE-01 a 05 e 10: link de uso único, login e academia certa", async () => {
  const { link } = await area.linkDeAcesso(banco, gestao, { id }, em(0)), codigo = codigoDe(link);
  assert.equal(await area.lerAcesso(banco, codigo, em(8)), null);
  assert.deepEqual(await area.lerAcesso(banco, codigo, em(1)), { nome: "Bia", email: "", academia: "Academia Um" });
  assert.ok((await area.criarAcesso(banco, { codigo, email: "bia@x.com", senha: "curta" }, em(1))).erro);
  const um = await area.criarAcesso(banco, { codigo, email: " Bia@X.com", senha: "senha-da-bia" }, em(1));
  assert.equal((await area.lerSessaoDeAluno(banco, um.codigo, em(1))).id, id);
  assert.ok((await area.criarAcesso(banco, { codigo, email: "bia@x.com", senha: "senha-da-bia" }, em(1))).erro); // critério 2
  assert.ok(!("senhaHash" in (await area.lerSessaoDeAluno(banco, um.codigo, em(1)))));
  assert.equal(await lerSessao(banco, um.codigo), null); // ARE-04
  assert.ok((await entrar(banco, { email: "bia@x.com", senha: "senha-da-bia" })).erro);
  const dois = await novo("Caio");
  assert.match((await abrirConta(dois)).erro, /já usa/);
  const b = await banco.academia.create({ data: { nome: "Academia B" } }), deB = await banco.aluno.create({ data: { academiaId: b.id, nome: "Bia Souza", publico: "b".repeat(24) } });
  assert.ok((await area.linkDeAcesso(banco, gestao, { id: deB.id })).erro);
  await area.criarAcesso(banco, { codigo: codigoDe((await area.linkDeAcesso(banco, { ...gestao, academiaId: b.id }, { id: deB.id })).link), email: "bia@x.com", senha: "senha-da-bia" });
  const r = await area.entrarAluno(banco, { email: "bia@x.com", senha: "senha-da-bia" });
  assert.deepEqual(r.escolha.map((a) => a.nome).sort(), ["Academia B", "Academia Um"]);
  assert.ok((await area.entrarAluno(banco, { email: "bia@x.com", senha: "senha-da-bia", aluno: deB.id })).ok);
  assert.ok((await area.entrarAluno(banco, { email: "bia@x.com", senha: "senha-da-bia", aluno: dois })).escolha);
  await arquivarAluno(banco, gestao, { id }, em(1));
  assert.equal(await area.lerSessaoDeAluno(banco, um.codigo, em(1)), null);
  await area.entrarAluno(banco, { email: "bia@x.com", senha: "senha-da-bia" }); // agora só a B
  for (let i = 0; i < 5; i++) assert.match((await area.entrarAluno(banco, { email: "bia@x.com", senha: "errada-123" })).erro, /não conferem/);
  assert.match((await area.entrarAluno(banco, { email: "bia@x.com", senha: "senha-da-bia" })).erro, /15 minutos/);
});

test("ARE-06, 07 e ALN-12: treino terminado e evolução", async () => {
  const t = (await criarTreino(banco, gestao, { nome: "Pernas" })).id;
  assert.ok((await salvarTreino(banco, gestao, { id: t, versao: 1, nome: "Pernas", modalidade: "Geral", blocos: [novoBloco({ nome: "A", formato: "Séries", minutos: null, exercicios: [{ id: novoId(), nome: "Agachamento", prescricao: "4x10" }] })] })).versao);
  await salvarAluno(banco, gestao, { id, nome: "Bia Souza", telefone: "", nota: "", treinos: [t] });
  const p = await publico();
  assert.ok((await terminarTreino(banco, { publico: p, treino: "x" })).erro);
  for (const n of [0, 0, 1]) assert.ok((await terminarTreino(banco, { publico: p, treino: t }, em(n))).ok);
  assert.deepEqual((await fichaDoAluno(banco, p, em(1))).feitos, { hoje: [t], mes: 2 });
  await terminarTreino(banco, { publico: p, treino: t, desfaz: true }, em(1));
  await anotarCarga(banco, { publico: p, chave: "agachamento", peso: "40" }, em(0));
  await anotarCarga(banco, { publico: p, chave: "agachamento", peso: "45" }, em(5));
  assert.equal((await cargasDoAluno(banco, gestao, { id }, em(5))).treinou, 1);
  const a = await area.lerArea(banco, await banco.aluno.findUnique({ where: { id }, include: { academia: true } }), em(5));
  assert.deepEqual(a.feitos, [{ dia: "2026-12-30", nome: "Pernas" }]);
  assert.deepEqual(a.evolucao, [{ nome: "Agachamento", pontos: [["2026-12-30", 400], ["2027-01-04", 450]] }]);
});

test("ARE-08 e 09: medida só com autorização, e sai junto com ela", async () => {
  const guarda = (d) => area.salvarMedida(banco, gestao, { id, ...d }, em(0)), aluno = { id };
  assert.match((await guarda({ peso: "70" })).erro, /autorizou/); // critério 1
  await area.autorizarMedidas(banco, aluno, { sim: true }, em(0));
  assert.deepEqual(await guarda({ peso: "72,5", altura: "1,75", gordura: "" }), { ok: true });
  const m = (await area.medidasDoAluno(banco, gestao, { id })).medidas[0];
  assert.deepEqual([m.dia, m.peso, m.altura, m.gordura], ["2026-12-30", 725, 1750, null]);
  for (const d of [{}, { peso: "5" }, { peso: "abc" }, { peso: "70", dia: "2027-01-15" }]) assert.ok((await guarda(d)).erro, JSON.stringify(d));
  assert.ok((await area.salvarMedida(banco, { ...gestao, academiaId: "outra" }, { id, peso: "70" })).erro);
  assert.ok(!JSON.stringify(await fichaDoAluno(banco, await publico())).includes("725"));
  await area.autorizarMedidas(banco, aluno, { sim: false });
  assert.equal(await banco.medida.count(), 0);
  assert.equal(lerMedida("altura", "175"), 1750); assert.equal(lerMedida("peso", "1e3"), undefined);
});

test("SIT-09 e 10: domínio próprio só abre depois que a equipe liga", async () => {
  for (const [v, n] of [["https://WWW.Forca.com.br/x", "forca.com.br"], ["", ""], ["forca", null], ["a b.com", null], ["x.vercel.app", null], ["-a.com", null]]) assert.equal(lerDominio(v), n, v);
  assert.match((await pedirDominio(banco, gestao, { dominio: "forca.com.br" })).erro, /Salve/);
  assert.ok((await salvarSite(banco, gestao, { endereco: "forca", noAr: true })).ok);
  assert.ok((await pedirDominio(banco, gestao, { dominio: "www.forca.com.br" })).ok);
  assert.equal(await abrirSite(banco, "forca.com.br"), null);
  assert.ok((await ligarDominio(banco, gestao, { academia: gestao.academiaId, dominio: "forca.com.br", noAr: true })).erro);
  await banco.conta.update({ where: { id: gestao.id }, data: { equipe: true } });
  assert.equal((await listarDominios(banco, gestao)).length, 1);
  assert.ok((await ligarDominio(banco, gestao, { academia: gestao.academiaId, dominio: "forca.com.br", dns: "A 1.2.3.4", noAr: true })).ok);
  assert.equal((await abrirSite(banco, "www.forca.com.br")).endereco, "forca");
  await salvarSite(banco, gestao, { endereco: "forca", noAr: false });
  assert.equal(await abrirSite(banco, "forca.com.br"), null);
  const b = await banco.academia.create({ data: { nome: "B" } });
  await banco.site.create({ data: { academiaId: b.id, endereco: "b-site" } });
  await banco.vinculo.create({ data: { academiaId: b.id, contaId: gestao.id, papel: "GESTAO", situacao: "ATIVA" } });
  assert.match((await pedirDominio(banco, { ...gestao, academiaId: b.id }, { dominio: "forca.com.br" })).erro, /outra academia/);
  await pedirDominio(banco, gestao, { dominio: "nova.com.br" });
  assert.equal((await banco.site.findUnique({ where: { academiaId: gestao.academiaId } })).dominioNoAr, false);
});
