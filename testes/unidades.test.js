import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { banco, migrar, comGestao, caixa, SENHA } from "./apoio.js";
import { cadastrarSemEmail, entrar, lerSessao, pedirNovaSenha, trocarSenha } from "../lib/servidor/acesso.js";
import { aceitarConvite, convidar, desativar, lerConvite, linkDeSenha, listarContas, mudarPapel, reativar, responderPedido } from "../lib/servidor/contas.js";
import { aceitarComConta, copiarParaUnidade, trocarUnidade } from "../lib/servidor/unidades.js";
import { abrirAcademia, linkDeGestao, linkDeSenhaPelaEquipe, listarAcademias } from "../lib/servidor/equipe.js";
import { lerReais } from "../lib/cobranca.js";
import { avisoDeTeste, contarAtrasadas, contratar, escolherPlano, estaPausada, lerCobranca, lerPlanos, marcarPaga, salvarPlano, salvarRecebedor, salvarRegra, testesNoFim, tirarPlano, vagaDeProfessor } from "../lib/servidor/cobranca.js";
import { cartaPix, limparPix } from "../lib/cobranca.js";
import { apagarAluno, arquivarAluno, fichaDoAluno, listarAlunos, salvarAluno, trocarLink } from "../lib/servidor/alunos.js";
import { abrirSite, fotoNoSite, salvarSite } from "../lib/servidor/site.js";
import { horarioEmLinhas, lerInstagram, sugerirEndereco } from "../lib/site.js";
import { salvarFotoDaConta } from "../lib/servidor/perfil.js";
import { arquivarTreino, criarTreino, lerTreino, listarTreinos, recuperarTreino, salvarTreino } from "../lib/servidor/treinos.js";
import { conectarTV, listarTVs, sinal, treinoNoCelular } from "../lib/servidor/tvs.js";

let equipe, prof, B, donaB;
const T0 = new Date("2026-12-30T12:00:00Z");
const codigoDe = (link) => new URL(link).searchParams.get("codigo");
const logar = async (email) => (await entrar(banco, { email, senha: SENHA })).codigo;
const quem = (codigo) => lerSessao(banco, codigo);
const aceita = (ator, link, codigo) => aceitarComConta(banco, ator, { convite: codigoDe(link), codigo }, { vaga: vagaDeProfessor });
before(migrar);
beforeEach(async () => {
  await banco.academia.updateMany({ data: { planoId: null } });
  await banco.plano.deleteMany(); await banco.regraDeTeste.deleteMany(); await banco.recebedor.deleteMany();
  await comGestao();
  await banco.conta.updateMany({ data: { equipe: true } });
  equipe = await quem(await logar("helena@um.com"));
  assert.ok((await aceitarConvite(banco, { codigo: codigoDe((await convidar(banco, equipe)).link), nome: "Lucas Prado", email: "l@um.com", senha: SENHA })).ok);
  prof = await quem(await logar("l@um.com"));
  const r = await abrirAcademia(banco, equipe, { nome: "Academia Dois" });
  assert.ok((await aceitarConvite(banco, { codigo: codigoDe(r.link), nome: "Dona Bia", email: "b@dois.com", senha: SENHA })).ok);
  donaB = await quem(await logar("b@dois.com"));
  B = donaB.academiaId;
});
after(() => banco.$disconnect());

test("UNI-11 e 12: só a equipe abre academia, e o link cria a gestão uma vez", async () => {
  assert.equal(donaB.papel, "GESTAO");
  assert.match((await abrirAcademia(banco, donaB, { nome: "X" })).erro, /equipe/);
  assert.match((await abrirAcademia(banco, equipe, { nome: "academia dois" })).erro, /bairro/);
  const l = await listarAcademias(banco, equipe);
  assert.deepEqual(l.map((a) => [a.nome, a.contas, a.tvs, a.gestao]), [["Academia Dois", 1, 0, true], ["Academia Um", 2, 0, true]]);
  assert.equal(await listarAcademias(banco, donaB), null);
  const velho = (await linkDeGestao(banco, equipe, { id: B })).link, novo = (await linkDeGestao(banco, equipe, { id: B })).link;
  assert.equal(await lerConvite(banco, codigoDe(velho)), null);
  assert.equal((await lerConvite(banco, codigoDe(novo))).papel, "GESTAO");
});

