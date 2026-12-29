import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { banco, migrar, comGestao, MIN } from "./apoio.js";
import { quandoAbre } from "../lib/horario.js";
import { criarTreino, lerTreino, salvarTreino } from "../lib/servidor/treinos.js";
import { enviarTreino } from "../lib/servidor/envios.js";
import { iniciarAula } from "../lib/servidor/aulas.js";
import { sinal, conectarTV, listarTVs } from "../lib/servidor/tvs.js";
import { agendarTreino, mudarPadrao } from "../lib/servidor/programacao.js";
import { mudarFuncionamento } from "../lib/servidor/funcionamento.js";

let g, tv, A;
before(migrar);
after(() => banco.$disconnect());
// Segunda, 28/12/2026, no relógio de São Paulo.
const as = (h, m = 0, dias = 0) => new Date(Date.parse("2026-12-28T03:00:00Z") + (dias * 1440 + h * 60 + m) * MIN);
const util = { aberta: true, ini: "06:00", fim: "22:00" }, fecha = { aberta: false };
const SEMANA = [util, util, util, util, util, { aberta: true, ini: "08:00", fim: "12:00" }, fecha];

beforeEach(async () => {
  g = await comGestao();
  const { chave, codigo } = await sinal(banco, {}, { agora: as(5) });
  await conectarTV(banco, g, { codigo, nome: "Sala" }, { agora: as(5) });
  tv = { chave, id: (await banco.tV.findFirst()).id };
  A = (await criarTreino(banco, g, { nome: "A" }, { agora: as(5) })).id;
  const t = await lerTreino(banco, g, A);
  await salvarTreino(banco, g, { ...t, blocos: [{ ...t.blocos[0], exercicios: [{ id: "e", nome: "Corrida", prescricao: "" }] }] }, { agora: as(5) });
  assert.ok((await mudarFuncionamento(banco, g, SEMANA)).ok);
});
const ver = (agora) => sinal(banco, { chave: tv.chave }, { agora });
const tipo = async (agora) => (await ver(agora)).conteudo.tipo;
const motivo = async (agora) => (await listarTVs(banco, g, { agora }))[0].motivo;

test("PRO-15 e 16: fora do horário a TV mostra fechada e consulta menos", async () => {
  const s = await ver(as(5, 59));
  assert.deepEqual([s.conteudo, s.espera], [{ tipo: "fechada", abre: "Abre hoje às 06:00" }, 30_000]);
  assert.deepEqual([await tipo(as(6)), await tipo(as(21, 59)), await tipo(as(22))], ["academia", "academia", "fechada"]);
  assert.equal((await ver(as(23))).conteudo.abre, "Abre amanhã às 06:00");
  assert.equal((await ver(as(13, 0, 5))).conteudo.abre, "Abre segunda às 06:00");
  assert.equal(await tipo(as(10, 0, 6)), "fechada", "domingo não abre");
  const [l] = await listarTVs(banco, g, { agora: as(23) });
  assert.deepEqual([l.conteudo, l.motivo], ["Academia fechada", "Fora do horário de funcionamento"]);
  await mudarFuncionamento(banco, g, null);
  assert.equal(await tipo(as(23)), "academia", "sem horário definido, sempre aberta");
});

test("PRO-16: aula, envio e programação valem mesmo fechada; o conteúdo padrão não", async () => {
  await ver(as(23));
  assert.ok((await enviarTreino(banco, g, { id: A, versao: 2, tvs: [tv.id] }, { agora: as(23) })).ok);
  assert.equal(await tipo(as(23)), "treino");
  assert.equal(await motivo(as(23)), "Enviado à mão, até o fim do dia");
  await mudarPadrao(banco, g, { tv: tv.id, treino: A });
  assert.deepEqual([await tipo(as(5, 0, 1)), await tipo(as(7, 0, 1))], ["fechada", "treino"]);
  assert.ok((await agendarTreino(banco, g, { id: A, versao: 2, tvs: [tv.id], quando: "data", data: "2027-01-03", ini: "09:00", fim: "10:00" }, { agora: as(23) })).ok);
  assert.equal(await tipo(as(9, 0, 6)), "treino");
  const d = as(3, 0, 1);
  await ver(d);
  assert.ok((await iniciarAula(banco, g, { treino: A, versao: 2, tvs: [tv.id], contagem: 0 }, { agora: d })).ok);
  assert.equal((await ver(d)).espera, 1500);
});

test("PRO-17: o envio manual acaba quando a academia fecha", async () => {
  await ver(as(20));
  await enviarTreino(banco, g, { id: A, versao: 2, tvs: [tv.id] }, { agora: as(20) });
  assert.equal(await motivo(as(20)), "Enviado à mão, até 22:00");
  assert.deepEqual([await tipo(as(21, 59)), await tipo(as(22))], ["treino", "fechada"]);
});

test("PRO-15: só a gestão muda, e horário inválido é recusado sem mexer no anterior", async () => {
  const troca = (i, d) => SEMANA.map((x, k) => (k === i ? d : x));
  assert.match((await mudarFuncionamento(banco, g, troca(1, { aberta: true, ini: "10:00", fim: "09:00" }))).erro, /terça.*depois/);
  assert.match((await mudarFuncionamento(banco, g, troca(1, { aberta: true, ini: "", fim: "09:00" }))).erro, /Preencha/);
  assert.match((await mudarFuncionamento(banco, g, SEMANA.map(() => fecha))).erro, /pelo menos um dia/);
  for (const x of [undefined, [], "x", {}]) assert.ok((await mudarFuncionamento(banco, g, x)).erro);
  const prof = await banco.conta.create({ data: { nome: "L", email: "l@um.com", senhaHash: "x.y", academiaId: g.academiaId, situacao: "ATIVA" } });
  assert.match((await mudarFuncionamento(banco, prof, null)).erro, /gestão/);
  assert.equal((await banco.academia.findFirst()).funcionamento[0].fim, 1320);
  assert.ok((await mudarFuncionamento(banco, g, troca(0, { aberta: true, ini: "05:00", fim: "00:00" }))).ok);
  assert.equal(await tipo(as(23, 59)), "academia", "00:00 é a meia-noite");
});

test("quando abre: um só dia na semana, já passado, é na outra semana", () => {
  const s = [{ ini: 360, fim: 600 }, null, null, null, null, null, null];
  assert.equal(quandoAbre(s, { dia: 0, min: 700 }), "Abre segunda às 06:00");
});
