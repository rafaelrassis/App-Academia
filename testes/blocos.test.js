import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { banco, migrar, comGestao, MIN } from "./apoio.js";
import { atualizarUsos, listarBlocos, removerBloco, restaurarBloco, salvarBloco, travarBloco, usosDoBloco } from "../lib/servidor/blocos.js";
import { criarTreino, lerTreino, salvarTreino } from "../lib/servidor/treinos.js";
import { ajustar, blocosIniciais, contarMudancas, limparBlocos, mesmoConteudo, mesmoDocumento, novoBloco, travar, usarSalvos } from "../lib/treino.js";

let gestao, lucas, marina;
const conta = (nome, email) => banco.conta.create({ data: { nome, email, senhaHash: "x.y", academiaId: gestao.academiaId, situacao: "ATIVA" } });
before(migrar);
beforeEach(async () => { gestao = await comGestao(); lucas = await conta("Lucas Prado", "l@um.com"); marina = await conta("Marina Souza", "m@um.com"); });
after(() => banco.$disconnect());

const T0 = new Date("2026-12-28T12:00:00Z");
const ex = (nome, prescricao = "4 × 10") => ({ id: `e-${nome}`, nome, prescricao });
const bl = (nome, muda = {}) => ({ id: `b-${nome}`, nome, formato: "Séries", minutos: null, exercicios: [ex("Agachamento"), ex("Supino", "")], ...muda });
const salvar = (ator, bloco, substituir) => salvarBloco(banco, ator, { bloco, substituir }, { agora: T0 });
const grava = async (t, ator, blocos, extra = {}) => salvarTreino(banco, ator, { id: t.id, versao: t.versao, nome: t.nome, modalidade: t.modalidade, blocos, ...extra });
async function treinoCom(blocos, ator = gestao) {
  const { id } = await criarTreino(banco, ator, { nome: "Treino A", modalidade: "" });
  const r = await grava(await lerTreino(banco, ator, id), ator, blocos);
  assert.ok(r.versao, JSON.stringify(r));
  return lerTreino(banco, ator, id);
}
const ler = (t) => lerTreino(banco, gestao, t.id);
const doBanco = async (t) => limparBlocos((await ler(t)).blocos);

test("BLO-01, 02 e 17: a academia toda vê quem salvou e quem mudou; bloco incompleto não salva", async () => {
  assert.match((await salvar(marina, bl(""))).erro, /nome ao bloco/);
  assert.match((await salvar(marina, bl("X", { exercicios: [ex("")] }))).erro, /exercícios/);
  assert.match((await salvar(marina, bl("X", { exercicios: [] }))).erro, /exercícios/);
  assert.deepEqual(await salvar(marina, bl("Força")), { ok: true });
  const [b] = await listarBlocos(banco, lucas);
  assert.deepEqual([b.nome, b.por, b.mudou, b.pode], ["Força", "Marina Souza", null, false]);
  await travarBloco(banco, gestao, { id: b.id, trava: "base" }, { agora: new Date(T0.getTime() + MIN) });
  const [m] = await listarBlocos(banco, marina);
  assert.deepEqual([m.por, m.mudou.por, m.trava, m.pode], ["Marina Souza", "Helena Dias", "base", false]);
  const { id: academiaId } = await banco.academia.create({ data: { nome: "Outra" } });
  assert.deepEqual(await listarBlocos(banco, { ...gestao, academiaId }), []);
  assert.match((await removerBloco(banco, { ...gestao, academiaId }, { id: b.id })).erro, /não está/);
});