test("UNI-02, 04, 05 e 06: um login, um papel por unidade, e cada uma vê só o que é dela", async () => {
  const cod = await logar("l@um.com"), { link } = await convidar(banco, donaB);
  assert.deepEqual(await aceita(prof, link, cod), { ok: true });
  assert.match((await aceita(prof, link, cod)).erro, /venceu/);
  assert.match((await aceita(prof, (await convidar(banco, donaB)).link, cod)).erro, /já tem acesso/);
  let eu = await quem(cod);
  assert.deepEqual([eu.academiaId, eu.academia.nome, eu.papel, eu.unidades.map((u) => u.nome)], [B, "Academia Dois", "PROFESSOR", ["Academia Dois", "Academia Um"]]);
  assert.equal(eu.vinculos, undefined);
  // critério 2: gestão na origem não vale na outra
  assert.ok((await mudarPapel(banco, equipe, { id: prof.id, papel: "GESTAO" })).ok);
  eu = await quem(cod);
  assert.equal(eu.papel, "PROFESSOR");
  assert.match((await convidar(banco, eu)).erro, /gestão/);
  // critério 1: nem forjando o papel ele mexe na outra; os treinos não se misturam
  assert.match((await convidar(banco, { ...eu, papel: "GESTAO" })).erro, /gestão/);
  await criarTreino(banco, equipe, { nome: "Só da Um", modalidade: "" });
  assert.equal((await listarTreinos(banco, eu)).length, 0);
  assert.ok((await trocarUnidade(banco, eu, { codigo: cod, academiaId: equipe.academiaId })).ok);
  eu = await quem(cod);
  assert.deepEqual([eu.papel, (await listarTreinos(banco, eu)).length], ["GESTAO", 1]);
  assert.match((await trocarUnidade(banco, donaB, { codigo: cod, academiaId: equipe.academiaId })).erro, /acesso/);
  // a próxima entrada começa na última usada; outro aparelho já aberto não muda
  const outro = await logar("l@um.com");
  await trocarUnidade(banco, eu, { codigo: cod, academiaId: B });
  assert.deepEqual([(await quem(outro)).academiaId, (await quem(await logar("l@um.com"))).academiaId], [equipe.academiaId, B]);
  assert.deepEqual((await listarContas(banco, donaB)).map((c) => [c.nome, c.papel, c.senhaHash]), [["Dona Bia", "GESTAO", undefined], ["Lucas Prado", "PROFESSOR", undefined]]);
});

test("UNI-08: desativar vale só na unidade, e quem perde todas sai", async () => {
  const cod = await logar("l@um.com");
  await aceita(prof, (await convidar(banco, donaB)).link, cod);
  assert.ok((await desativar(banco, equipe, { id: prof.id })).ok);
  assert.deepEqual([(await quem(cod)).academiaId, (await quem(cod)).unidades.length], [B, 1]);
  assert.ok(await logar("l@um.com"));
  assert.equal((await listarContas(banco, equipe)).find((c) => c.id === prof.id).situacao, "DESATIVADA");
  assert.ok((await desativar(banco, donaB, { id: prof.id })).ok);
  assert.equal(await quem(cod), null);
  assert.match((await entrar(banco, { email: "l@um.com", senha: SENHA })).erro, /desativada/);
  assert.ok((await reativar(banco, donaB, { id: prof.id })).ok);
  assert.equal((await quem(await logar("l@um.com"))).academiaId, B);
  const c = caixa();
  await pedirNovaSenha(banco, { email: "l@um.com" }, { enviar: c.enviar });
  assert.ok((await trocarSenha(banco, { codigo: c.codigo(), senha: "outra-senha-2" })).ok);
  assert.match((await desativar(banco, donaB, { id: donaB.id })).erro, /pelo menos uma/);
});

test("UNI-09: a gestão não troca a senha de quem também está em outra unidade", async () => {
  assert.ok((await linkDeSenha(banco, equipe, { id: prof.id })).link);
  await aceita(prof, (await convidar(banco, donaB)).link, await logar("l@um.com"));
  assert.match((await linkDeSenha(banco, equipe, { id: prof.id })).erro, /outra unidade/);
  assert.match((await linkDeSenha(banco, donaB, { id: prof.id })).erro, /outra unidade/);
  assert.match((await linkDeSenhaPelaEquipe(banco, donaB, { email: "l@um.com" })).erro, /equipe/);
  assert.ok((await linkDeSenhaPelaEquipe(banco, equipe, { email: "L@um.com" })).link);
  assert.match((await linkDeSenhaPelaEquipe(banco, equipe, { email: "helena@um.com" })).erro, /Não dá/);
});

