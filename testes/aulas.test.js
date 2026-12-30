import { readFileSync } from "node:fs";
import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { banco, migrar, comGestao, MIN } from "./apoio.js";
import { aSeguir, tempos, relogio, avancada, passagem } from "../lib/aula.js";
import { cadencia, descansoDe, estadoTreino } from "../lib/treino.js";
import { criarTreino, salvarTreino, lerTreino, arquivarTreino } from "../lib/servidor/treinos.js";
import { enviarTreino, ondeEsta, trocarConteudo } from "../lib/servidor/envios.js";
import { sinal, conectarTV, desconectarTV, listarTVs } from "../lib/servidor/tvs.js";
import { adicionarHorario, mudarHorario, mudarPadrao } from "../lib/servidor/programacao.js";
import { comandarAula, iniciarAula, lerAula, listarAulas, tvsParaAula } from "../lib/servidor/aulas.js";

let g, prof, tv, tv2, A;
before(migrar);
after(() => banco.$disconnect());
const T0 = new Date("2026-12-28T13:00:00Z"); // segunda, 10:00 em São Paulo
const mais = (s) => new Date(T0.getTime() + s * 1000);

async function novaTV(nome) {
  const { chave, codigo } = await sinal(banco, {}, { agora: T0 });
  assert.ok((await conectarTV(banco, g, { codigo, nome }, { agora: T0 })).ok);
  return { chave, id: (await banco.tV.findFirst({ where: { nome } })).id };
}
const bloco = (id, minutos, exs) => ({ id, nome: `Bloco ${id}`, formato: "Séries", minutos, exercicios: exs.map((p, i) => ({ id: `${id}${i}`, nome: `Ex ${id}${i}`, prescricao: p })) });
beforeEach(async () => {
  g = await comGestao();
  prof = await banco.conta.create({ data: { nome: "Lucas Reis", email: "l@um.com", senhaHash: "x.y", academiaId: g.academiaId, situacao: "ATIVA" } });
  [tv, tv2] = [await novaTV("Funcional"), await novaTV("Musculação")];
  A = (await criarTreino(banco, g, { nome: "WOD" }, { agora: T0 })).id;
  const t = await lerTreino(banco, g, A);
  assert.ok((await salvarTreino(banco, g, { ...t, blocos: [bloco("a", 12, ["4 × 10 · 90s", "3 × 40s", ""]), bloco("b", null, ["x"])] }, { agora: T0 })).versao);
});

const inicia = (dados = {}, { ator = prof, agora = T0 } = {}) => iniciarAula(banco, ator, { treino: A, versao: 2, tvs: [tv.id], contagem: 10, ...dados }, { agora });
const cmd = (id, acao, valor, s = 60, ator = prof, b = 0) => comandarAula(banco, ator, { id, acao, valor, bloco: b }, { agora: mais(s) });
const na = async (qual = tv, agora = T0, tem) => (await sinal(banco, { chave: qual.chave, tem }, { agora })).conteudo;
const viva = async (agora) => { for (const v of [tv, tv2]) await sinal(banco, { chave: v.chave }, { agora }); };

test("AUL-01, 03, 04 e critério 1: inicia, envia o que faltava e todos contam juntos", async () => {
  const { id } = await inicia();
  assert.equal((await lerTreino(banco, g, A)).envioAtual.nome, "WOD");
  const c = await na();
  assert.deepEqual([c.tipo, c.nome, c.blocos.length], ["aula", "WOD", 2]);
  const { estado } = await lerAula(banco, prof, id, { agora: T0 });
  assert.deepEqual(c.estado, estado);
  assert.deepEqual([0, 1, 9.5, 10, 11].map((s) => tempos(estado, { minutos: 12 }, mais(s).getTime())).map((x) => [x.falta, x.tempo]), [[10, 720], [9, 720], [1, 720], [0, 720], [0, 719]]);
  assert.equal((await na(tv, T0, c.envio)).blocos, undefined, "não repete os blocos");
  assert.equal((await na(tv2)).tipo, "academia");
  for (const x of [{ tvs: [] }, { contagem: 7 }, { versao: 1, tvs: [tv2.id] }, { treino: "nada" }]) assert.ok((await inicia(x)).erro);
});

