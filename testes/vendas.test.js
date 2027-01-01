import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { banco, migrar, comGestao, SENHA } from "./apoio.js";
import { entrar, lerSessao } from "../lib/servidor/acesso.js";
import { assinar, cancelarAssinatura, conferirCartao, conferirCartoes, desligarCartao } from "../lib/servidor/assinatura.js";
import { aVencer, contarAtrasadas, contarAVencer, contratar, escolherPlano, lerCobranca, lerPlanos, marcarPaga, salvarDados, salvarPlano, salvarRegra } from "../lib/servidor/cobranca.js";
import { abrirAcademia, listarAcademias } from "../lib/servidor/equipe.js";
import * as area from "../lib/servidor/area.js";
import * as nota from "../lib/servidor/nota.js";
import * as pag from "../lib/servidor/pagamento.js";
import { salvarAluno } from "../lib/servidor/alunos.js";
import { conectarTV, sinal } from "../lib/servidor/tvs.js";
import { avisarIndicacoes, novidadeDeIndicacao } from "../lib/servidor/indicacao.js";
import { lerPronto, marcarPronto } from "../lib/servidor/pronto.js";
import * as ven from "../lib/servidor/vendas.js";
import { limparDocumento } from "../lib/cobranca.js";

const T0 = new Date("2026-12-30T15:00:00Z"), DIA = 86_400_000, em = (n) => ({ agora: new Date(T0.getTime() + n * DIA) });
const CHAVE = "APP_USR-1234567890123456-segredo", TOKEN = "token-da-focus-123456";
let gestao, id, api, mp, fx;
const casa = () => banco.academia.findUnique({ where: { id }, include: { assinatura: true } });
const mensal = () => banco.mensalidade.findMany({ where: { academiaId: id }, orderBy: { mes: "asc" } });

before(async () => {
  migrar();
  // Mercado Pago e Focus NFe de mentira, no mesmo servidor.
  api = createServer(async (req, res) => {
    let corpo = ""; for await (const p of req) corpo += p;
    corpo = corpo && JSON.parse(corpo);
    const u = new URL(req.url, "http://x"), manda = (s, j) => { res.writeHead(s, { "content-type": "application/json" }); res.end(JSON.stringify(j)); }, cam = u.pathname;
    if (cam.startsWith("/v2/nfsen")) {
      fx.pedidos.push({ metodo: req.method, auth: req.headers.authorization, corpo });
      if (fx.cai) return manda(500, {});
      if (req.method === "POST") { if (fx.recusa) return manda(422, { codigo: "requisicao_invalida", mensagem: "CNPJ inválido" }); if (fx.some) { req.socket.destroy(); fx.notas[u.searchParams.get("ref")] ??= fx.some; return; } fx.notas[u.searchParams.get("ref")] = { status: "processando_autorizacao" }; return manda(202, { status: "processando_autorizacao" }); }
      const n = fx.notas[cam.split("/").pop()];
      return n ? manda(200, n) : manda(404, {});
    }
    mp.pedidos.push({ metodo: req.method, cam, corpo });
    if (mp.cai) return manda(500, {});
    if (cam === "/users/me") return manda(200, { nickname: "EU" });
    if (cam === "/preapproval") { const a = { ...corpo, id: `pre${mp.criadas.length + 1}`, init_point: "https://www.mercadopago.com.br/subscriptions/checkout?preapproval_id=1" }; mp.criadas.push(a); return manda(201, a); }
    if (cam === "/authorized_payments/search") { const t = mp.cobrancas.filter((c) => c.preapproval_id === u.searchParams.get("preapproval_id")), o = Number(u.searchParams.get("offset")); return manda(200, { paging: { total: t.length }, results: t.slice(o, o + 15) }); }
    const a = mp.criadas.find((x) => cam === `/preapproval/${x.id}`);
    if (a) { if (req.method === "PUT") { if (corpo.status) a.status = corpo.status; if (corpo.auto_recurring) Object.assign(a.auto_recurring, corpo.auto_recurring); } return manda(200, a); }
    const p = mp.pagamentos.find((x) => cam === `/v1/payments/${x.id}`);
    return p ? manda(200, p) : manda(404, {});
  }).listen(0);
  await new Promise((ok) => api.once("listening", ok));
  process.env.MP_API = process.env.FOCUS_API = `http://localhost:${api.address().port}`;
});
beforeEach(async () => {
  mp = { pedidos: [], criadas: [], cobrancas: [], pagamentos: [] }; fx = { pedidos: [], notas: {} };
  process.env.COFRE_CHAVE = "c".repeat(40); process.env.APP_URL = "https://app.teste";
  await banco.academia.updateMany({ data: { planoId: null } });
  await banco.plano.deleteMany(); await banco.contaMP.deleteMany(); await banco.configDeNota.deleteMany(); await banco.paginaDeVenda.deleteMany(); await banco.pedidoDeTeste.deleteMany(); await banco.regraDeTeste.deleteMany();
  await comGestao();
  await banco.conta.updateMany({ data: { equipe: true } });
  gestao = await lerSessao(banco, (await entrar(banco, { email: "helena@um.com", senha: SENHA })).codigo);
  id = gestao.academiaId;
});
after(async () => { api.close(); await banco.$disconnect(); });

