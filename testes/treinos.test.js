import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { banco, migrar, comGestao, MIN } from "./apoio.js";
import { criarTreino, salvarTreino, arquivarTreino, recuperarTreino, listarTreinos, lerTreino, listarModalidades } from "../lib/servidor/treinos.js";
import { problema, chaveModalidade } from "../lib/treino.js";

let gestao, prof;
before(migrar);
beforeEach(async () => {
  gestao = await comGestao();
  prof = await banco.conta.create({ data: { nome: "Lucas Prado", email: "l@um.com", senhaHash: "x.y", academiaId: gestao.academiaId, situacao: "ATIVA" } });
});
after(() => banco.$disconnect());

const T0 = new Date("2026-12-28T12:00:00Z");
const cria = async (dados = {}, ator = prof) => {
  const r = await criarTreino(banco, ator, { nome: "Treino A", modalidade: "", ...dados }, { agora: T0 });
  assert.equal(r.erro, undefined);
  return lerTreino(banco, ator, r.id);
};
const corpo = (t, muda = {}) => ({ id: t.id, versao: t.versao, nome: t.nome, modalidade: t.modalidade, blocos: t.blocos, ...muda });
const salva = (t, muda, ator = prof, agora = T0) => salvarTreino(banco, ator, corpo(t, muda), { agora });
const comCarga = (t, prescricao) => t.blocos.map((b) => ({ ...b, exercicios: [{ id: "e1", nome: "Agachamento", prescricao }] }));

test("TRE-03 e TRE-04 em branco: nome obrigatório, Geral e bloco Aquecimento", async () => {
  assert.match((await criarTreino(banco, prof, { nome: "  " })).erro, /nome/);
  const t = await cria({ nome: "  Treino   A " });
  assert.deepEqual([t.nome, t.modalidade, t.versao], ["Treino A", "Geral", 1]);
  assert.equal(t.blocos.length, 1);
  assert.deepEqual([t.blocos[0].nome, t.blocos[0].formato, t.blocos[0].minutos], ["Aquecimento", "Tempo livre", 10]);
});

test("TRE-05 e critério 3: mudar a cópia não muda o original", async () => {
  const a = await cria();
  await salva(a, { blocos: comCarga(a, "4 × 10") });
  const b = await cria({ nome: "Treino B", copiaDe: a.id }, gestao);
  assert.equal(b.blocos[0].exercicios[0].prescricao, "4 × 10");
  assert.notEqual(b.blocos[0].id, a.blocos[0].id);
  await salva(b, { blocos: comCarga(b, "5 × 5") });
  assert.equal((await lerTreino(banco, prof, a.id)).blocos[0].exercicios[0].prescricao, "4 × 10");
});

test("TRE-22 e critério 6: modalidade repetida usa a grafia que já existe", async () => {
  await cria({ modalidade: "CrossFit" });
  assert.equal((await cria({ modalidade: " cross fit " })).modalidade, "CrossFit");
  const t = await cria({ modalidade: "Musculação" });
  assert.equal((await salva(t, { modalidade: "crossfit" })).modalidade, "CrossFit");
  assert.equal(chaveModalidade("MUSCULAÇÃO"), chaveModalidade("musculacao "));
  const so = await cria({ modalidade: "yoga" });
  assert.equal((await salva(so, { modalidade: "Yoga" })).modalidade, "Yoga", "dá para corrigir a única");
  assert.deepEqual(await listarModalidades(banco, prof), ["CrossFit", "Yoga"]);
});

test("TRE-17 qualquer pessoa da equipe edita, e fica quem mudou por último", async () => {
  const t = await cria({}, gestao);
  const r = await salva(t, { nome: "Outro" }, prof, new Date(T0.getTime() + MIN));
  assert.equal(r.versao, 2);
  const lido = await lerTreino(banco, gestao, t.id);
  assert.deepEqual([lido.nome, lido.mudadoPor.nome, lido.mudadoEm.getTime()], ["Outro", "Lucas Prado", T0.getTime() + MIN]);
});

test("TRE-18 e critério 4: quem grava sobre versão velha recebe o aviso e nada muda", async () => {
  const t = await cria();
  await salva(t, { nome: "Da Helena" }, gestao);
  const r = await salva(t, { nome: "Do Lucas" });
  assert.equal(r.conflito.por, "Helena Dias");
  assert.equal(r.conflito.nome, "Da Helena");
  assert.equal((await lerTreino(banco, prof, t.id)).nome, "Da Helena");
  assert.equal((await salva(t, { nome: "Do Lucas", versao: r.conflito.versao })).versao, 3, "ficar com a sua");
});