test("AUL-02 só TV conectada e livre; vêm marcadas as que têm o treino hoje", async () => {
  await enviarTreino(banco, g, { id: A, versao: 2, tvs: [tv2.id] }, { agora: T0 });
  await adicionarHorario(banco, g, { tv: tv.id, dia: 0 });
  const h = await banco.horario.findFirst();
  await mudarHorario(banco, g, { id: h.id, ini: "18:00", fim: "19:00", treino: A });
  const marcadas = async (agora) => (await tvsParaAula(banco, prof, await listarTVs(banco, prof, { agora }), A, { agora })).filter((v) => v.marcada).map((v) => v.nome);
  assert.deepEqual(await marcadas(T0), ["Funcional", "Musculação"]);
  await inicia({ tvs: [tv2.id] });
  assert.deepEqual(await marcadas(T0), ["Funcional"]);
  assert.match((await inicia({ tvs: [tv.id, tv2.id] }, { ator: g })).erro, /Musculação já está em aula, com Lucas/);
  assert.match((await inicia({}, { agora: mais(61) })).erro, /sem conexão/);
  assert.equal(await banco.aula.count(), 1);
});

test("AUL-05 e ENV-03: editar ou enviar não muda a aula; a TV mostra a versão nova depois", async () => {
  await enviarTreino(banco, g, { id: A, versao: 2, tvs: [tv.id] }, { agora: T0 });
  const { id } = await inicia();
  const t = await lerTreino(banco, g, A);
  await salvarTreino(banco, g, { ...t, nome: "WOD 2" }, { agora: T0 });
  const r = await enviarTreino(banco, g, { id: A, versao: 3, tvs: [] }, { agora: T0 });
  assert.deepEqual([r.tvs, r.depois], [[], ["Funcional"]]);
  assert.equal((await na()).nome, "WOD");
  await cmd(id, "encerrar");
  assert.equal((await na()).nome, "WOD 2");
});

test("AUL-06 e critério 4: uma aula por TV, independentes, mesmo com dois toques juntos", async () => {
  const r = await Promise.all([inicia(), inicia({}, { ator: g }), inicia()]);
  assert.equal(r.filter((x) => x.ok).length, 1);
  const a = r.find((x) => x.ok).id;
  const { id: b } = await inicia({ tvs: [tv2.id] }, { ator: g });
  await cmd(a, "pausar");
  await cmd(b, "bloco", 1);
  assert.deepEqual([(await na()).estado.bloco, !!(await na()).estado.pausadaEm], [0, true]);
  assert.deepEqual([(await na(tv2)).estado.bloco, (await na(tv2)).estado.pausadaEm], [1, null]);
  const donos = (await listarAulas(banco, prof, { agora: mais(60) })).map((x) => `${x.tvs[0]} ${x.minha}`).sort();
  assert.deepEqual(donos, [`Funcional ${!r[1].ok}`, "Musculação false"]);
});

test("AUL-08 e critério 2: pausa aos 5:00 e retoma 3 minutos depois em 5:00", async () => {
  const { id } = await inicia();
  assert.match((await cmd(id, "pausar", null, 5)).erro, /contagem/);
  const t = (e, s) => tempos(e, { minutos: 12 }, mais(s).getTime());
  let { estado } = await cmd(id, "pausar", null, 10 + 420);
  assert.equal(relogio(t(estado, 500).tempo), "5:00");
  await cmd(id, "pausar", null, 500); // tocar de novo não muda
  ({ estado } = await cmd(id, "retomar", null, 10 + 600));
  assert.deepEqual([relogio(t(estado, 610).tempo), relogio(t(estado, 611).tempo)], ["5:00", "4:59"]);
  assert.deepEqual([t(estado, 3000).tempo, t(estado, 3000).acabou], [0, true]); // AUL-07
});

test("AUL-07 e 09: bloco livre conta para a frente; trocar de bloco zera tudo", async () => {
  const { id } = await inicia({ contagem: 0 });
  await cmd(id, "modo", true, 10);
  await cmd(id, "exercicio", 2, 20);
  await cmd(id, "descansar", null, 30);
  await cmd(id, "pausar", null, 40);
  const { estado } = await cmd(id, "bloco", 1, 100);
  assert.deepEqual([estado.bloco, estado.exercicio, estado.pausadaEm, estado.descansoAte, estado.umPorVez], [1, 0, null, null, true]);
  assert.equal(tempos(estado, { minutos: null }, mais(165).getTime()).tempo, 65);
  assert.match((await cmd(id, "exercicio", 1, 101, prof, 0)).erro, /outro bloco/);
  assert.ok((await cmd(id, "bloco", 2)).erro);
  assert.ok((await cmd(id, "bloco", -1)).erro);
  assert.ok((await cmd(id, "constructor")).erro);
  const { id: b } = await inicia({ tvs: [tv2.id] });
  assert.equal((await cmd(b, "bloco", 1, 3)).estado.desde, mais(10).getTime(), "na contagem, o bloco começa junto com a aula");
});

