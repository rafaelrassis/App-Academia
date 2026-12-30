import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { banco, migrar, comGestao, MIN } from "./apoio.js";
import { ehData, minutos, noFuso } from "../lib/horario.js";
import { criarTreino, salvarTreino, lerTreino, arquivarTreino } from "../lib/servidor/treinos.js";
import { enviarTreino, ondeEsta, trocarConteudo, voltarProgramacao } from "../lib/servidor/envios.js";
import { mudarRodizio } from "../lib/servidor/casa.js";
import { mudarJuntos, sinal, conectarTV, listarTVs } from "../lib/servidor/tvs.js";
import { adicionarHorario, agendarTreino, copiarDia, copiarParaTV, hojeNasTVs, lerGrade, mudarHorario, mudarPadrao, removerHorario } from "../lib/servidor/programacao.js";

let g, prof, tv, tv2, A, B;
before(migrar);
after(() => banco.$disconnect());
// Segunda-feira, 28/12/2026. `as(h, m)` é o relógio de São Paulo.
const as = (h, m = 0, dias = 0) => new Date(Date.parse("2026-12-28T03:00:00Z") + (dias * 1440 + h * 60 + m) * MIN);
const T0 = as(5);

async function novaTV(nome) {
  const { chave, codigo } = await sinal(banco, {}, { agora: T0 });
  assert.ok((await conectarTV(banco, g, { codigo, nome }, { agora: T0 })).ok);
  return { chave, id: (await banco.tV.findFirst({ where: { nome } })).id };
}
async function treino(nome) {
  const { id } = await criarTreino(banco, g, { nome }, { agora: T0 });
  const t = await lerTreino(banco, g, id);
  await salvarTreino(banco, g, { ...t, blocos: [{ ...t.blocos[0], exercicios: [{ id: "e", nome: "Corrida", prescricao: nome }] }] }, { agora: T0 });
  return id;
}
beforeEach(async () => {
  g = await comGestao();
  prof = await banco.conta.create({ data: { nome: "Lucas", email: "l@um.com", senhaHash: "x.y", academiaId: g.academiaId, situacao: "ATIVA" } });
  [tv, tv2] = [await novaTV("Sala 1"), await novaTV("Sala 2")];
  [A, B] = [await treino("A"), await treino("B")];
  for (const id of [A, B]) assert.ok((await enviarTreino(banco, g, { id, versao: 2, tvs: [tv.id] }, { agora: T0 })).ok);
  await voltarProgramacao(banco, g, { tv: tv.id });
});

const na = async (agora, qual = tv) => { const c = (await sinal(banco, { chave: qual.chave }, { agora })).conteudo; return c.nome ?? c.tipo; };
async function poe(dia, ini, fim, treinoId = "", qual = tv) {
  await adicionarHorario(banco, g, { tv: qual.id, dia });
  const h = await banco.horario.findFirst({ where: { tvId: qual.id, dia }, orderBy: { ini: "desc" } });
  const r = await mudarHorario(banco, g, { id: h.id, ini, fim, treino: treinoId });
  assert.equal(r.erro, undefined);
  return h.id;
}
const agenda = (dados, agora = T0, ator = g) => agendarTreino(banco, ator, { id: A, versao: 2, tvs: [tv.id], quando: "data", data: "2026-12-28", ini: "10:00", fim: "11:00", ...dados }, { agora });
const motivo = async (agora) => (await listarTVs(banco, g, { agora }))[0].motivo;

test("PRO-01, 02, 05 e critério 1: a TV troca sozinha, no fuso da academia", async () => {
  await poe(0, "06:00", "12:00", A);
  await poe(0, "12:00", "14:00", B);
  assert.equal(await na(as(5, 59)), "academia");
  assert.equal(await na(as(6)), "A");
  assert.equal(await na(as(11, 59)), "A");
  assert.equal(await na(as(12)), "B", "o fim não faz parte do horário");
  assert.equal(await motivo(as(12)), "Programação, 12:00 às 14:00");
  assert.equal(await na(as(14)), "academia");
  assert.equal(await na(as(7, 0, 1)), "academia", "terça não tem horário");
  assert.equal(await na(as(7, 0, 7)), "A", "repete toda semana");
  assert.deepEqual((await ondeEsta(banco, prof, { agora: as(13) })).get(B).map((v) => v.nome), ["Sala 1"]);
});