test("BLO-05, 06 e critério 2: nome repetido pede confirmação ao dono e é recusado para os outros", async () => {
  await salvar(marina, bl("Força"));
  assert.match((await salvar(lucas, bl("força"))).erro, /bloco de Marina Souza com esse nome. Use outro/);
  const { existe } = await salvar(marina, bl(" FORÇA "));
  assert.equal(existe.nome, "Força");
  assert.equal((await salvar(marina, bl("Força", { formato: "EMOM" }), existe.id)).trocou, true);
  assert.equal((await salvar(marina, bl("Força", { formato: "EMOM", forca: 40 }), existe.id)).trocou, true);
  assert.deepEqual((await listarBlocos(banco, marina)).filter((b) => b.nome === "Força").map((b) => [b.forca, b.descanso]), [[40, null]]); // TRE-25
  assert.equal(usarSalvos([], await listarBlocos(banco, marina)).find((b) => b.nome === "Força").forca, 40);
  assert.equal((await salvar(gestao, bl("Força", { formato: "AMRAP" }), existe.id)).trocou, true);
  const [b, ...resto] = await listarBlocos(banco, marina);
  assert.deepEqual([b.formato, b.por, b.pode, resto.length], ["AMRAP", "Marina Souza", true, 0]);
  await travarBloco(banco, gestao, { id: b.id, trava: "tudo" });
  assert.match((await salvar(marina, bl("Força"), b.id)).erro, /travado pela gestão/);
  assert.match((await removerBloco(banco, marina, { id: b.id })).erro, /não está/);
  assert.match((await travarBloco(banco, marina, { id: b.id, trava: "" })).erro, /Só a gestão/);
  await salvar(gestao, bl("Força"), b.id);
  assert.equal((await listarBlocos(banco, gestao))[0].trava, "tudo", "substituir não tira a trava");
  const juntos = await Promise.all([salvar(lucas, bl("Novo")), salvar(marina, bl("novo"))]);
  assert.equal(juntos.filter((r) => r.ok).length, 1, "dois ao mesmo tempo: só um salva");
});

test("BLO-07 remover e desfazer", async () => {
  await salvar(lucas, bl("Core"));
  const [{ id }] = await listarBlocos(banco, lucas);
  assert.match((await removerBloco(banco, marina, { id })).erro, /não está/);
  assert.deepEqual(await removerBloco(banco, lucas, { id }), { ok: true });
  assert.deepEqual(await listarBlocos(banco, lucas), []);
  assert.deepEqual(await restaurarBloco(banco, lucas, { id }), { ok: true });
  assert.equal((await listarBlocos(banco, lucas)).length, 1);
  await removerBloco(banco, lucas, { id });
  await salvar(marina, bl("core"));
  assert.match((await restaurarBloco(banco, lucas, { id })).erro, /Já existe outro/);
  await removerBloco(banco, lucas, { id: "x" }, { agora: new Date(Date.now() + 2 * 86_400_000) });
  assert.equal(await banco.blocoSalvo.count(), 1, "depois de um dia, some de vez");
});

test("BLO-03, 04, 09 e critério 3: entra uma cópia no fim, com a trava, e o vazio inicial sai", async () => {
  await salvar(gestao, bl("Força", { trava: "base" }));
  const salvos = await listarBlocos(banco, lucas);
  const blocos = usarSalvos(blocosIniciais(), salvos);
  assert.deepEqual(blocos.map((b) => [b.nome, b.trava, b.solto]), [["Força", "base", true]]);
  const cheio = usarSalvos([bl("Aquecimento"), novoBloco()], salvos);
  assert.deepEqual(cheio.map((b) => b.nome), ["Aquecimento", "Força"]);
  assert.notEqual(blocos[0].exercicios[0].id, cheio[1].exercicios[0].id);
  const t = await treinoCom(blocos, lucas);
  await salvar(gestao, bl("Força", { exercicios: [ex("Outro")] }), salvos[0].id);
  assert.equal((await doBanco(t))[0].exercicios[0].nome, "Agachamento");
});

test("BLO-08 e critério 1: só carga e repetições", async () => {
  const t = await treinoCom([bl("A", { trava: "base" }), bl("B")]);
  const [a, b] = limparBlocos(t.blocos);
  // tela que tenta mudar o que não pode, junto com a carga, a ordem e um bloco livre
  const r = await grava(t, lucas, [{ ...b, nome: "B2" }, { ...a, trava: undefined, nome: "Z", minutos: 9, exercicios: [{ ...a.exercicios[0], nome: "Z", prescricao: "4 × 8" }] }]);
  assert.ok(r.blocos, "a tela recebe o que valeu");
  const [b2, a2] = await doBanco(t);
  assert.equal(b2.nome, "B2");
  assert.deepEqual([a2.nome, a2.minutos, a2.trava, a2.exercicios.length], ["A", null, "base", 2]);
  assert.deepEqual(a2.exercicios[0], { id: "e-Agachamento", nome: "Agachamento", prescricao: "4 × 8", era: "4 × 10" });
  assert.equal(contarMudancas([b2, a2]), 1);
});