// Vence no dia 5; a primeira é a de janeiro.
async function comPlano(valor = "100") {
  assert.ok((await salvarPlano(banco, gestao, { nome: "Básico", valor, tvs: "2" }, em(0))).ok);
  const plano = (await banco.plano.findFirst()).id;
  assert.ok((await escolherPlano(banco, gestao, { academia: id, plano, dia: 5 }, em(0))).ok);
  gestao = { ...gestao, academia: await casa() };
  return plano;
}
const pagou = (n, dia, centavos = 10000, status = "approved") => { mp.cobrancas.push({ id: n, preapproval_id: "pre1", debit_date: `${dia}T12:00:00.000Z`, payment: { id: 100 + n, status } }); mp.pagamentos.push({ id: 100 + n, status, currency_id: "BRL", transaction_amount: centavos / 100 }); };
async function comCartao() {
  const plano = await comPlano();
  assert.ok((await pag.contaDaEquipe(banco, gestao, { chave: CHAVE })).ok);
  assert.match((await assinar(banco, gestao, { email: "eu@um.com" }, em(1))).url, /mercadopago/);
  return plano;
}

test("COB-15: o teste conta da primeira TV, ou começa sozinho depois de 30 dias", async () => {
  assert.ok((await abrirAcademia(banco, gestao, { nome: "Nova", dias: "10", contato: "(11) 99999-8888" }, em(0))).ok);
  let n = await banco.academia.findFirst({ where: { nome: "Nova" } });
  assert.deepEqual([n.testeDias, n.testeAte, n.contato], [10, "2027-02-08", "5511999998888"]);
  assert.deepEqual((({ tipo, espera }) => [tipo, espera])((await listarAcademias(banco, gestao, em(0))).find((a) => a.nome === "Nova").situacao), ["teste", 10]);
  await banco.vinculo.create({ data: { academiaId: n.id, contaId: gestao.id, papel: "GESTAO", situacao: "ATIVA" } });
  const liga = async (nome, q) => { const c = await sinal(banco, {}, q); return conectarTV(banco, { ...gestao, academiaId: n.id }, { nome, codigo: c.codigo }, q); };
  assert.ok((await liga("A", em(5))).ok);
  n = await banco.academia.findUnique({ where: { id: n.id } });
  assert.deepEqual([n.testeDias, n.testeAte], [null, "2027-01-14"]);
  assert.ok((await liga("B", em(8))).ok);
  assert.equal((await banco.academia.findUnique({ where: { id: n.id } })).testeAte, "2027-01-14"); // a segunda não muda nada
  // Conectou no fim da espera: não passa do limite.
  await banco.academia.update({ where: { id: n.id }, data: { testeDias: 10, testeAte: "2027-02-08" } });
  await banco.tV.deleteMany({ where: { academiaId: n.id } });
  await liga("C", em(38));
  assert.equal((await banco.academia.findUnique({ where: { id: n.id } })).testeAte, "2027-02-08");
  // Contratar antes da TV: paga depois dos dias de teste, sem os 30 de espera.
  await banco.academia.update({ where: { id: n.id }, data: { testeDias: 10, testeAte: "2027-02-08" } });
  await salvarPlano(banco, gestao, { nome: "P", valor: "10", tvs: "2" });
  assert.ok((await contratar(banco, { ...gestao, academiaId: n.id }, { plano: (await banco.plano.findFirst()).id, dia: 20 }, em(0))).ok);
  n = await banco.academia.findUnique({ where: { id: n.id } });
  assert.deepEqual([n.cobraDesde, n.testeDias, !!n.contratouEm], ["2027-01", null, true]);
});

test("COB-16: plano reservado só serve e só aparece para a academia dele", async () => {
  await abrirAcademia(banco, gestao, { nome: "Outra" }, em(0));
  const outra = (await banco.academia.findFirst({ where: { nome: "Outra" } })).id;
  assert.ok((await salvarPlano(banco, gestao, { nome: "Amigo", valor: "10", tvs: "2", reservado: outra })).ok);
  const p = await banco.plano.findFirst();
  assert.match((await escolherPlano(banco, gestao, { academia: id, plano: p.id, dia: 5 }, em(0))).erro, /Escolha/);
  assert.match((await abrirAcademia(banco, gestao, { nome: "Terceira", plano: p.id }, em(0))).erro, /Escolha/);
  await banco.academia.update({ where: { id }, data: { testeAte: "2027-01-10" } });
  assert.deepEqual((await lerCobranca(banco, gestao, em(0))).planos, []);
  assert.match((await contratar(banco, gestao, { plano: p.id, dia: 5 }, em(0))).erro, /Escolha/);
  assert.equal((await ven.abrirPagina(banco, gestao)).planos.length, 0);
  assert.ok((await escolherPlano(banco, gestao, { academia: outra, plano: p.id, dia: 5 }, em(0))).ok);
  assert.match((await salvarPlano(banco, gestao, { id: p.id, nome: "Amigo", valor: "10", tvs: "2", reservado: id })).erro, /Outra academia/);
  assert.ok((await salvarPlano(banco, gestao, { nome: "X", valor: "10", tvs: "2", reservado: "nada" })).erro);
});