test("PRO-10 conteúdo padrão vale fora dos horários", async () => {
  await poe(0, "06:00", "07:00");
  assert.ok((await mudarPadrao(banco, g, { tv: tv.id, treino: B })).ok);
  assert.deepEqual([await na(as(6)), await na(as(7))], ["academia", "B"]);
  assert.equal(await motivo(as(7)), "Conteúdo padrão");
});

test("ENV-07 e critério 3 da spec 4: o envio manual vale até a próxima troca da programação", async () => {
  await poe(0, "06:00", "12:00", A);
  await poe(0, "14:00", "15:00", A);
  const t = as(10);
  await sinal(banco, { chave: tv.chave }, { agora: t });
  assert.ok((await enviarTreino(banco, prof, { id: B, versao: 2, tvs: [tv.id] }, { agora: t })).ok);
  assert.equal(await motivo(t), "Enviado à mão, até 12:00");
  assert.deepEqual([await na(as(11, 59)), await na(as(12)), await na(as(14))], ["B", "academia", "A"]);
  await trocarConteudo(banco, prof, { tv: tv.id, treino: "" }, { agora: as(13) });
  assert.equal(await motivo(as(13)), "Trocado à mão, até 14:00");
  await trocarConteudo(banco, prof, { tv: tv.id, treino: B }, { agora: as(16) });
  assert.equal(await motivo(as(16)), "Enviado à mão, até o fim do dia");
});

test("PRO-12 mudar a grade vale na hora e não interrompe o envio manual", async () => {
  const id = await poe(0, "06:00", "12:00", A);
  await trocarConteudo(banco, prof, { tv: tv.id, treino: B }, { agora: as(8) });
  await mudarHorario(banco, g, { id, ini: "06:00", fim: "10:00", treino: A });
  assert.equal(await na(as(11)), "B");
  await voltarProgramacao(banco, prof, { tv: tv.id });
  assert.equal(await na(as(9)), "A");
  await removerHorario(banco, g, { id });
  assert.equal(await na(as(9)), "academia");
});

test("PRO-06 e critério 2: recusa horário inválido ou sobreposto, e o anterior fica", async () => {
  const a = await poe(0, "09:00", "12:00", A);
  const b = await poe(0, "12:00", "13:00");
  const tenta = (id, ini, fim) => mudarHorario(banco, g, { id, ini, fim, treino: "" });
  assert.match((await tenta(b, "11:00", "13:00")).erro, /Sala 1.*09:00 às 12:00 em segunda/);
  assert.match((await tenta(a, "10:00", "10:00")).erro, /depois do início/);
  assert.match((await tenta(a, "", "10:00")).erro, /Preencha/);
  assert.match((await tenta(a, "25:00", "26:00")).erro, /Preencha/);
  assert.equal((await banco.horario.findUnique({ where: { id: b } })).ini, 720);
  assert.ok((await tenta(b, "22:00", "00:00")).ok, "00:00 no fim é a meia-noite");
  assert.equal(await na(as(23, 59)), "academia");
  await poe(0, "05:00", "06:00", "", tv2);
});

test("PRO-06 duas pessoas ao mesmo tempo não criam horários sobrepostos", async () => {
  const r = await Promise.all([1, 2, 3].map(() => agenda({ quando: "semana", dia: 2 })));
  assert.equal(r.filter((x) => x.ok).length, 1);
  assert.equal(await banco.horario.count(), 1);
});

test("PRO-07 sugere 06:00 e depois 1 hora após o último, até a meia-noite", async () => {
  const add = () => adicionarHorario(banco, g, { tv: tv.id, dia: 3 });
  await add(); await add();
  const l = async () => (await lerGrade(banco, g, tv.id, { agora: T0 })).semana.map((h) => [h.dia, h.ini, h.fim, h.treinoId]);
  assert.deepEqual(await l(), [[3, 360, 420, null], [3, 420, 480, null]]);
  const h = (await lerGrade(banco, g, tv.id, { agora: T0 })).semana[1];
  await mudarHorario(banco, g, { id: h.id, ini: "07:00", fim: "23:30", treino: "" });
  await add();
  assert.equal((await l())[2][2], 1440);
  assert.match((await add()).erro, /meia-noite/);
});