test("BLO-08 só usar: nada muda, só a ordem", async () => {
  const t = await treinoCom([bl("A", { trava: "tudo" }), bl("B")]);
  const [a, b] = limparBlocos(t.blocos);
  await grava(t, lucas, [b, { ...a, exercicios: a.exercicios.map((x) => ajustar(x, "1 × 1")) }]);
  const [, a2] = await doBanco(t);
  assert.deepEqual(a2, a);
});

test("BLO-10 e 11: remove a cópia, não o travado no próprio treino; o professor não trava nem destrava", async () => {
  const t = await treinoCom([bl("A", { trava: "tudo" }), bl("B", { trava: "tudo", solto: true }), bl("C")]);
  const c = limparBlocos(t.blocos)[2];
  await grava(t, lucas, [{ ...c, trava: "tudo" }]);
  assert.deepEqual((await doBanco(t)).map((b) => [b.nome, b.trava]), [["A", "tudo"], ["C", undefined]]);
  assert.match((await salvar(lucas, bl("A", { trava: "base" }))).erro, /travado/);
  const copia = await criarTreino(banco, lucas, { nome: "Cópia", modalidade: "", copiaDe: t.id });
  assert.deepEqual((await doBanco(copia)).map((b) => [b.trava, b.solto]), [["tudo", true], [undefined, undefined]]);
  await grava(await ler(t), gestao, []);
  assert.deepEqual(await doBanco(t), [], "a trava não limita a gestão");
});

test("BLO-12 a 14 e 16: original guardado, voltar, aceitar e destravar", async () => {
  const x = { id: "1", nome: "A", prescricao: "4 × 10" };
  const m = ajustar(ajustar(x, "4 × 8"), "4 × 6");
  assert.equal(m.era, "4 × 10");
  assert.deepEqual(ajustar(m, "4 × 10"), x);
  assert.equal(ajustar({ ...x, prescricao: "" }, "10").era, "");
  assert.deepEqual(travar(bl("A", { trava: "base", solto: true, exercicios: [m] }), ""), bl("A", { exercicios: [{ ...x, prescricao: "4 × 6" }] }));
  assert.equal(limparBlocos([bl("A", { exercicios: [m] })])[0].exercicios[0].era, undefined, "sem trava não há marca");
  const t = await treinoCom([bl("A", { trava: "base", exercicios: [x] })]);
  await grava(t, lucas, [bl("A", { exercicios: [{ ...x, prescricao: "4 × 8" }] })]);
  const agora = await ler(t);
  const [a] = limparBlocos(agora.blocos);
  await grava(agora, gestao, [{ ...a, exercicios: a.exercicios.map(({ era, ...e }) => e) }]);
  const aceito = await ler(t);
  await grava(aceito, lucas, [bl("A", { exercicios: [{ ...x, prescricao: "5 × 5" }] })]);
  assert.equal((await doBanco(t))[0].exercicios[0].era, "4 × 8", "o aceito vira o novo original");
});

test("a trava posta enquanto o professor editava vale para a versão dele", async () => {
  const t = await treinoCom([bl("A"), bl("B")]);
  const [a, b] = limparBlocos(t.blocos);
  await grava(t, gestao, [travar(a, "tudo"), b]);
  const { conflito } = await grava(t, lucas, [{ ...b, nome: "B2" }]);
  assert.equal(conflito.por, "Helena Dias");
  const r = await grava({ ...t, versao: conflito.versao }, lucas, [{ ...b, nome: "B2" }]);
  assert.deepEqual(r.blocos.map((x) => [x.nome, x.trava]), [["A", "tudo"], ["B2", undefined]]);
  const repete = await grava({ ...t, versao: conflito.versao }, lucas, [{ ...b, nome: "B2" }]);
  assert.equal(repete.versao, r.versao, "resposta perdida: repetir não vira conflito");
});

test("travar não conta como mudança não enviada, mas é salvo", () => {
  const a = { nome: "T", modalidade: "Geral", blocos: [bl("A")] };
  const b = { ...a, blocos: [travar(bl("A"), "base")] };
  assert.equal(mesmoConteudo(a, b), true);
  assert.equal(mesmoDocumento(a, b), false);
});