test("UNI-07: com duas academias, o cadastro precisa do link da unidade", async () => {
  const novo = { nome: "Novo", email: "n@n.com", senha: SENHA };
  assert.match((await cadastrarSemEmail(banco, novo)).erro, /link de cadastro/);
  const { publico } = await banco.academia.findUnique({ where: { id: B } });
  assert.ok((await cadastrarSemEmail(banco, { ...novo, unidade: publico })).ok);
  assert.equal((await banco.conta.findUnique({ where: { email: "n@n.com" } })).academiaId, B);
});

test("UNI-10: a cópia é de outra unidade e não muda junto", async () => {
  await aceita(prof, (await convidar(banco, donaB)).link, await logar("l@um.com"));
  const { id } = await criarTreino(banco, prof, { nome: "Costas", modalidade: "" });
  assert.match((await copiarParaUnidade(banco, equipe, { id, academiaId: B })).erro, /acesso/);
  assert.ok((await copiarParaUnidade(banco, prof, { id, academiaId: B })).ok);
  const [copia] = await listarTreinos(banco, donaB);
  assert.deepEqual([copia.nome, copia.academiaId, copia.envioAtual], ["Costas", B, null]);
  assert.match((await copiarParaUnidade(banco, donaB, { id, academiaId: equipe.academiaId })).erro, /acesso/);
});

test("COB-01 a 03: plano limita TVs e professores novos, sem tirar ninguém", async () => {
  assert.match((await salvarPlano(banco, donaB, { nome: "X", valor: "10", tvs: "1" })).erro, /equipe/);
  for (const mau of [{ valor: "abc" }, { tvs: "0" }, { professores: "0" }, { nome: "" }]) assert.ok((await salvarPlano(banco, equipe, { nome: "Básico", valor: "99,90", tvs: "1", professores: "1", ...mau })).erro);
  assert.ok((await salvarPlano(banco, equipe, { nome: "Básico", valor: "R$ 1.099,90", tvs: "1", professores: "1" })).ok);
  const { planos: [p] } = await lerPlanos(banco, equipe);
  assert.deepEqual([p.centavos, p.tvs, p.professores], [109990, 1, 1]);
  const convite = (await convidar(banco, equipe)).link;
  assert.ok((await escolherPlano(banco, equipe, { academia: equipe.academiaId, plano: p.id, dia: "5" }, { agora: T0 })).ok);
  assert.match((await aceitarConvite(banco, { codigo: codigoDe(convite), nome: "Mais Um", email: "m@um.com", senha: SENHA })).erro, /até 1 professor/);
  assert.match((await aceita(donaB, convite, "")).erro, /até 1 professor/);
  const pedido = await banco.conta.create({ data: { nome: "P", email: "p@um.com", senhaHash: "x.y", academiaId: equipe.academiaId } });
  assert.match((await responderPedido(banco, equipe, { id: pedido.id, aprovar: true }, { enviar: async () => {} })).erro, /até 1/);
  assert.ok((await desativar(banco, equipe, { id: prof.id })).ok);
  assert.ok((await responderPedido(banco, equipe, { id: pedido.id, aprovar: true }, { enviar: async () => {} })).ok);
  assert.match((await reativar(banco, equipe, { id: prof.id })).erro, /até 1/);
  const conecta = async (nome) => { const c = await sinal(banco, {}); return conectarTV(banco, equipe, { nome, codigo: c.codigo }); };
  assert.ok((await conecta("Sala 1")).ok);
  assert.match((await conecta("Sala 2")).erro, /até 1 TV\./);
  assert.equal((await listarTVs(banco, equipe)).length, 1);
  assert.match((await tirarPlano(banco, equipe, { id: p.id })).erro, /Mude o plano/);
});