test("PRO-08 copia para segunda a sexta e não mexe no fim de semana nem em outra TV", async () => {
  await poe(1, "07:00", "08:00", A);
  await poe(0, "20:00", "21:00", B);
  await poe(5, "10:00", "11:00", B);
  await poe(0, "05:00", "05:30", "", tv2);
  assert.ok((await copiarDia(banco, g, { tv: tv.id, dia: 1 })).ok);
  const { semana } = await lerGrade(banco, g, tv.id, { agora: T0 });
  assert.deepEqual(semana.map((h) => `${h.dia} ${h.ini}`).sort(), ["0 420", "1 420", "2 420", "3 420", "4 420", "5 600"]);
  assert.equal(await banco.horario.count({ where: { tvId: tv2.id } }), 1);
  assert.match((await copiarDia(banco, g, { tv: tv.id, dia: 6 })).erro, /não tem horários/);
});

test("PRO-13, PRO-14 e ENV-08: só nesta data vence a semana naquele período", async () => {
  await poe(0, "09:00", "12:00", B);
  const r = await agenda({});
  assert.deepEqual([r.quando, r.substitui, r.tvs], ["Segunda, 28/12, 10:00 às 11:00", ["Sala 1"], ["Sala 1"]]);
  assert.deepEqual([await na(as(9)), await na(as(10)), await na(as(11)), await na(as(10, 0, 7))], ["B", "A", "B", "B"]);
  assert.equal(await motivo(as(10)), "Só hoje, 10:00 às 11:00");
  assert.equal(await motivo(as(11)), "Programação, 09:00 às 12:00");
  assert.match((await agenda({ ini: "10:30", fim: "11:30" })).erro, /Sala 1.*nessa data/);
  assert.match((await agenda({}, as(12))).erro, /já passou/);
  assert.match((await agenda({ data: "2026-12-27" })).erro, /já passou/);
  assert.match((await agenda({ data: "2026-02-30" })).erro, /Escolha a data/);
});

test("ENV-08 toda semana: TV desligada pode, conflito diz a TV e nada é gravado", async () => {
  const s = { quando: "semana", dia: 5, tvs: [tv.id, tv2.id] };
  await poe(5, "10:30", "12:00", B, tv2);
  assert.match((await agenda(s, as(8))).erro, /Sala 2/);
  assert.equal(await banco.horario.count(), 1);
  const r = await agenda({ ...s, ini: "08:00", fim: "09:00" }, as(8));
  assert.deepEqual([r.quando, r.tvs], ["Todo sábado, 08:00 às 09:00", ["Sala 1", "Sala 2"]]);
  assert.equal(await na(as(8, 0, 5), tv2), "A");
  assert.match((await agenda({ ...s, versao: 1, ini: "20:00", fim: "21:00" })).erro, /mudou/);
  assert.match((await agenda({ tvs: [] })).erro, /Escolha/);
});

test("ENV-01 mudança não enviada não aparece na programação; o envio direto atualiza lá também", async () => {
  await poe(0, "06:00", "12:00", A);
  const t = await lerTreino(banco, g, A);
  await salvarTreino(banco, g, { ...t, nome: "A novo" });
  assert.equal(await na(as(7)), "A");
  assert.deepEqual((await enviarTreino(banco, prof, { id: A, versao: 3, tvs: [] }, { agora: as(7) })).tvs, ["Sala 1"]);
  assert.equal(await na(as(7)), "A novo");
  await salvarTreino(banco, g, { ...t, versao: 3, nome: "A 3" });
  assert.match((await enviarTreino(banco, prof, { id: A, versao: 4, tvs: [] }, { agora: as(13) })).erro, /Escolha/);
  assert.equal((await lerTreino(banco, g, A)).envioAtual.nome, "A novo", "sem TV, nada é enviado");
});

