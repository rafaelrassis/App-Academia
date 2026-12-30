import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { banco, migrar, comGestao } from "./apoio.js";
import { iniciarAula } from "../lib/servidor/aulas.js";
import { lerRelatorio } from "../lib/servidor/relatorio.js";
import { criarTreino, lerTreino, salvarTreino } from "../lib/servidor/treinos.js";
import { conectarTV, sinal } from "../lib/servidor/tvs.js";

let g, prof;
before(migrar);
after(() => banco.$disconnect());
const AGORA = new Date("2026-12-28T13:00:00Z"); // segunda, 10:00 em São Paulo
beforeEach(async () => {
  g = await comGestao();
  prof = await banco.conta.create({ data: { nome: "Lucas Reis", email: "l@um.com", senhaHash: "x.y", academiaId: g.academiaId, situacao: "ATIVA" } });
});
const aula = (nome, inicio, minutos, { por = prof, fechada = true, academiaId = g.academiaId } = {}) => {
  const comecaEm = new Date(inicio), fim = new Date(comecaEm.getTime() + minutos * 60_000);
  return banco.aula.create({ data: { academiaId, porId: por.id, nome, blocos: [], comecaEm, desde: comecaEm, toqueEm: fim, encerradaEm: fechada ? fim : null } });
};

test("REL-02 a 05: soma por professor, treino e dia, sem os testes curtos", async () => {
  await aula("WOD", "2026-12-28T10:00:00Z", 60);
  await aula("WOD", "2026-12-21T10:00:00Z", 45); // segunda, fora dos 7 dias
  await aula("Força", "2026-12-27T23:30:00Z", 30, { por: g }); // domingo em São Paulo
  await aula("Teste", "2026-12-28T11:00:00Z", 4);
  await aula("Esquecida", "2026-12-26T10:00:00Z", 20, { fechada: false }); // vale até o último toque
  const r = await lerRelatorio(banco, g, 30, { agora: AGORA });
  assert.deepEqual([r.aulas, r.minutos, r.porDia], [4, 155, [2, 0, 0, 0, 0, 1, 1]]);
  assert.deepEqual(r.professores.map(({ chave, ...x }) => x), [{ nome: "Lucas Reis", aulas: 3, minutos: 125 }, { nome: "Helena Dias", aulas: 1, minutos: 30 }]);
  assert.deepEqual(r.treinos.map((t) => [t.nome, t.aulas]), [["WOD", 2], ["Força", 1], ["Esquecida", 1]]);
  assert.equal((await lerRelatorio(banco, g, 7, { agora: AGORA })).aulas, 3);
  assert.equal((await lerRelatorio(banco, g, 999, { agora: AGORA })).dias, 30);
});

test("REL-01 a aula antiga continua no histórico, sem os blocos; REL-06 só gestão e só a própria academia", async () => {
  const outra = await banco.academia.create({ data: { nome: "Outra" } });
  const { chave, codigo } = await sinal(banco, {}, { agora: AGORA });
  await conectarTV(banco, g, { codigo, nome: "Sala" }, { agora: AGORA });
  const tv = await banco.tV.findFirst();
  const velha = await aula("Velha", "2026-12-20T10:00:00Z", 30, { fechada: false });
  await banco.aula.update({ where: { id: velha.id }, data: { blocos: [{ id: "a" }] } });
  await banco.tV.update({ where: { id: tv.id }, data: { aulaId: velha.id } });
  const { id } = await criarTreino(banco, g, { nome: "WOD" }, { agora: AGORA });
  const t = await lerTreino(banco, g, id);
  const { versao } = await salvarTreino(banco, g, { ...t, blocos: [{ id: "b", nome: "B", formato: "EMOM", minutos: 3, exercicios: [{ id: "x", nome: "X", prescricao: "" }] }] }, { agora: AGORA });
  assert.ok((await iniciarAula(banco, prof, { treino: id, versao, tvs: [tv.id], contagem: 0 }, { agora: AGORA })).ok);
  const depois = await banco.aula.findUnique({ where: { id: velha.id } });
  assert.deepEqual([depois.blocos, depois.encerradaEm], [[], velha.toqueEm]);
  assert.equal((await lerRelatorio(banco, g, 30, { agora: AGORA })).aulas, 1);
  assert.equal((await lerRelatorio(banco, { ...g, academiaId: outra.id }, 30, { agora: AGORA })).aulas, 0);
  await assert.rejects(lerRelatorio(banco, prof, 30, { agora: AGORA }), /gestão/);
  assert.ok(chave);
});