test("COB-04 a 08: mensalidade nasce no mês, guarda o valor, e só a equipe marca como paga", async () => {
  await salvarPlano(banco, equipe, { nome: "Básico", valor: "100", tvs: "2" });
  const { planos: [p] } = await lerPlanos(banco, equipe);
  await banco.academia.update({ where: { id: B }, data: { testeAte: null, testeDias: null } }); // isenta: não há teste para esperar
  await escolherPlano(banco, equipe, { academia: B, plano: p.id, dia: "10" }, { agora: T0 }); // 30/12: a primeira é a de janeiro
  assert.deepEqual((await lerCobranca(banco, donaB, { agora: T0 })).mensalidades, []);
  const jan = new Date("2027-01-09T12:00:00Z"), depois = new Date("2027-02-11T12:00:00Z");
  let c = await lerCobranca(banco, donaB, { agora: jan });
  assert.deepEqual(c.mensalidades.map((m) => [m.mes, m.venceEm, m.centavos, m.atrasada, m.pix]), [["2027-01", "2027-01-10", 10000, false, undefined]]);
  await salvarPlano(banco, equipe, { id: p.id, nome: "Básico", valor: "150", tvs: "2" }, { agora: jan });
  assert.match((await salvarRecebedor(banco, donaB, { chave: "a@b.com", nome: "A", cidade: "B" })).erro, /equipe/);
  assert.ok((await salvarRecebedor(banco, equipe, { chave: "Pix@Exemplo.com", nome: "José Ação", cidade: "São Paulo" })).ok);
  donaB = await quem(await logar("b@dois.com"));
  c = await lerCobranca(banco, donaB, { agora: depois });
  assert.deepEqual(c.mensalidades.map((m) => [m.mes, m.centavos, m.atrasada]), [["2027-02", 15000, true], ["2027-01", 10000, true]]);
  assert.match(c.mensalidades[0].pix, /0115pix@exemplo\.com.*5406150\.00.*5909Jose Acao6009Sao Paulo.*TV202702/);
  assert.equal(await contarAtrasadas(banco, donaB, "2027-02-11", { agora: depois }), 2);
  const id = c.mensalidades[1].id;
  assert.match((await marcarPaga(banco, donaB, { id, paga: true })).erro, /equipe/);
  assert.ok((await marcarPaga(banco, equipe, { id, paga: true }, { agora: depois })).ok);
  assert.equal(await contarAtrasadas(banco, donaB, "2027-02-11", { agora: depois }), 1);
  assert.equal((await lerPlanos(banco, equipe, { agora: depois })).mensalidades.length, 2);
  assert.ok((await marcarPaga(banco, equipe, { id, paga: false })).ok);
  assert.ok((await escolherPlano(banco, equipe, { academia: B, plano: "isenta" }, { agora: depois })).ok); // isenta para de gerar
  assert.equal((await lerCobranca(banco, donaB, { agora: new Date("2027-05-20T12:00:00Z") })).mensalidades.length, 2);
});

const dia = (d, h = "12:00") => new Date(`2027-${d}T${h}:00Z`);
const casa = (id) => banco.academia.findUnique({ where: { id } });

test("COB-09 a 11: academia nova começa em teste, com prazo ajustável; isenção é escolha da equipe", async () => {
  const abre = async (d) => { const r = await abrirAcademia(banco, equipe, d, { agora: T0 }); return r.erro ?? (await banco.academia.findFirst({ where: { nome: d.nome } })).testeAte; };
  assert.equal(await abre({ nome: "Padrão" }), "2027-02-12"); // COB-15: 30 dias de espera pela TV, mais 14
  assert.equal(await abre({ nome: "Curta", dias: "3" }), "2027-02-01");
  assert.equal(await abre({ nome: "Amiga", plano: "isenta" }), null);
  for (const dias of ["", "0", "1.5", "400"]) assert.match(await abre({ nome: "Erro", dias }), /1 a 365/);
  assert.match((await salvarRegra(banco, donaB, { dias: "5", tolerancia: "1" })).erro, /equipe/);
  for (const mau of [{ dias: "" }, { dias: "0" }, { tolerancia: "-1" }, { tolerancia: "x" }]) assert.ok((await salvarRegra(banco, equipe, { dias: "5", tolerancia: "1", ...mau })).erro);
  assert.ok((await salvarRegra(banco, equipe, { dias: "30", tolerancia: "" })).ok);
  assert.equal(await abre({ nome: "Longa" }), "2027-02-28");
  assert.equal(await estaPausada(banco, await casa(B), { agora: new Date("2030-01-01T12:00:00Z") }), false); // vazio só avisa
  const muda = (d) => escolherPlano(banco, equipe, { academia: B, ...d }, { agora: T0 });
  assert.match((await muda({ plano: "" })).erro, /Escolha/);
  for (const ate of ["2026-12-29", "2028-02-01", "x"]) assert.match((await muda({ plano: "teste", ate })).erro, /entre hoje/);
  assert.ok((await muda({ plano: "teste", ate: "2027-02-01" })).ok);
  assert.equal((await listarAcademias(banco, equipe, { agora: T0 })).find((a) => a.id === B).situacao.ate, "2027-02-01");
  assert.ok((await muda({ plano: "isenta" })).ok);
  assert.deepEqual((await lerCobranca(banco, donaB, { agora: dia("06-01") })).situacao, { tipo: "isenta" });
});

