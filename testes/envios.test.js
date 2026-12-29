import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { banco, migrar, comGestao, MIN } from "./apoio.js";
import { criarTreino, salvarTreino, arquivarTreino, lerTreino } from "../lib/servidor/treinos.js";
import { enviarTreino, desfazerEnvio, trocarConteudo, voltarProgramacao, ondeEsta } from "../lib/servidor/envios.js";
import { instante } from "../lib/horario.js";
import { sinal, conectarTV, listarTVs } from "../lib/servidor/tvs.js";
import { estadoTreino, mudouEstrutura } from "../lib/treino.js";

let gestao, prof, tv1, tv2;
before(migrar);
const T0 = new Date("2026-12-28T13:00:00Z"); // 10h em São Paulo
const em = (min) => new Date(T0.getTime() + min * MIN);
async function novaTV(nome) {
  const { chave, codigo } = await sinal(banco, {}, { agora: T0 });
  assert.ok((await conectarTV(banco, gestao, { codigo, nome }, { agora: T0 })).ok);
  return { chave, id: (await banco.tV.findFirst({ where: { nome } })).id };
}
beforeEach(async () => {
  gestao = await comGestao();
  prof = await banco.conta.create({ data: { nome: "Lucas", email: "l@um.com", senhaHash: "x.y", academiaId: gestao.academiaId, situacao: "ATIVA" } });
  [tv1, tv2] = [await novaTV("Sala 1"), await novaTV("Sala 2")];
});
after(() => banco.$disconnect());

const blocos = (carga = "4 × 10", ...nomes) => [{ id: "b1", nome: "Força", formato: "Séries", minutos: null, exercicios: ["Supino", ...nomes].map((nome, i) => ({ id: "e" + i, nome, prescricao: carga })) }];
async function treino(nome = "Treino A") {
  const { id } = await criarTreino(banco, prof, { nome }, { agora: T0 });
  await muda(id, blocos());
  return id;
}
async function muda(id, bs) {
  const t = await lerTreino(banco, prof, id);
  assert.ok((await salvarTreino(banco, prof, { id, versao: t.versao, nome: t.nome, modalidade: t.modalidade, blocos: bs }, { agora: T0 })).versao);
}
const envia = async (id, tvs = [], agora = T0, versao) =>
  enviarTreino(banco, prof, { id, versao: versao ?? (await lerTreino(banco, prof, id)).versao, tvs }, { agora });
const naTela = async (tv, agora = T0) => (await sinal(banco, { chave: tv.chave }, { agora })).conteudo;
const carga = (c) => c.blocos[0].exercicios[0].prescricao;
const estado = async (id, agora = T0) => estadoTreino(await lerTreino(banco, prof, id), (await ondeEsta(banco, prof, { agora })).get(id));

test("ENV-01, ENV-05 e critério 1 da spec 3: a TV mostra só a versão enviada", async () => {
  const id = await treino();
  assert.equal(await estado(id), "Rascunho");
  assert.deepEqual(await naTela(tv1), { tipo: "academia" });
  assert.deepEqual((await envia(id, [tv1.id])).tvs, ["Sala 1"]);
  assert.equal((await naTela(tv1)).nome, "Treino A");
  assert.deepEqual(await naTela(tv2), { tipo: "academia" });
  assert.equal(await estado(id), "Na TV");
  await muda(id, blocos("5 × 5"));
  assert.equal(await estado(id), "Mudanças não enviadas");
  assert.equal(carga(await naTela(tv1)), "4 × 10");
});

test("TRE-16 sem TV conectada mostrando, o estado é Fora da TV", async () => {
  const id = await treino();
  await envia(id, [tv1.id]);
  assert.equal(await estado(id, em(2)), "Fora da TV");
});

test("ENV-02 enviar muda todas as TVs que mostram o treino", async () => {
  const id = await treino();
  await envia(id, [tv1.id, tv2.id]);
  await muda(id, blocos("5 × 5"));
  assert.deepEqual((await envia(id, [])).tvs, ["Sala 1", "Sala 2"]);
  assert.equal(carga(await naTela(tv1)), "5 × 5");
  assert.equal(carga(await naTela(tv2)), "5 × 5");
});

test("a TV recebe os blocos de novo só quando o envio muda", async () => {
  const id = await treino();
  await envia(id, [tv1.id]);
  const c = await naTela(tv1);
  const de = async (tem) => (await sinal(banco, { chave: tv1.chave, tem }, { agora: T0 })).conteudo;
  assert.deepEqual(await de(c.envio), { tipo: "treino", envio: c.envio });
  await muda(id, blocos("5 × 5"));
  await envia(id);
  assert.equal(carga(await de(c.envio)), "5 × 5");
});