test("AUL-13, 15 a 17: descanso só em um exercício, e a pausa congela", async () => {
  const { id } = await inicia({ contagem: 0 });
  assert.ok((await cmd(id, "descansar", null, 5)).erro);
  await cmd(id, "modo", true, 5);
  let { estado } = await cmd(id, "descansar", null, 10);
  assert.equal(estado.descansoAte, mais(100).getTime());
  assert.equal((await cmd(id, "descansar", null, 20)).estado.descansoAte, mais(100).getTime(), "toque repetido não recomeça");
  await cmd(id, "pausar", null, 40);
  ({ estado } = await cmd(id, "retomar", null, 140));
  assert.equal(tempos(estado, { minutos: 12 }, mais(140).getTime()).descanso, 60);
  const antes = estado.desde;
  ({ estado } = await cmd(id, "exercicio", 1, 150));
  assert.deepEqual([estado.descansoAte, estado.desde], [null, antes]);
  await cmd(id, "descansar", null, 160);
  assert.equal((await cmd(id, "pararDescanso", null, 165)).estado.descansoAte, null);
  await cmd(id, "descansar", null, 170);
  assert.equal((await cmd(id, "modo", false, 175)).estado.descansoAte, null);
});

test("AUL-16 duração do descanso", () => {
  const casos = { "4 × 10 · 90s": 90, "3 × 40s": 60, "3 x 40 s": 60, "4x10 1'30\"": 90, "5 × 5 · 80 kg · 2 min": 120, "3 × 12 · 1min30": 90, "4 × 8 · 2s": 5, "4 × 8 · 20 min": 600, "": 60, "10 min": 60, "4 × 20 m": 60 };
  for (const [p, s] of Object.entries(casos)) assert.equal(descansoDe(p), s, p);
});

test("AUL-19, 20 e 23: outro professor controla, mas só quem iniciou ou a gestão encerra", async () => {
  const outro = await banco.conta.create({ data: { nome: "Bia", email: "b@um.com", senhaHash: "x.y", academiaId: g.academiaId, situacao: "ATIVA" } });
  const { id } = await inicia();
  assert.ok((await cmd(id, "bloco", 1, 60, outro)).ok);
  assert.match((await cmd(id, "encerrar", null, 60, outro)).erro, /quem iniciou/);
  assert.equal((await lerAula(banco, outro, id, { agora: T0 })).encerra, false);
  assert.ok((await cmd(id, "encerrar", null, 60, g)).ok);
  assert.equal((await na()).tipo, "academia");
  assert.equal(await lerAula(banco, prof, id, { agora: mais(61) }), null);
  assert.equal((await cmd(id, "bloco", 0)).acabou, true);
});

test("AUL-22 avisa em 30 minutos sem toque e encerra sozinha em 3 horas", async () => {
  const { id } = await inicia();
  const parada = async (s) => (await lerAula(banco, prof, id, { agora: mais(s) }))?.parada;
  assert.deepEqual([await parada(1799), await parada(1800)], [false, true]);
  assert.ok((await cmd(id, "continuar", null, 1800)).ok);
  assert.equal(await parada(1801), false);
  const fim = mais(1800 + 3 * 3600);
  await viva(fim);
  assert.equal((await na(tv, fim)).tipo, "academia");
  assert.equal((await listarAulas(banco, prof, { agora: fim })).length, 0);
  assert.ok((await inicia({}, { agora: fim })).ok, "a TV fica livre");
});

test("PRO-01, 02 e critério 3 da spec 5: a aula vence a programação e o envio manual", async () => {
  await enviarTreino(banco, g, { id: A, versao: 2, tvs: [tv.id] }, { agora: T0 });
  await adicionarHorario(banco, g, { tv: tv.id, dia: 0 });
  const h = await banco.horario.findFirst();
  await mudarHorario(banco, g, { id: h.id, ini: "10:00", fim: "10:01", treino: A });
  await inicia();
  assert.equal((await na(tv, mais(3600))).tipo, "aula");
  const l = (await listarTVs(banco, g, { agora: T0 }))[0];
  assert.deepEqual([l.conteudo, l.motivo, !!l.aula], ["WOD", "Aula em andamento, com Lucas", true]);
  assert.match((await trocarConteudo(banco, g, { tv: tv.id, treino: "" }, { agora: T0 })).erro, /em aula/); // ENV-17
  assert.match((await enviarTreino(banco, g, { id: A, versao: 2, tvs: [tv.id] }, { agora: T0 })).erro, /em aula/); // ENV-06
});