test("COB-12 e 14: avisa, e pausa só depois da tolerância, nunca no meio da aula", async () => {
  await banco.academia.update({ where: { id: B }, data: { testeAte: "2027-01-10", testeDias: null, qrTreino: true, recado: "Oi" } });
  donaB = await quem(await logar("b@dois.com"));
  assert.equal(await avisoDeTeste(banco, donaB, "2027-01-04"), null);
  assert.equal((await avisoDeTeste(banco, donaB, "2027-01-05")).faltam, 5);
  assert.deepEqual(await avisoDeTeste(banco, donaB, "2027-01-11"), { tipo: "acabou", ate: "2027-01-10", faltam: -1, pausaEm: "2027-01-18", espera: null });
  assert.equal(await avisoDeTeste(banco, equipe, "2027-01-11"), null); // critério 6
  assert.deepEqual((await testesNoFim(banco, equipe, { agora: dia("01-20") })).map((t) => [t.nome, t.tipo]), [["Academia Dois", "pausada"]]);
  assert.deepEqual([await testesNoFim(banco, equipe, { agora: dia("01-04") }), await testesNoFim(banco, donaB, { agora: dia("01-20") })], [[], []]);
  const pausada = async (agora) => estaPausada(banco, await casa(B), { agora });
  assert.deepEqual([await pausada(dia("01-17")), await pausada(dia("01-18", "02:59")), await pausada(dia("01-18", "03:01"))], [false, false, true]); // critério 4, no fuso da academia
  const c = await sinal(banco, {}), ok = await conectarTV(banco, donaB, { nome: "Sala", codigo: c.codigo });
  assert.ok(ok.ok);
  const tv = await banco.tV.findFirst({ where: { academiaId: B } }), ve = (agora) => sinal(banco, { chave: c.chave }, { agora });
  assert.equal((await ve(dia("01-17"))).cara.recado, "Oi");
  const p = await ve(dia("01-18"));
  assert.deepEqual([p.academia, p.conteudo, p.cara.recado, p.cara.qr], ["Academia Dois", { tipo: "academia" }, "", undefined]);
  assert.deepEqual((await treinoNoCelular(banco, tv.publico, { agora: dia("01-18") })).treinos, []);
  const { id: treinoId } = await criarTreino(banco, donaB, { nome: "T", modalidade: "" });
  const aula = await banco.aula.create({ data: { academiaId: B, treinoId, nome: "T", blocos: [], porId: donaB.id, comecaEm: dia("01-18"), desde: dia("01-18"), toqueEm: dia("01-18") } });
  assert.equal(await pausada(dia("01-18", "13:00")), false);
  await banco.aula.update({ where: { id: aula.id }, data: { encerradaEm: dia("01-18", "13:00") } });
  assert.equal(await pausada(dia("01-18", "13:01")), true);
  assert.ok((await salvarRegra(banco, equipe, { dias: "14", tolerancia: "0" })).ok);
  assert.deepEqual([await pausada(dia("01-10")), await pausada(dia("01-11"))], [false, true]);
});