test("COB-17 e 18: aviso 3 dias antes, e dados da contratação conferidos", async () => {
  await comPlano();
  await lerCobranca(banco, gestao, em(3)); // 02/01
  assert.equal(await aVencer(banco, gestao, "2027-01-01"), null);
  assert.deepEqual(await aVencer(banco, gestao, "2027-01-02"), { venceEm: "2027-01-05", centavos: 10000 });
  assert.equal((await aVencer(banco, gestao, "2027-01-05")).venceEm, "2027-01-05");
  assert.equal(await aVencer(banco, gestao, "2027-01-06"), null);
  assert.equal(await aVencer(banco, { ...gestao, papel: "PROFESSOR" }, "2027-01-02"), null);
  assert.equal(await contarAVencer(banco, gestao, "2027-01-02"), 1);
  assert.equal(await contarAVencer(banco, { ...gestao, equipe: false }, "2027-01-02"), 0);
  assert.deepEqual(["529.982.247-25", "11.222.333/0001-81", "12.ABC.345/01DE-35", "", "111.111.111-11", "11.222.333/0001-80", "abc"].map(limparDocumento), ["52998224725", "11222333000181", "12ABC34501DE35", "", null, null, null]);
  for (const mau of [{ contato: "12" }, { documento: "123" }, { documento: "52998224725" }, { emailNota: "x" }]) assert.ok((await salvarDados(banco, gestao, mau)).erro, JSON.stringify(mau));
  assert.ok((await salvarDados(banco, gestao, { contato: "11999998888", documento: "11.222.333/0001-81", razao: "Um Ltda", emailNota: "N@um.com" })).ok);
  assert.deepEqual((await lerCobranca(banco, gestao, em(3))).dados, { contato: "5511999998888", razao: "Um Ltda", documento: "11222333000181", emailNota: "n@um.com" });
  await banco.conta.updateMany({ data: { equipe: false } });
  assert.match((await salvarDados(banco, gestao, { academia: "outra", razao: "X" })).erro, /equipe/);
});

test("PAG-08: o cartão começa na próxima mensalidade aberta, e nunca há dois", async () => {
  await comPlano();
  assert.match((await assinar(banco, gestao, { email: "eu@um.com" }, em(1))).erro, /desligado/);
  await pag.contaDaEquipe(banco, gestao, { chave: CHAVE });
  assert.ok((await assinar(banco, gestao, { email: "x" }, em(1))).erro);
  assert.ok((await assinar(banco, { ...gestao, id: "nao" }, { email: "eu@um.com" }, em(1))).erro);
  const [r1, r2] = await Promise.all([1, 2].map(() => assinar(banco, gestao, { email: "eu@um.com" }, em(1))));
  assert.deepEqual([r1.ok, r2.ok, mp.criadas.length], [true, true, 1]); // dois cliques, uma assinatura
  const [a] = mp.criadas;
  assert.deepEqual([a.auto_recurring.start_date, a.auto_recurring.transaction_amount, a.external_reference, a.status, a.back_url], ["2027-01-05T12:00:00.000Z", 100, `a-${id}`, "pending", "https://app.teste/sistema/plano?cartao=1"]);
  await assinar(banco, gestao, { email: "outro@um.com" }, em(1)); // o link velho morre
  assert.deepEqual(mp.criadas.map((x) => x.status), ["cancelled", "pending"]);
  mp.criadas[1].status = "authorized";
  assert.match((await assinar(banco, gestao, { email: "outro@um.com" }, em(1))).erro, /já está ligado/);
  assert.equal((await casa()).assinatura.situacao, "authorized");
  assert.match((await pag.contaDaEquipe(banco, gestao, { desliga: true })).erro, /cartão automático/);
});

test("PAG-08: mês já pago não é cobrado de novo", async () => {
  await comPlano(); await pag.contaDaEquipe(banco, gestao, { chave: CHAVE });
  await lerCobranca(banco, gestao, em(3));
  await marcarPaga(banco, gestao, { id: (await mensal())[0].id, paga: true }, em(3));
  await assinar(banco, gestao, { email: "eu@um.com" }, em(3));
  assert.equal(mp.criadas[0].auto_recurring.start_date, "2027-02-05T12:00:00.000Z");
});