test("TRE-21 treino na programação ou como padrão não é arquivado", async () => {
  const arq = (id, agora = T0) => arquivarTreino(banco, prof, { id }, { agora });
  const h = await poe(4, "06:00", "07:00", A);
  await mudarPadrao(banco, g, { tv: tv2.id, treino: B });
  assert.match((await arq(A)).erro, /programação da TV Sala 1/);
  assert.match((await arq(B)).erro, /TV Sala 2/);
  await removerHorario(banco, g, { id: h });
  await agenda({ data: "2026-12-30" });
  assert.match((await arq(A)).erro, /programação/);
  assert.ok((await arq(A, as(1, 0, 3))).ok, "data que já passou não prende");
  assert.match((await mudarPadrao(banco, g, { tv: tv.id, treino: A })).erro, /enviado/);
});

test("ACE-08 e GER-07: professor não mexe na grade, e ninguém alcança outra academia", async () => {
  const id = await poe(0, "06:00", "07:00", A);
  const outra = await banco.academia.create({ data: { nome: "Dois" } });
  const z = await banco.conta.create({ data: { nome: "Z", email: "z@d.com", senhaHash: "x.y", academiaId: outra.id, situacao: "ATIVA", papel: "GESTAO" } });
  for (const ator of [prof, z]) {
    assert.ok((await adicionarHorario(banco, ator, { tv: tv.id, dia: 0 })).erro);
    assert.ok((await mudarHorario(banco, ator, { id, ini: "01:00", fim: "02:00", treino: "" })).erro);
    assert.ok((await removerHorario(banco, ator, { id })).erro);
    assert.ok((await copiarDia(banco, ator, { tv: tv.id, dia: 0 })).erro);
    assert.ok((await mudarPadrao(banco, ator, { tv: tv.id, treino: "" })).erro);
    assert.ok((await agenda({}, T0, ator)).erro);
  }
  assert.equal(await lerGrade(banco, z, tv.id), null);
  assert.deepEqual((await banco.horario.findMany()).map((h) => [h.id, h.ini]), [[id, 360]]);
});

test("horários: texto, data e fuso", () => {
  assert.deepEqual([minutos("00:00"), minutos("00:00", true), minutos("7:00"), minutos("24:00", true)], [0, 1440, null, null]);
  assert.deepEqual([ehData("2028-02-29"), ehData("2026-02-29"), ehData("x")], [true, false, false]);
  assert.deepEqual(noFuso(new Date("2026-12-28T02:30:00Z"), "America/Sao_Paulo"), { data: "2026-12-27", dia: 6, min: 1410 });
});

test("INI-02 Hoje nas TVs lista os treinos programados que não terminaram", async () => {
  await poe(0, "06:00", "08:00", A);
  await poe(0, "09:00", "10:00", B, tv2);
  await poe(0, "10:00", "11:00");
  await poe(1, "09:00", "10:00", A);
  const l = async (agora) => (await hojeNasTVs(banco, prof, { agora })).map((h) => [h.tv, h.nome, h.ini, h.agora]);
  assert.deepEqual(await l(as(7)), [["Sala 1", "A", 360, true], ["Sala 2", "B", 540, false]]);
  assert.deepEqual(await l(as(8)), [["Sala 2", "B", 540, false]]);
  assert.deepEqual(await l(as(10)), []);
});

test("PRO-19 copia a semana para outra TV, e as datas de lá ficam", async () => {
  const copia = (dados = {}, ator = g) => copiarParaTV(banco, ator, { tv: tv.id, para: tv2.id, ...dados });
  assert.match((await copia()).erro, /não tem horários/);
  await poe(0, "07:00", "08:00", A);
  await poe(6, "10:00", "11:00", B);
  await mudarPadrao(banco, g, { tv: tv.id, treino: `ads:${B}` });
  await poe(3, "05:00", "05:30", "", tv2);
  await banco.horario.create({ data: { tvId: tv2.id, data: "2026-12-31", ini: 60, fim: 120 } });
  assert.match((await copia({}, prof)).erro, /gestão/);
  const outra = await banco.academia.create({ data: { nome: "Outra" } });
  const alheia = await banco.tV.create({ data: { academiaId: outra.id, nome: "X", chaveHash: "x", vistaEm: T0 } });
  for (const para of [tv.id, alheia.id, null]) assert.ok((await copia({ para })).erro);
  assert.ok((await copia()).ok);
  const { semana, datas, tv: t } = await lerGrade(banco, g, tv2.id, { agora: T0 });
  assert.deepEqual(semana.map((h) => [h.dia, h.ini, h.fim, h.treinoId]).sort((a, b) => a[0] - b[0]), [[0, 420, 480, A], [6, 600, 660, B]]);
  assert.deepEqual([datas.length, t.padraoTreinoId, t.padraoPropaganda], [1, B, true]);
  assert.equal(await na(as(7), tv2), "A");
  assert.equal((await lerGrade(banco, g, tv.id, { agora: T0 })).semana.length, 2, "a de origem não muda");
});