test("COB-13: a gestão contrata e só paga depois do teste; a pausa acaba na hora", async () => {
  for (const [nome, tvs] of [["Mini", "1"], ["Normal", "2"]]) await salvarPlano(banco, equipe, { nome, valor: "100", tvs });
  const { planos } = await lerPlanos(banco, equipe), id = (n) => planos.find((p) => p.nome === n).id;
  for (const nome of ["Um", "Dois"]) { const c = await sinal(banco, {}); assert.ok((await conectarTV(banco, donaB, { nome, codigo: c.codigo })).ok); }
  await banco.academia.update({ where: { id: B }, data: { testeAte: "2027-01-10", testeDias: null } });
  const vai = (d, agora, ator = donaB) => contratar(banco, ator, d, { agora });
  assert.match((await vai({ plano: id("Mini"), dia: "5" }, T0)).erro, /menor do que o seu uso: 2 TVs/);
  for (const plano of ["isenta", "teste", "", "x"]) assert.ok((await vai({ plano, dia: "5", ate: "2027-06-01" }, T0)).erro);
  assert.equal((await casa(B)).testeAte, "2027-01-10");
  assert.match((await vai({ plano: id("Normal"), dia: "5" }, T0, { ...donaB, id: prof.id })).erro, /gestão/);
  assert.match((await vai({ plano: id("Normal"), dia: "5" }, T0, equipe)).erro, /fale com a equipe/); // isenta
  assert.ok((await vai({ plano: id("Normal"), dia: "5" }, T0)).ok);
  assert.deepEqual([(await casa(B)).cobraDesde, (await casa(B)).testeAte], ["2027-02", null]); // 05/01 ainda é teste
  assert.match((await vai({ plano: id("Mini"), dia: "5" }, T0)).erro, /fale com a equipe/);
  assert.deepEqual((await lerCobranca(banco, donaB, { agora: dia("02-01") })).mensalidades.map((m) => m.venceEm), ["2027-02-05"]);
  await banco.academia.update({ where: { id: B }, data: { planoId: null, cobraDesde: null, testeAte: "2027-01-10", testeDias: null } });
  assert.equal(await estaPausada(banco, await casa(B), { agora: dia("03-01") }), true);
  assert.ok((await vai({ plano: id("Normal"), dia: "5" }, dia("03-01"))).ok);
  assert.deepEqual([await estaPausada(banco, await casa(B), { agora: dia("03-01") }), (await casa(B)).cobraDesde], [false, "2027-03"]); // critério 5
});

test("COB-05 e 06: Pix no formato do Banco Central e chaves conferidas", () => {
  // Conferido com a biblioteca pix-utils 2.8.2 e com o CRC do Python.
  assert.equal(cartaPix({ chave: "+5511999998888", nome: "Fulano de Tal", cidade: "SAO PAULO", centavos: 14990, codigo: "TV202701abcdef012345" }), "00020126360014br.gov.bcb.pix0114+55119999988885204000053039865406149.905802BR5913Fulano de Tal6009SAO PAULO62240520TV202701abcdef012345630495C2");
  const chave = (c) => limparPix({ chave: c, nome: "A", cidade: "B" }).dados?.chave;
  assert.deepEqual(["(11) 99999-8888", "+55 11 99999-8888", "529.982.247-25", "11.222.333/0001-81", "A@B.com", "123E4567-e89b-42d3-a456-426614174000", "12345", "111"].map(chave), ["+5511999998888", "+5511999998888", "52998224725", "11222333000181", "a@b.com", "123e4567-e89b-42d3-a456-426614174000", undefined, undefined]);
  assert.deepEqual(["149,9", "1.500", "99.90", "0", "-1", "", "1,234"].map(lerReais), [14990, 150000, 9990, 0, null, null, null]);
});