test("PAG-09 e 10: o pagamento confirmado baixa o mês certo; recusa e devolução aparecem", async () => {
  await comCartao(); mp.criadas[0].status = "authorized";
  await conferirCartao(banco, id, em(3));
  assert.equal((await casa()).assinatura.situacao, "authorized");
  assert.equal(await aVencer(banco, gestao, "2027-01-02"), null);
  assert.deepEqual([await contarAtrasadas(banco, gestao, "2027-01-07", em(8)), await contarAtrasadas(banco, gestao, "2027-01-09", em(10))], [0, 1]);
  pagou(1, "2027-01-05");
  await conferirCartao(banco, id, em(7)); await conferirCartao(banco, id, em(7));
  assert.deepEqual((await mensal()).map((m) => [m.mes, m.forma, m.pagamento]), [["2027-01", "online", "101"]]);
  pagou(2, "2027-02-05", 10000, "rejected");
  await conferirCartao(banco, id, em(38));
  assert.equal((await lerCobranca(banco, gestao, em(38))).cartao.falhou, true);
  assert.equal(await contarAtrasadas(banco, gestao, "2027-02-06", em(38)), 1);
  mp.cobrancas[0].payment.status = "refunded";
  await conferirCartao(banco, id, em(39));
  assert.deepEqual((await mensal()).map((m) => !!m.pagaEm), [false, false]);
  mp.cai = true;
  await assert.rejects(conferirCartao(banco, id, em(39)));
  await conferirCartoes(banco, em(39)); // a rotina anota e segue
  assert.equal((await casa()).assinatura.situacao, "authorized");
});

test("PAG-09: pago por fora no mesmo mês vira aviso de dobro, e valor menor não baixa", async () => {
  await comCartao(); mp.criadas[0].status = "authorized";
  await lerCobranca(banco, gestao, em(3));
  await marcarPaga(banco, gestao, { id: (await mensal())[0].id, paga: true }, em(3));
  pagou(1, "2027-01-05");
  await conferirCartao(banco, id, em(7));
  assert.equal((await lerPlanos(banco, gestao, em(7))).mensalidades[0].dobro, true);
  pagou(2, "2027-02-05", 50);
  await conferirCartao(banco, id, em(38));
  assert.equal((await mensal())[1].pagaEm, null);
});

test("PAG-10 e 11: o valor segue o plano, e sem plano o cartão é cancelado", async () => {
  const plano = await comCartao(); mp.criadas[0].status = "authorized";
  await conferirCartao(banco, id, em(3)); // nasce a de janeiro, com 100
  await salvarPlano(banco, gestao, { id: plano, nome: "Básico", valor: "150", tvs: "2" }, em(3));
  await conferirCartao(banco, id, em(3));
  assert.equal(mp.criadas[0].auto_recurring.transaction_amount, 100);
  pagou(1, "2027-01-05");
  await conferirCartao(banco, id, em(7));
  assert.equal(mp.criadas[0].auto_recurring.transaction_amount, 150);
  assert.match((await escolherPlano(banco, gestao, { academia: id, plano, dia: 9 }, em(7))).erro, /dia 5/);
  mp.cai = true;
  assert.match((await escolherPlano(banco, gestao, { academia: id, plano: "isenta" }, em(7))).erro, /não respondeu/);
  assert.equal((await casa()).planoId, plano); // sem cancelar lá, nada muda aqui
  mp.cai = false;
  assert.ok((await escolherPlano(banco, gestao, { academia: id, plano: "isenta" }, em(7))).ok);
  assert.deepEqual([mp.criadas[0].status, (await casa()).assinatura.situacao], ["cancelled", "cancelled"]);
  assert.deepEqual(await cancelarAssinatura(banco, id), { ok: true });
  assert.ok((await desligarCartao(banco, { ...gestao, id: "nao" })).erro);
});