test("PRO-20 e 21: treinos que revezam, em troca, horário, padrão e envio", async () => {
  const C = await treino("C");
  const troca = (v) => trocarConteudo(banco, prof, { tv: tv.id, treino: v }, { agora: T0 });
  const tela = async (agora = T0, tem) => (await sinal(banco, { chave: tv.chave, tem }, { agora })).conteudo;
  assert.match((await troca(`${A}+${C}`)).erro, /já enviados/);
  assert.ok((await enviarTreino(banco, prof, { id: C, versao: 2, tvs: [tv.id], mais: [A, B, C, A] }, { agora: T0 })).ok);
  let c = await tela();
  assert.deepEqual([c.nome, c.segundos, c.vezes.map((t) => t.nome), c.duasTelas], ["C", 30, ["C", "A", "B"], false]);
  assert.deepEqual(await tela(T0, c.envio), { tipo: "treino", envio: c.envio }, "não repete");
  const [l] = await listarTVs(banco, g, { agora: T0 });
  assert.deepEqual([l.conteudo, l.treinoIds], ["C, A e B", [C, A, B]]);
  assert.ok((await ondeEsta(banco, g, { agora: T0 })).get(B));
  // Enviar de novo um dos que revezam atualiza só ele.
  const t = await lerTreino(banco, g, B);
  await salvarTreino(banco, g, { ...t, nome: "B2" }, { agora: T0 });
  assert.ok((await enviarTreino(banco, prof, { id: B, versao: 3, tvs: [] }, { agora: T0 })).ok);
  const novo = await tela(T0, c.envio);
  assert.deepEqual(novo.vezes.map((x) => x.nome), ["C", "A", "B2"]);
  assert.match((await mudarRodizio(banco, g, "5")).erro, /10 a 600/);
  assert.match((await mudarRodizio(banco, prof, "60")).erro, /gestão/);
  assert.ok((await mudarRodizio(banco, g, "60")).ok);
  c = await tela(T0, novo.envio);
  assert.equal(c.segundos, 60);
  // PRO-22
  assert.equal(c.juntos, undefined);
  assert.match((await mudarJuntos(banco, prof, { id: tv.id, juntos: true })).erro, /gestão/);
  assert.ok((await mudarJuntos(banco, g, { id: tv.id, juntos: true })).ok);
  c = await tela(T0, c.envio);
  assert.deepEqual([c.juntos, c.vezes.length], [true, 3]);
  assert.match((await arquivarTreino(banco, g, { id: B }, { agora: T0 })).erro, /está na TV/);
  await voltarProgramacao(banco, g, { tv: tv.id });

  await poe(0, "07:00", "08:00", `${A}+${B}`);
  assert.equal((await tela(as(7))).vezes.length, 2);
  assert.match((await arquivarTreino(banco, g, { id: B }, { agora: T0 })).erro, /programação/);
  assert.equal((await hojeNasTVs(banco, g, { agora: T0 }))[0].nome, "A e B2");
  assert.ok((await copiarParaTV(banco, g, { tv: tv.id, para: tv2.id })).ok);
  assert.deepEqual((await lerGrade(banco, g, tv2.id, { agora: T0 })).semana[0].mais, [B]);
  assert.ok((await mudarPadrao(banco, g, { tv: tv.id, treino: `${B}+${C}` })).ok);
  assert.deepEqual((await tela(as(12))).vezes.map((x) => x.nome), ["B2", "C"]);
  await banco.treino.update({ where: { id: C }, data: { arquivadoEm: T0 } });
  assert.equal((await tela(as(12))).vezes, undefined, "o que saiu some do rodízio");
  assert.match((await troca(Array(7).fill(0).map((_, i) => `x${i}`).join("+"))).erro ?? "", /./);
});