test("ENV-06 TV sem conexão não pode ser escolhida, e nada é enviado", async () => {
  const id = await treino();
  assert.match((await envia(id, [tv1.id], em(2))).erro, /Sala 1.*sem conexão/);
  assert.equal(await estado(id), "Rascunho");
});

test("ENV-07 vale até o fim do dia no fuso da academia", async () => {
  const id = await treino();
  await envia(id, [tv1.id]);
  const meiaNoite = new Date("2026-12-29T03:00:00Z");
  assert.equal(instante("2026-12-28", 1440, "America/Sao_Paulo").getTime(), meiaNoite.getTime());
  assert.equal(instante("2026-03-08", 1440, "America/New_York").toISOString(), "2026-03-09T04:00:00.000Z", "dia de 23 horas");
  assert.equal(instante("2026-03-08", 720, "America/New_York").toISOString(), "2026-03-08T16:00:00.000Z");
  assert.equal((await naTela(tv1, new Date(meiaNoite.getTime() - 1))).tipo, "treino");
  assert.equal((await naTela(tv1, meiaNoite)).tipo, "academia");
});

test("TRE-14 e TRE-18 não envia treino incompleto nem versão que a pessoa não viu", async () => {
  const { id } = await criarTreino(banco, prof, { nome: "Vazio" }, { agora: T0 });
  assert.match((await envia(id, [tv1.id])).erro, /exercício 1/);
  const ok = await treino();
  assert.match((await envia(ok, [tv1.id], T0, 1)).erro, /mudou/);
  assert.match((await envia(ok, [])).erro, /Escolha/);
  assert.equal(await banco.envio.count(), 0);
});

test("ENV-13 desfazer devolve a versão anterior e mantém o texto em edição", async () => {
  const id = await treino();
  await envia(id, [tv1.id]);
  await muda(id, blocos("5 × 5"));
  const r = await envia(id);
  assert.deepEqual(await desfazerEnvio(banco, prof, { id, envio: r.envio, anterior: r.anterior }), { ok: true });
  assert.equal(carga(await naTela(tv1)), "4 × 10");
  assert.equal((await lerTreino(banco, prof, id)).blocos[0].exercicios[0].prescricao, "5 × 5");
  assert.equal(await estado(id), "Mudanças não enviadas");
});

test("ENV-13 não desfaz o envio que outra pessoa fez depois, nem usa envio de outro treino", async () => {
  const id = await treino();
  await envia(id, [tv1.id]);
  await muda(id, blocos("5 × 5"));
  const r = await envia(id);
  const outro = await envia(await treino("B"), [tv2.id]);
  assert.ok((await desfazerEnvio(banco, prof, { id, envio: r.envio, anterior: outro.envio })).erro);
  await muda(id, blocos("6 × 6"));
  await envia(id);
  assert.match((await desfazerEnvio(banco, prof, { id, envio: r.envio, anterior: r.anterior })).erro, /já enviou/);
  assert.equal(carga(await naTela(tv1)), "6 × 6");
});

test("ENV-18 guarda as 10 últimas versões, e reenviar igual não cria outra", async () => {
  const id = await treino();
  for (let i = 0; i < 12; i++) {
    await muda(id, blocos(`${i} × 1`));
    await envia(id, [tv1.id], new Date(T0.getTime() + i));
  }
  await envia(id, [tv2.id]);
  assert.equal(await banco.envio.count(), 10);
  assert.equal(carga(await naTela(tv2)), "11 × 1");
});

test("ENV-11 e ENV-12 só mudança de blocos ou exercícios pede prévia", () => {
  const a = blocos();
  assert.equal(mudouEstrutura(a, blocos("9 × 9")), false);
  assert.equal(mudouEstrutura(a, [{ ...a[0], nome: "Outro", minutos: 5 }]), false);
  assert.equal(mudouEstrutura(a, blocos("4 × 10", "Remada")), true);
  assert.equal(mudouEstrutura(a, [{ ...a[0], exercicios: [{ ...a[0].exercicios[0], nome: "Supino reto" }] }]), true);
  assert.equal(mudouEstrutura(a, []), true);
});