const CONFIG = { chave: TOKEN, cnpj: "11.222.333/0001-81", municipio: "3550308", simples: "2", servico: "01.05.01", descricao: "Licença de uso", producao: true };
async function pago() {
  await comPlano(); await lerCobranca(banco, gestao, em(3));
  const [m] = await mensal();
  await marcarPaga(banco, gestao, { id: m.id, paga: true }, em(4));
  return m.id;
}
test("NOT-01 a 04: a nota sai uma vez, com o token cifrado, e o erro permite tentar de novo", async () => {
  const m = await pago(), emite = () => nota.emitirNota(banco, gestao, { id: m }, em(5)), n = () => banco.nota.findUnique({ where: { mensalidadeId: m } });
  assert.match((await emite()).erro, /Ligue/);
  for (const mau of [{ cnpj: "1" }, { cnpj: "529.982.247-25" }, { municipio: "12" }, { servico: "1" }, { descricao: "" }, { extras: "[1]" }, { extras: "{x" }, { chave: "a b" }, { federal: "x" }]) assert.ok((await nota.salvarConfigDeNota(banco, gestao, { ...CONFIG, ...mau })).erro, JSON.stringify(mau));
  assert.ok((await nota.salvarConfigDeNota(banco, gestao, { ...CONFIG, extras: '{"codigo_opcao_simples_nacional":3}' })).ok);
  assert.ok(!JSON.stringify([await banco.configDeNota.findFirst(), await nota.lerNotas(banco, gestao)]).includes(TOKEN));
  assert.match((await nota.salvarConfigDeNota(banco, gestao, { ...CONFIG, chave: "", producao: false })).erro, /diferentes/);
  assert.match((await emite()).erro, /CNPJ da academia/);
  await salvarDados(banco, gestao, { documento: "529.982.247-25", razao: "Helena" });
  fx.recusa = true;
  assert.match((await emite()).erro, /CNPJ inválido/);
  fx.recusa = false;
  const [a, b] = await Promise.all([emite(), emite()]);
  assert.equal([a, b].filter((r) => r.ok).length, 1); // dois cliques, um envio
  const posts = fx.pedidos.filter((p) => p.metodo === "POST"), c = posts.at(-1).corpo;
  assert.equal(posts.length, 2);
  assert.equal(posts[0].auth, `Basic ${Buffer.from(`${TOKEN}:`).toString("base64")}`);
  assert.deepEqual([c.cpf_tomador, c.valor_servico, c.data_competencia, c.codigo_opcao_simples_nacional, c.indicador_total_tributacao, c.descricao_servico], ["52998224725", 100, "2027-01-03", 3, 0, "Licença de uso. Janeiro de 2027, plano Básico."]);
  fx.notas[`m-${m}`] = { status: "autorizado", numero: "7", url_danfse: "https://golpe.com/x", url: "https://www.nfse.gov.br/x" };
  assert.ok((await nota.conferirNota(banco, gestao, { id: m })).ok);
  assert.deepEqual([(await n()).situacao, (await n()).url], ["autorizado", "https://www.nfse.gov.br/x"]);
  assert.deepEqual((await lerCobranca(banco, gestao, em(5))).mensalidades[0].nota, { numero: "7", url: "https://www.nfse.gov.br/x" });
  assert.match((await emite()).erro, /já tem nota/);
  await banco.conta.updateMany({ data: { equipe: false } });
  assert.match((await emite()).erro, /equipe/);
  assert.equal(await nota.lerNotas(banco, gestao), null);
});

test("NOT-03: a automática só pega o que foi pago depois de ligar, e resposta perdida não duplica", async () => {
  const m = await pago();
  await salvarDados(banco, gestao, { documento: "529.982.247-25", razao: "Helena" });
  await nota.salvarConfigDeNota(banco, gestao, { ...CONFIG, automatica: true }, em(5)); // paga antes
  await nota.rotinaDeNotas(banco, em(6));
  assert.equal(await banco.nota.count(), 0);
  await marcarPaga(banco, gestao, { id: m, paga: true }, em(6));
  fx.some = { status: "autorizado", numero: "9" }; // chegou lá, mas a resposta se perdeu
  await nota.rotinaDeNotas(banco, em(6));
  assert.equal((await banco.nota.findFirst()).situacao, "processando_autorizacao");
  await nota.rotinaDeNotas(banco, em(7));
  assert.deepEqual([(await banco.nota.findFirst()).numero, fx.pedidos.filter((p) => p.metodo === "POST").length], ["9", 1]);
});

test("NOT-02: nota de teste não vale para a academia e dá lugar à de verdade", async () => {
  const m = await pago();
  await salvarDados(banco, gestao, { documento: "529.982.247-25", razao: "Helena" });
  await nota.salvarConfigDeNota(banco, gestao, { ...CONFIG, producao: false, automatica: true });
  assert.equal((await banco.configDeNota.findFirst()).automatica, false);
  await nota.emitirNota(banco, gestao, { id: m }, em(5));
  fx.notas[`m-${m}`] = { status: "autorizado", numero: "1" };
  await nota.conferirNota(banco, gestao, { id: m });
  assert.equal((await lerCobranca(banco, gestao, em(5))).mensalidades[0].nota, undefined);
  await nota.salvarConfigDeNota(banco, gestao, CONFIG);
  fx.notas = {};
  assert.ok((await nota.emitirNota(banco, gestao, { id: m }, em(5))).ok);
  assert.equal((await banco.nota.findFirst()).teste, false);
});

test("VEN-01 a 04: página fechada até ir ao ar, pedido vira academia em teste", async () => {
  const pede = (d = {}) => ven.pedirTeste(banco, { academia: "Força", nome: "Rui", telefone: "11999998888", ...d }, em(0));
  assert.equal(await ven.abrirPagina(banco, null), null);
  assert.ok(await ven.abrirPagina(banco, gestao));
  assert.ok((await pede()).erro);
  assert.match((await ven.salvarPagina(banco, gestao, { noAr: true })).erro, /plano/);
  await salvarPlano(banco, gestao, { nome: "P", valor: "10", tvs: "2" });
  assert.ok((await ven.salvarPagina(banco, gestao, { noAr: true, whatsapp: "" })).ok);
  assert.deepEqual((await ven.abrirPagina(banco, null)).planos.map((p) => Object.keys(p).sort()), [["centavos", "id", "nome", "professores", "tvs"]]);
  for (const mau of [{ academia: "" }, { nome: "" }, { telefone: "1" }, { academia: "x".repeat(61) }]) assert.ok((await pede(mau)).erro);
  assert.deepEqual(await pede({ apelido: "robo" }), { ok: true });
  assert.equal((await pede()).novo, "Força");
  assert.equal((await pede({ nome: "Outro" })).novo, undefined);
  assert.equal(await ven.contarPedidosDeTeste(banco, gestao), 1);
  const [{ id: p }] = (await ven.lerVendas(banco, gestao)).pedidos;
  const r = await ven.mudarPedido(banco, gestao, { id: p, acao: "abrir" }, em(0));
  assert.match(r.link, /convite/);
  assert.deepEqual((({ testeDias, contato }) => [testeDias, contato])(await banco.academia.findFirst({ where: { nome: "Força" } })), [14, "5511999998888"]);
  assert.match((await ven.mudarPedido(banco, gestao, { id: p, acao: "abrir" })).erro, /respondido/);
  await ven.limparPedidos(banco, em(181).agora);
  assert.equal(await banco.pedidoDeTeste.count(), 0);
  await banco.conta.updateMany({ data: { equipe: false } });
  assert.equal(await ven.lerVendas(banco, gestao), null);
  assert.match((await ven.mudarPedido(banco, gestao, { id: p, acao: "apagar" })).erro, /equipe/);
});