test("TRE-16 e TRE-21: treino em aula tem esse estado e não é arquivado", async () => {
  await inicia();
  assert.equal(estadoTreino(await lerTreino(banco, g, A), (await ondeEsta(banco, g, { agora: T0 })).get(A)), "Em aula");
  assert.match((await arquivarTreino(banco, g, { id: A }, { agora: T0 })).erro, /Funcional/);
});

test("CON-15, 17 e 21: a TV volta no ponto certo, e desconectar tira só ela da aula", async () => {
  const { id } = await inicia({ tvs: [tv.id, tv2.id] });
  await cmd(id, "bloco", 1, 60);
  assert.equal((await na(tv, mais(200))).estado.bloco, 1);
  assert.deepEqual((await lerAula(banco, prof, id, { agora: mais(200) })).tvs.map((v) => [v.nome, v.conectada]), [["Funcional", true], ["Musculação", false]]);
  await desconectarTV(banco, g, { id: tv.id });
  assert.deepEqual((await lerAula(banco, prof, id, { agora: mais(200) })).tvs.map((v) => v.nome), ["Musculação"]);
});

test("GER-07 ninguém vê nem controla aula de outra academia", async () => {
  const { id } = await inicia();
  const outra = await banco.academia.create({ data: { nome: "Dois" } });
  const z = await banco.conta.create({ data: { nome: "Z", email: "z@d.com", senhaHash: "x.y", academiaId: outra.id, situacao: "ATIVA", papel: "GESTAO" } });
  assert.equal(await lerAula(banco, z, id, { agora: T0 }), null);
  assert.equal((await listarAulas(banco, z, { agora: T0 })).length, 0);
  assert.ok((await cmd(id, "encerrar", null, 60, z)).erro);
  assert.ok((await inicia({ tvs: [tv2.id] }, { ator: z })).erro);
  assert.ok((await mudarPadrao(banco, z, { tv: tv.id, treino: "" })).erro);
});

test("AUL-27: relógio grande, um exercício ou bloco inteiro, um de cada vez", async () => {
  const { id } = await inicia({ contagem: 0 });
  const vai = async (m) => { const { estado } = await cmd(id, "modo", m, 10); return estado && [estado.umPorVez, estado.grande]; };
  assert.deepEqual(await vai("grande"), [false, true]);
  assert.match((await cmd(id, "descansar", null, 11)).erro, /um exercício por vez/);
  assert.deepEqual(await vai("exercicio"), [true, false]);
  assert.deepEqual(await vai("grande"), [false, true]);
  const { estado } = await cmd(id, "bloco", 1, 20);
  assert.equal(estado.grande, true);
  assert.deepEqual([await vai(true), await vai(false)], [[true, false], [false, false]], "celular com a tela antiga");
  for (const ruim of ["outro", null, 1]) assert.ok((await cmd(id, "modo", ruim, 30)).erro);
});

test("AUL-33: a aula avança sozinha 10 segundos depois do fim do bloco; a TV faz a mesma conta", () => {
  const fonte = readFileSync(new URL("../public/sistema/tv.js", import.meta.url), "utf8"), i = fonte.indexOf("function fimDe"), daTV = Function(`${fonte.slice(i, fonte.indexOf("  // Aula: a mesma conta", i))}; return { avanca, passagem };`)();
  const blocos = [{ nome: "A", minutos: 1 }, { nome: "B", minutos: 2 }, { nome: "C", minutos: null }, { nome: "D", minutos: 1 }];
  const e = (d) => ({ auto: true, bloco: 0, exercicio: 3, desde: 0, pausadaEm: null, descansoAte: 5, ...d });
  const v = (estado, s) => {
    const agora = s * 1000, a = avancada(estado, blocos, agora), p = passagem(a, blocos, agora), c = { estado: { ...estado }, blocos };
    daTV.avanca(c, agora);
    assert.deepEqual([c.estado, daTV.passagem(c, agora)], [a, p]);
    return [a.bloco, a.desde / 1000, p && [p.resta, p.nome]];
  };
  assert.deepEqual([59, 60, 69.5, 70, 190, 200, 9999].map((s) => v(e(), s)), [[0, 0, null], [0, 0, [10, "B"]], [0, 0, [1, "B"]], [1, 70, null], [1, 70, [10, "C"]], [2, 200, null], [2, 200, null]]);
  assert.deepEqual(v(e({ auto: false }), 9999), [0, 0, null]);
  assert.deepEqual(v(e({ pausadaEm: 65_000 }), 9999), [0, 0, [5, "B"]], "pausar segura");
  assert.deepEqual(v(e({ bloco: 3 }), 9999), [3, 0, null], "o último espera");
  assert.deepEqual([avancada(e(), blocos, 70_000).exercicio, avancada(e(), blocos, 70_000).descansoAte], [0, null]);
});