test("ENV-15, ENV-16 e ENV-17 professor troca o conteúdo e volta para a programação", async () => {
  const [a, b] = [await treino(), await treino("B")];
  await envia(a, [tv1.id]);
  const troca = (treinoId, agora = T0) => trocarConteudo(banco, prof, { tv: tv1.id, treino: treinoId }, { agora });
  assert.match((await troca(b)).erro, /enviado/, "rascunho não vai para a TV pela troca");
  await envia(b, [tv2.id]);
  assert.ok((await troca(b, em(5))).ok, "TV sem conexão aceita e muda quando voltar");
  assert.equal((await naTela(tv1, em(6))).nome, "B");
  assert.ok((await troca("")).ok);
  assert.deepEqual(await naTela(tv1), { tipo: "academia" });
  const lista = async () => (await listarTVs(banco, prof, { agora: T0 }))[0];
  assert.deepEqual([(await lista()).conteudo, (await lista()).motivo], ["Tela da academia", "Trocado à mão, até o fim do dia"]);
  assert.ok((await voltarProgramacao(banco, prof, { tv: tv1.id })).ok);
  assert.equal((await lista()).motivo, "Conteúdo padrão");
});

test("TRE-21 não arquiva treino que está em uma TV, e diz onde", async () => {
  const id = await treino();
  await envia(id, [tv1.id]);
  assert.match((await arquivarTreino(banco, prof, { id }, { agora: T0 })).erro, /Sala 1/);
  assert.ok((await arquivarTreino(banco, prof, { id }, { agora: em(24 * 60) })).ok);
  assert.ok((await envia(id, [tv1.id])).erro, "arquivado não vai para a TV");
  assert.match((await trocarConteudo(banco, prof, { tv: tv1.id, treino: id }, { agora: T0 })).erro, /enviado/);
});

test("GER-07 envio não alcança TV nem treino de outra academia", async () => {
  const outra = await banco.academia.create({ data: { nome: "Dois" } });
  const z = await banco.conta.create({ data: { nome: "Z", email: "z@d.com", senhaHash: "x.y", academiaId: outra.id, situacao: "ATIVA" } });
  const alheia = await banco.tV.create({ data: { academiaId: outra.id, nome: "Alheia", chaveHash: "h", vistaEm: T0 } });
  const id = await treino();
  assert.ok((await envia(id, [tv1.id, alheia.id])).erro);
  assert.equal(await estado(id), "Rascunho");
  const versao = (await lerTreino(banco, prof, id)).versao;
  assert.ok((await enviarTreino(banco, z, { id, versao, tvs: [alheia.id] }, { agora: T0 })).erro);
  await envia(id, [tv1.id]);
  assert.ok((await trocarConteudo(banco, z, { tv: alheia.id, treino: id }, { agora: T0 })).erro);
  assert.ok((await voltarProgramacao(banco, z, { tv: tv1.id })).erro);
  assert.equal((await ondeEsta(banco, z, { agora: T0 })).size, 0);
});

test("ENV-21 a divisão em duas telas vai no envio, fica no envio direto e volta no desfazer", async () => {
  const id = await treino();
  const { versao } = await lerTreino(banco, prof, id);
  const a = await envia(id, [tv1.id]);
  assert.equal((await naTela(tv1)).duasTelas, false);
  const b = await enviarTreino(banco, prof, { id, versao, tvs: [], duasTelas: true }, { agora: T0 });
  assert.equal(b.anterior, a.envio);
  assert.equal((await naTela(tv1)).duasTelas, true);
  await muda(id, blocos("5 × 5"));
  await envia(id);
  assert.equal((await naTela(tv1)).duasTelas, true);
  const c = await enviarTreino(banco, prof, { id, versao: versao + 1, tvs: [], duasTelas: false }, { agora: T0 });
  assert.equal((await naTela(tv1)).duasTelas, false);
  assert.ok((await desfazerEnvio(banco, prof, { id, envio: c.envio, anterior: c.anterior })).ok);
  assert.equal((await naTela(tv1)).duasTelas, true);
});

test("ENV-22 um bloco por vez vai no envio, exclui as duas telas e fica no envio direto", async () => {
  const id = await treino();
  const { versao } = await lerTreino(banco, prof, id);
  await envia(id, [tv1.id]);
  const manda = async (mais) => { assert.ok((await enviarTreino(banco, prof, { id, versao, tvs: [], ...mais }, { agora: T0 })).envio); const t = await naTela(tv1); return [t.duasTelas, t.umBloco ?? false]; };
  assert.deepEqual(await manda({ duasTelas: false, umBloco: true }), [false, true]);
  assert.deepEqual(await manda({}), [false, true]);
  assert.deepEqual(await manda({ duasTelas: true, umBloco: false }), [true, false]);
  assert.deepEqual(await manda({ duasTelas: false, umBloco: false }), [false, false]);
});