test("VEN-05 e 06: painel soma o mês, os testes e quem parou", async () => {
  await comPlano();
  await abrirAcademia(banco, gestao, { nome: "Espera" }, em(0));
  const data = { criadaEm: em(-60).agora, testeEm: em(-60).agora };
  await banco.academia.createMany({ data: [{ nome: "Acabou", testeAte: "2027-01-02", ...data }, { nome: "Pausada", testeAte: "2026-12-01", ...data }] });
  await banco.academia.update({ where: { id }, data: { criadaEm: em(-60).agora, testeEm: em(-1).agora } });
  await lerCobranca(banco, gestao, em(5));
  await marcarPaga(banco, gestao, { id: (await mensal())[0].id, paga: true }, em(5));
  const p = await ven.lerPainel(banco, gestao, em(5)); // 04/01
  assert.deepEqual([p.porMes, p.pagantes, p.recebido, p.atrasado.quantas], [10000, 1, 10000, 0]);
  assert.deepEqual([p.testes, p.esperando, p.acabaram, p.pausadas, p.viraram, p.encerrados], [0, 1, 1, 1, 1, 3]);
  assert.deepEqual(p.paradas.map((a) => [a.nome, a.dias]), [["Acabou", 65], ["Academia Um", 65]]);
  await banco.conta.updateMany({ data: { equipe: false } });
  assert.equal(await ven.lerPainel(banco, gestao), null);
});

test("ARE-11: o aluno recupera a senha por e-mail, sem revelar quem tem conta", async () => {
  const aluno = (await salvarAluno(banco, gestao, { nome: "Bia Souza", telefone: "", nota: "", treinos: [] })).id, cartas = [], enviar = async (c) => cartas.push(c), pede = (email, q = em(1)) => area.recuperarAcesso(banco, { email }, { ...q, enviar });
  const codigoDe = (t) => new URL(t.match(/https:\S+/)[0]).searchParams.get("codigo"), novo = async () => codigoDe((await area.linkDeAcesso(banco, gestao, { id: aluno }, em(0))).link);
  await area.criarAcesso(banco, { codigo: await novo(), email: "bia@x.com", senha: "senha-velha" }, em(0));
  const doProfessor = await novo();
  assert.deepEqual([await pede("ninguem@x.com"), cartas.length], [{ ok: true }, 0]);
  assert.deepEqual([await pede("Bia@x.com"), cartas.length], [{ ok: true }, 1]);
  assert.ok(await area.lerAcesso(banco, doProfessor, em(1))); // pedir não derruba o link do professor
  const c = codigoDe(cartas[0].texto);
  assert.equal(await area.lerAcesso(banco, c, { agora: new Date(em(1).agora.getTime() + 3_600_001) }), null);
  assert.ok((await area.criarAcesso(banco, { codigo: c, email: "bia@x.com", senha: "senha-nova-1" }, em(1))).ok);
  assert.ok((await area.entrarAluno(banco, { email: "bia@x.com", senha: "senha-velha" })).erro);
  assert.ok((await area.entrarAluno(banco, { email: "bia@x.com", senha: "senha-nova-1" })).ok);
  assert.equal(await area.lerAcesso(banco, doProfessor, em(1)), null);
  cartas.length = 0;
  for (let i = 0; i < 8; i++) await pede("bia@x.com", em(2));
  assert.equal(cartas.length, 5);
});