const doSalvo = async (nome) => (await listarBlocos(banco, gestao)).find((b) => b.nome === nome);
const usos = async (ator, id, menos) => (await usosDoBloco(banco, ator, { id, menos })).usos;
async function comBlocoAntigo() {
  await salvar(marina, bl("Força"));
  const antigo = await doSalvo("Força");
  const igual = await treinoCom([bl("Outro"), ...usarSalvos([], [antigo])]);
  const ajustado = await treinoCom(usarSalvos([], [antigo]).map((b) => ({ ...b, exercicios: b.exercicios.map((x, i) => (i ? x : { ...x, prescricao: "5 × 5 · 90 kg" })) })));
  const nome = await treinoCom([bl("FORÇA", { exercicios: [ex("Terra")] })]);
  await treinoCom([bl("Aeróbico")]);
  await salvar(marina, bl("Força", { minutos: 12, exercicios: [ex("Agachamento", "3 × 8")] }), antigo.id);
  return { id: antigo.id, igual, ajustado, nome };
}

test("BLO-18 e 19: lista quem tem a versão antiga, e só o sem ajuste vem marcado", async () => {
  const { id, igual, ajustado, nome } = await comBlocoAntigo();
  const l = await usos(marina, id);
  assert.deepEqual(l.map((u) => [u.id, u.igual, u.ligado]).sort(), [[igual.id, true, true], [ajustado.id, false, true], [nome.id, false, false]].sort());
  assert.equal((await usos(marina, id, igual.id)).length, 2);
  assert.match((await usosDoBloco(banco, lucas, { id })).erro, /Só quem salvou/);
  const r = await atualizarUsos(banco, marina, { id, treinos: [{ id: igual.id, versao: igual.versao }, { id: ajustado.id, versao: 0 }], enviar: true });
  assert.deepEqual([r.mudou, r.enviados, r.pulados.length], [1, 0, 1]);
  const [outro, b] = await doBanco(igual);
  assert.deepEqual([outro.nome, b.id, b.salvo, b.minutos, b.exercicios.map((x) => x.prescricao)], ["Outro", (await limparBlocos(igual.blocos))[1].id, id, 12, ["3 × 8"]]);
  assert.equal((await doBanco(ajustado))[0].exercicios[0].prescricao, "5 × 5 · 90 kg");
  assert.equal((await usos(marina, id)).length, 2);
  const { id: academiaId } = await banco.academia.create({ data: { nome: "Outra" } });
  assert.match((await atualizarUsos(banco, { ...gestao, academiaId }, { id, treinos: [{ id: igual.id, versao: 3 }] })).erro, /não está/);
});

test("BLO-18: duas trocas seguidas ainda reconhecem a primeira versão, e nome mudado no treino não vem marcado", async () => {
  const { id, igual } = await comBlocoAntigo();
  await salvar(marina, bl("Força", { minutos: 15 }), id);
  assert.equal((await usos(marina, id)).find((u) => u.id === igual.id).igual, true);
  await grava(await ler(igual), gestao, (await doBanco(igual)).map((b, i) => (i ? { ...b, nome: "Força leve" } : b)));
  assert.equal((await usos(marina, id)).find((u) => u.id === igual.id).igual, false);
});

test("BLO-20: envia só quem não tinha outra mudança, e professor não troca bloco travado", async () => {
  const { id, igual, ajustado, nome } = await comBlocoAntigo();
  const { gravarEnvio, travarTreino } = await import("../lib/servidor/envios.js");
  for (const t of [igual, ajustado]) await banco.$transaction(async (tx) => gravarEnvio(tx, gestao, await travarTreino(tx, gestao, t.id), { versao: t.versao }, T0));
  const antes = await doBanco(ajustado);
  await grava(await ler(ajustado), gestao, [...antes, bl("Novo")]);
  await grava(await ler(nome), gestao, (await doBanco(nome)).map((b) => travar(b, "tudo")));
  assert.equal((await usos(marina, id)).some((u) => u.id === nome.id), false);
  assert.equal((await usos(gestao, id)).some((u) => u.id === nome.id), true);
  const vistos = (await usos(marina, id)).map(({ id: i, versao }) => ({ id: i, versao }));
  const r = await atualizarUsos(banco, marina, { id, treinos: vistos, enviar: true });
  assert.deepEqual([r.mudou, r.enviados], [2, 1]);
  assert.equal(mesmoConteudo(await ler(igual), (await ler(igual)).envioAtual), true);
  assert.equal(mesmoConteudo(await ler(ajustado), (await ler(ajustado)).envioAtual), false);
});