test("AUL-33: comandos valem depois do que já avançou, e ligar com o tempo esgotado não pula blocos", async () => {
  const { id } = await inicia({ contagem: 0, auto: true });
  const { blocos } = await lerAula(banco, prof, id, { agora: T0 });
  assert.ok(blocos[0].minutos && blocos.length > 1);
  const fim = blocos[0].minutos * 60, s = fim + 40;
  assert.equal((await lerAula(banco, prof, id, { agora: mais(s) })).estado.bloco, 0, "o banco não muda sozinho");
  assert.equal((await listarAulas(banco, prof, { agora: mais(s) }))[0].bloco, blocos[1].nome);
  let { estado } = await cmd(id, "pausar", null, s);
  assert.deepEqual([estado.bloco, estado.desde, estado.pausadaEm], [1, mais(fim + 10).getTime(), mais(s).getTime()]);
  await cmd(id, "encerrar", null, s);
  await viva(mais(s));
  const outra = await inicia({ contagem: 0 }, { agora: mais(s) });
  assert.equal((await lerAula(banco, prof, outra.id, { agora: mais(s) })).estado.auto, false);
  ({ estado } = await cmd(outra.id, "auto", true, s + fim + 600));
  assert.deepEqual([estado.auto, estado.bloco, estado.desde], [true, 0, mais(s + 600).getTime()]);
  assert.deepEqual(passagem(estado, blocos, mais(s + fim + 600).getTime()), { resta: 10, nome: blocos[1].nome });
  ({ estado } = await cmd(outra.id, "auto", false, s + fim + 605));
  assert.deepEqual([estado.auto, estado.bloco], [false, 0]);
  assert.ok((await cmd(outra.id, "auto", "sim", s + fim + 606)).erro);
});

test("AUL-36: aula com um bloco só; bloco que saiu do treino não inicia nem envia", async () => {
  assert.match((await inicia({ bloco: "zz" })).erro, /não está mais/);
  assert.equal((await lerTreino(banco, g, A)).envioAtual, null);
  assert.equal((await na()).tipo, "academia");
  const { id } = await inicia({ bloco: "b" });
  assert.deepEqual((await na()).blocos.map((b) => b.nome), ["Bloco b"]);
  assert.equal((await lerAula(banco, prof, id, { agora: T0 })).blocos.length, 1);
  assert.equal((await lerTreino(banco, g, A)).envioAtual.blocos.length, 2);
  assert.match((await cmd(id, "bloco", 1)).erro, /desconhecido/);
});

test("AUL-34 e 35: o tempo do A seguir e a cadência, iguais na TV e no celular", () => {
  const fonte = readFileSync(new URL("../public/sistema/tv.js", import.meta.url), "utf8"), pega = (de, ate) => fonte.slice(fonte.indexOf(de), fonte.indexOf(ate, fonte.indexOf(de)));
  const daTV = Function(`${pega("function minutosDe", "  // AUL-35")}${pega("function cadencia", "  function relogio")}; return { cadencia, aSeguir };`)();
  const xs = [{ nome: "MIN 1 - Remo", prescricao: "12" }, { nome: "MIN 2 - Prancha", prescricao: "" }];
  for (const f of [aSeguir, daTV.aSeguir]) {
    const em = (ate, antes, mais = {}) => f("EMOM", xs, { volta: 0, ate, descanso: false, ultima: false, ...mais }, antes);
    assert.deepEqual([em(20, 20), em(21, 20), em(10, 5), em(5, 5), em(1, 0), em(20, 0, { descanso: true }), em(20, 5, { descanso: true })], ["Prancha", "", "", "Prancha", "", "", "Prancha"]);
  }
  for (const f of [cadencia, daTV.cadencia]) {
    const c = (p) => { const r = f(p); return [r.cad, r.resto]; };
    assert.deepEqual(c("4 × 10 · 90s · cad 2-1-2"), ["2-1-2", "4 × 10 · 90s"]);
    assert.deepEqual(c("4 x 8, Cadência: 3-1-x-0, 60 kg"), ["3-1-X-0", "4 x 8, 60 kg"]);
    assert.deepEqual(c("5 x 5 (tempo 3/1/1)"), ["3-1-1", "5 x 5"]);
    for (const p of ["3-2-1", "21-15-9", "2-4-6-8", "cad 21-15-9", "tempo livre", ""]) assert.deepEqual(c(p), ["", p]);
  }
  assert.equal(descansoDe("4 × 10 · cad 2-1-2 · 45s"), 45);
});