// Spec 29. A indicada "Academia Nova" nasce do link da Academia Um.
async function comIndicada() {
  const plano = await banco.plano.findFirst(), { publico } = await casa();
  await ven.salvarPagina(banco, gestao, { noAr: true });
  assert.equal((await ven.abrirPagina(banco, null, publico)).indicadaPor, (await casa()).nome);
  assert.equal((await ven.abrirPagina(banco, null, ["x"])).indicadaPor, null);
  const d = { academia: "Academia Nova", nome: "Ana", telefone: "11977776666" };
  assert.ok((await ven.pedirTeste(banco, d, em(0))).novo);
  assert.ok((await ven.pedirTeste(banco, { ...d, de: publico }, em(0))).ok); // o mesmo pedido, agora pelo link
  const p = await banco.pedidoDeTeste.findFirst();
  assert.equal(p.indicadaPorId, id);
  assert.ok((await ven.mudarPedido(banco, gestao, { id: p.id, acao: "abrir" }, em(0))).link);
  const nova = await banco.academia.findFirst({ where: { nome: "Academia Nova" } });
  assert.equal(nova.indicadaPorId, id);
  assert.equal(nova.testeDias, 30); // IND-06
  assert.ok((await escolherPlano(banco, gestao, { academia: nova.id, plano: plano.id, dia: 5 }, em(0))).ok);
  await banco.academia.update({ where: { id: nova.id }, data: { cobraDesde: "2027-01" } });
  await lerPlanos(banco, gestao, em(3));
  return { nova: nova.id, paga: async (n) => { const m = await banco.mensalidade.findFirst({ where: { academiaId: nova.id }, orderBy: { mes: "asc" } }); assert.ok((await marcarPaga(banco, gestao, { id: m.id, paga: true }, em(n))).ok); return m.id; } };
}

test("IND-01 a 03 e 05: o mês grátis nasce no primeiro pagamento da indicada e entra uma vez só", async () => {
  await comPlano();
  const { nova, paga } = await comIndicada();
  let r = await lerCobranca(banco, gestao, em(4));
  assert.deepEqual([r.indicacao.indicadas, r.indicacao.guardados, r.mensalidades[0].paga], [1, 0, false]);
  assert.match(r.indicacao.link, /\/planos\?de=[0-9a-f]{16}$/);
  // Quem indicou já tinha pago janeiro: o mês espera fevereiro. Devolvido antes do uso, ele some.
  await marcarPaga(banco, gestao, { id: r.mensalidades[0].id, paga: true }, em(4));
  const dela = await paga(4);
  assert.equal((await lerCobranca(banco, gestao, em(4))).indicacao.guardados, 1);
  await marcarPaga(banco, gestao, { id: dela, paga: false }, em(4));
  assert.equal((await lerCobranca(banco, gestao, em(4))).indicacao.guardados, 0);
  await paga(5);
  await Promise.all([1, 2, 3].map(() => lerCobranca(banco, gestao, em(35))));
  r = await lerCobranca(banco, gestao, em(65)); // março: só fevereiro saiu grátis
  assert.deepEqual(r.mensalidades.map((m) => [m.mes, m.gratis, m.centavos]), [["2027-03", false, 10000], ["2027-02", true, 0], ["2027-01", false, 10000]]);
  assert.deepEqual([r.indicacao.guardados, r.indicacao.usados], [0, 1]);
  assert.match((await marcarPaga(banco, gestao, { id: r.mensalidades[1].id, paga: false }, em(65))).erro, /grátis/);
  // IND-05
  const dados = { academia: nova, contato: "", documento: "", razao: "", emailNota: "" };
  assert.match((await salvarDados(banco, gestao, { ...dados, indicadaPor: "" })).erro, /já foi usado/);
  assert.ok((await salvarDados(banco, gestao, { ...dados, indicadaPor: id })).ok);
  for (const quem of [id, nova, "nada"]) assert.match((await salvarDados(banco, gestao, { ...dados, academia: id, indicadaPor: quem })).erro, /outra academia/);
});

test("IND-04: com o cartão ligado o mês espera, e usar desliga o cartão e livra a próxima", async () => {
  await comCartao();
  const { paga } = await comIndicada();
  mp.criadas[0].status = "authorized";
  await conferirCartao(banco, id, em(2));
  await paga(3);
  assert.equal((await lerCobranca(banco, gestao, em(3))).mensalidades[0].paga, false);
  const { usarMesGratis } = await import("../lib/servidor/indicacao.js");
  assert.match((await usarMesGratis(banco, gestao, em(7))).erro, /sendo cobrada/); // dia 6, janeiro ainda sem confirmação
  pagou(1, "2027-01-05");
  mp.cai = true;
  assert.match((await usarMesGratis(banco, gestao, em(7))).erro, /não respondeu/);
  mp.cai = false;
  assert.ok((await usarMesGratis(banco, gestao, em(7))).ok);
  assert.equal(mp.criadas[0].status, "cancelled");
  assert.deepEqual((await mensal()).map((m) => [m.mes, m.forma, m.centavos]), [["2027-01", "online", 10000], ["2027-02", "indicacao", 0]]);
  // O cartão novo só cobra a partir de março.
  assert.ok((await assinar(banco, gestao, { email: "eu@um.com" }, em(7))).ok);
  assert.match(mp.criadas[1].auto_recurring.start_date, /^2027-03-05/);
  assert.match((await usarMesGratis(banco, gestao, em(7))).erro, /Não há/);
});