test("TRE-18 duas gravações ao mesmo tempo: uma vale, a outra é avisada", async () => {
  const t = await cria();
  const rs = await Promise.all([salva(t, { nome: "X" }), salva(t, { nome: "Y" }, gestao)]);
  assert.equal(rs.filter((r) => r.versao === 2).length, 1);
  assert.equal(rs.filter((r) => r.conflito).length, 1);
});

test("TRE-13 repetir a mesma gravação, sem saber se deu certo, não vira conflito", async () => {
  const t = await cria();
  const muda = { nome: "X", blocos: comCarga(t, "3 × 8") };
  assert.equal((await salva(t, muda)).versao, 2);
  assert.equal((await salva(t, muda)).versao, 2);
});

test("TRE-06 e TRE-20 arquivar tira da lista e recuperar devolve igual", async () => {
  const t = await cria();
  await salva(t, { nome: "Pernas" });
  const antes = await lerTreino(banco, prof, t.id);
  assert.deepEqual(await arquivarTreino(banco, prof, { id: t.id }), { ok: true });
  assert.equal((await listarTreinos(banco, prof)).length, 0);
  assert.equal((await listarTreinos(banco, prof, { arquivados: true })).length, 1);
  assert.match((await salva(antes, { nome: "Z" })).erro, /arquivado/);
  assert.ok((await criarTreino(banco, prof, { nome: "C", copiaDe: t.id })).erro);
  assert.deepEqual(await recuperarTreino(banco, gestao, { id: t.id }), { ok: true });
  assert.deepEqual(await lerTreino(banco, prof, t.id), antes);
});

test("TRE-09 e TRE-10 o servidor recusa treino fora do formato", async () => {
  const t = await cria();
  const [b] = t.blocos;
  const e = { id: "e", nome: "", prescricao: "" };
  const ruins = [
    null, "x", {}, [null], [{ ...b, formato: "Livre" }], [{ ...b, minutos: 181 }], [{ ...b, minutos: -1 }], [{ ...b, minutos: 1.5 }],
    [{ ...b, nome: "x".repeat(61) }], [b, b], [{ ...b, exercicios: [e, e] }], [{ ...b, exercicios: [{ ...e, nome: 5 }] }],
    Array.from({ length: 31 }, (_, i) => ({ ...b, id: "b" + i })),
  ];
  for (const blocos of ruins) assert.ok((await salva(t, { blocos })).erro, JSON.stringify(blocos)?.slice(0, 80));
  assert.equal((await lerTreino(banco, prof, t.id)).versao, 1);
  await salva(t, { blocos: [{ ...b, minutos: 0, intruso: 1, exercicios: [] }] });
  const [g] = (await lerTreino(banco, prof, t.id)).blocos;
  assert.equal(g.minutos, null, "0 é tempo livre");
  assert.equal(g.intruso, undefined);
});

test("TRE-14 diz o que falta e em qual bloco", () => {
  const b = (nome, ...ex) => ({ id: nome, nome, formato: "Séries", minutos: null, exercicios: ex.map((n) => ({ id: n, nome: n, prescricao: "" })) });
  assert.match(problema({ nome: " ", blocos: [b("A", "x")] }).erro, /nome/);
  assert.match(problema({ nome: "T", blocos: [] }).erro, /bloco/);
  assert.equal(problema({ nome: "T", blocos: [b("A", "x"), b("", "x")] }).bloco, 1);
  assert.match(problema({ nome: "T", blocos: [b("A")] }).erro, /exercício/);
  assert.deepEqual(problema({ nome: "T", blocos: [b("A", "x"), b("B", "x", " ")] }), { bloco: 1, exercicio: 1, erro: "Dê um nome ao exercício 2 do bloco B." });
  assert.equal(problema({ nome: "T", blocos: [b("A", "x")] }), null);
});

test("GER-07 treino de outra academia não aparece, não muda e não é copiado", async () => {
  const outra = await banco.academia.create({ data: { nome: "Dois" } });
  const z = await banco.conta.create({ data: { nome: "Z", email: "z@d.com", senhaHash: "x.y", academiaId: outra.id, situacao: "ATIVA" } });
  const t = await cria({ modalidade: "Pilates" }, z);
  assert.equal(await lerTreino(banco, prof, t.id), null);
  assert.deepEqual(await listarTreinos(banco, prof), []);
  assert.deepEqual(await listarModalidades(banco, prof), []);
  assert.ok((await salva(t, { nome: "Meu" })).erro);
  assert.ok((await arquivarTreino(banco, prof, { id: t.id })).erro);
  assert.ok((await criarTreino(banco, prof, { nome: "C", copiaDe: t.id })).erro);
  assert.equal((await cria({ modalidade: "pilates" })).modalidade, "pilates");
});