test("ALN-01 a 08: ficha do aluno por link, só da academia", async () => {
  const um = (await criarTreino(banco, prof, { nome: "A", modalidade: "" })).id, dois = (await criarTreino(banco, prof, { nome: "B", modalidade: "" })).id;
  for (const id of [um, dois]) { const t = await lerTreino(banco, prof, id); await salvarTreino(banco, prof, { ...t, blocos: [{ id: "b", nome: "Força", formato: "Séries", minutos: null, exercicios: [{ id: "e", nome: "Supino com barra", prescricao: "4 × 10" }] }] }); }
  assert.match((await salvarAluno(banco, prof, { nome: "", treinos: [] })).erro, /nome/);
  assert.match((await salvarAluno(banco, prof, { nome: "Ana", telefone: "123" })).erro, /WhatsApp/);
  assert.match((await salvarAluno(banco, donaB, { nome: "Ana", treinos: [um] })).erro, /não está mais/);
  const { id } = await salvarAluno(banco, { ...prof, soEdita: true }, { nome: "Ana Lima", telefone: "(11) 98888-7777", nota: "Treina de manhã", treinos: [dois, um] });
  const [a] = await listarAlunos(banco, prof);
  assert.deepEqual([a.telefone, a.treinos.map((t) => t.nome)], ["5511988887777", ["B", "A"]]);
  assert.equal((await listarAlunos(banco, donaB)).length, 0);
  let f = await fichaDoAluno(banco, a.publico);
  assert.deepEqual([f.nome, f.treinos.map((t) => t.nome), JSON.stringify(f).match(/Lima|98888|manhã/)], ["Ana", ["B", "A"], null]);
  await arquivarTreino(banco, prof, { id: dois });
  assert.deepEqual((await fichaDoAluno(banco, a.publico)).treinos.map((t) => t.nome), ["A"]);
  assert.ok((await salvarAluno(banco, prof, { id, nome: "Ana Lima", treinos: [um] })).ok);
  await recuperarTreino(banco, prof, { id: dois });
  assert.equal((await fichaDoAluno(banco, a.publico)).treinos.length, 2); // ALN-07
  await trocarLink(banco, prof, { id });
  assert.equal(await fichaDoAluno(banco, a.publico), null);
  const { publico } = (await listarAlunos(banco, prof))[0];
  assert.match((await arquivarAluno(banco, donaB, { id })).erro, /Não encontramos/);
  await arquivarAluno(banco, prof, { id });
  assert.equal(await fichaDoAluno(banco, publico), null);
  assert.match((await apagarAluno(banco, prof, { id })).erro, /gestão/);
  assert.ok((await apagarAluno(banco, equipe, { id })).ok);
  assert.equal(await banco.treinoDoAluno.count(), 0);
});

test("SIT-01 a 06: site fora do ar não abre, e professor só aparece se foi escolhido", async () => {
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(200)]).toString("base64");
  await salvarFotoDaConta(banco, prof, jpg); await salvarFotoDaConta(banco, equipe, jpg);
  const [fp, fg] = await Promise.all([prof, equipe].map((c) => banco.fotoDeConta.findUnique({ where: { contaId: c.id } })));
  const dados = { endereco: "academia-um", frase: "Treine perto de casa", whatsapp: "11 98888-7777", instagram: "@academia.um", professores: [prof.id, donaB.id], noAr: false };
  assert.match((await salvarSite(banco, prof, dados)).erro, /gestão/);
  assert.match((await salvarSite(banco, equipe, { ...dados, endereco: "Academia Um!" })).erro, /minúsculas/);
  assert.ok((await salvarSite(banco, equipe, dados)).ok);
  assert.equal(await abrirSite(banco, "academia-um"), null);
  assert.equal(await abrirSite(banco, "academia-um", { previaDe: donaB }), null);
  assert.equal((await abrirSite(banco, "academia-um", { previaDe: equipe })).nome, "Academia Um");
  assert.equal(await fotoNoSite(banco, fp.id), null);
  assert.match((await salvarSite(banco, donaB, dados)).erro, /outra academia/);
  assert.ok((await salvarSite(banco, equipe, { ...dados, noAr: true })).ok);
  let s = await abrirSite(banco, "academia-um");
  assert.deepEqual([s.professores.map((p) => p.nome), s.horario, s.treinos, JSON.stringify(s).includes("@um.com")], [["Lucas Prado"], [], [], false]);
  assert.ok(await fotoNoSite(banco, fp.id));
  assert.equal(await fotoNoSite(banco, fg.id), null);
  await desativar(banco, equipe, { id: prof.id });
  s = await abrirSite(banco, "academia-um");
  assert.deepEqual([s.professores, await fotoNoSite(banco, fp.id)], [[], null]);
  assert.equal(sugerirEndereco("Força & Ação – Centro"), "forca-acao-centro");
  assert.deepEqual([lerInstagram("https://instagram.com/abc/?x=1"), lerInstagram("a b")], ["abc", null]);
  const d = { ini: 360, fim: 1320 };
  assert.deepEqual(horarioEmLinhas([d, d, d, d, d, { ini: 480, fim: 750 }, null]), [["Segunda a sexta", "6h às 22h"], ["Sábado", "8h às 12h30"], ["Domingo", "Fechada"]]);
});