test("IND-06: a indicada testa por mais dias, e a equipe ajusta quantos", async () => {
  await comPlano();
  const { publico } = await casa(), regra = { dias: "14", tolerancia: "7" };
  await ven.salvarPagina(banco, gestao, { noAr: true });
  const dias = async () => [(await ven.abrirPagina(banco, null)).dias, (await ven.abrirPagina(banco, null, publico)).dias];
  assert.deepEqual(await dias(), [14, 30]);
  for (const mau of ["", "0", "10"]) assert.ok((await salvarRegra(banco, gestao, { ...regra, diasIndicada: mau })).erro);
  assert.ok((await salvarRegra(banco, gestao, { ...regra, diasIndicada: "45" })).ok);
  assert.deepEqual(await dias(), [14, 45]);
  assert.ok((await salvarRegra(banco, gestao, { dias: "60", tolerancia: "" })).ok);
  assert.deepEqual(await dias(), [60, 60]); // nunca menos que o comum
  const abre = async (nome, d) => { assert.ok((await abrirAcademia(banco, gestao, { nome, ...d }, em(0))).ok); return (await banco.academia.findFirst({ where: { nome } })).testeDias; };
  await salvarRegra(banco, gestao, { ...regra, diasIndicada: "45" });
  assert.deepEqual([await abre("Sem", {}), await abre("Com", { indicadaPor: id }), await abre("Dita", { indicadaPor: id, dias: "20" })], [14, 45, 20]);
});

test("IND-07: avisa a gestão de quem indicou uma vez só, e só com pagamento que valeu", async () => {
  await comPlano();
  const { paga } = await comIndicada(), foi = [], enviar = async (a, _, r) => { foi.push([a.endereco, r.titulo]); }, avisa = (n) => avisarIndicacoes(banco, { ...em(n), enviar });
  await banco.aparelho.create({ data: { endereco: "https://fcm.googleapis.com/x", contaId: gestao.id, p256dh: "a", auth: "b" } });
  assert.equal(await avisa(4), 0);
  const m = await paga(4);
  await marcarPaga(banco, gestao, { id: m, paga: false }, em(4)); // engano desfeito
  assert.equal(await avisa(5), 0);
  await paga(5);
  await lerCobranca(banco, gestao, em(5)); // o mês já entrou, e o aviso sai mesmo assim
  assert.deepEqual((await Promise.all([avisa(6), avisa(6)])).sort(), [0, 1]);
  assert.deepEqual(foi, [["https://fcm.googleapis.com/x", "Você ganhou um mês grátis"]]);
  assert.equal(await avisa(7), 0);
  assert.deepEqual([await novidadeDeIndicacao(banco, gestao, em(8)), await novidadeDeIndicacao(banco, gestao, em(14))], [{ guardados: 0, ganhou: true }, { guardados: 0, ganhou: false }]);
  assert.deepEqual(await novidadeDeIndicacao(banco, { ...gestao, papel: "PROFESSOR" }, em(8)), { guardados: 0, ganhou: false });
});

test("VEN-07 e 08: confere sozinho o que dá, e a equipe marca o resto", async () => {
  await banco.marcaDePronto.deleteMany(); await banco.recebedor.deleteMany(); await banco.backup.deleteMany();
  const le = async (n = 0) => { const r = await lerPronto(banco, gestao, em(n)); return { faltam: r.faltam, feitos: r.itens.filter((i) => i.feito && i.chave !== "email").map((i) => i.chave) }; };
  assert.deepEqual(await le(), { faltam: 12, feitos: [] });
  const plano = await comPlano();
  await banco.plano.update({ where: { id: plano }, data: { reservadoId: id } }); // reservado não serve para vender
  assert.deepEqual((await le()).feitos, []);
  await banco.plano.update({ where: { id: plano }, data: { reservadoId: null } });
  await pag.contaDaEquipe(banco, gestao, { chave: CHAVE });
  await ven.salvarPagina(banco, gestao, { noAr: true });
  await banco.backup.create({ data: { tipo: "dados", caminho: "x", inicio: T0, fim: T0 } });
  assert.deepEqual(await le(), { faltam: 8, feitos: ["plano", "receber", "backup", "pagina"] });
  assert.ok(!(await le(2)).feitos.includes("backup"));
  for (let i = 0; i < 2; i++) assert.ok((await marcarPronto(banco, gestao, { chave: "vercel", feito: true })).ok);
  assert.deepEqual((await le()).faltam, 7);
  await marcarPronto(banco, gestao, { chave: "vercel", feito: false });
  assert.deepEqual((await le()).faltam, 8);
  for (const chave of ["termos", "nada", null]) assert.ok((await marcarPronto(banco, gestao, { chave, feito: true })).erro);
  await lerPlanos(banco, gestao, em(3));
  await banco.mensalidade.updateMany({ data: { forma: "online", pagaEm: T0 } });
  assert.ok((await le()).feitos.includes("pagamento"));
  await banco.conta.updateMany({ data: { equipe: false } });
  assert.equal(await lerPronto(banco, gestao), null);
  assert.match((await marcarPronto(banco, gestao, { chave: "vercel", feito: true })).erro, /equipe/);
});
