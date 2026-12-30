import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { banco, migrar, comGestao, MIN } from "./apoio.js";
import { sinal, conectarTV, listarTVs, mudarUso, treinoNoCelular } from "../lib/servidor/tvs.js";
import { apagarFundo, listarFundos, listarLayouts, mudarAparencia, mudarCaraDaTV, mudarEquipamentos, mudarTempoDoTreino, salvarFundo, salvarLayout } from "../lib/servidor/casa.js";
import { ativarAnuncio, listarAnuncios, imagemDoAnuncio, moverAnuncio, removerAnuncio, salvarAnuncio } from "../lib/servidor/anuncios.js";
import { adicionarHorario, agendarTreino, conteudoDe, copiarDia, lerGrade, mudarHorario, mudarPadrao } from "../lib/servidor/programacao.js";
import { enviarTreino, trocarConteudo, voltarProgramacao } from "../lib/servidor/envios.js";
import { criarTreino, lerTreino, salvarTreino, arquivarTreino } from "../lib/servidor/treinos.js";
import { fotoDoExercicio, lerFotos, listarExercicios, salvarFoto } from "../lib/servidor/fotos.js";
import { cobertas, contraste, fundoDe, hexDa, limparPartes, partesIniciais, tintaDe } from "../lib/aparencia.js";
import { lerLink, LIMITE_VIDEO } from "../lib/anuncio.js";
import { comecarVideo, lerPedaco, mandarPedaco } from "../lib/servidor/videos.js";
import { comandarAula, iniciarAula } from "../lib/servidor/aulas.js";
import { adivinha, calcula, EQUIP, equipamento, resumoSepare, separar } from "../lib/equipamento.js";
import { aplicarTravas, ICONES, limparBlocos, mesmoConteudo, mudouEstrutura } from "../lib/treino.js";

let g, prof, tv, chave;
const T0 = new Date("2026-12-28T12:00:00Z"); // segunda, 9h
const mais = (min) => new Date(T0.getTime() + min * MIN);
before(migrar);
beforeEach(async () => {
  g = await comGestao();
  prof = await banco.conta.create({ data: { nome: "Lucas Prado", email: "l@um.com", senhaHash: "x.y", academiaId: g.academiaId, situacao: "ATIVA" } });
  const c = await sinal(banco, {}, { agora: T0 });
  chave = c.chave;
  assert.ok((await conectarTV(banco, g, { nome: "Sala 1", codigo: c.codigo }, { agora: T0 })).ok);
  tv = await banco.tV.findFirst();
});
after(() => banco.$disconnect());
const naTV = (agora = T0, tem) => sinal(banco, { chave, som: "FUNCIONANDO", tem }, { agora });
const VISUAL = { nome: "Academia Dois", recado: "Guarde as anilhas", cor: "azul", relogio: false };
const poe = (dados, agora = T0) => salvarAnuncio(banco, g, dados, { agora });

test("APA-01, 02, 03 e 07: a gestão muda, com limites, e a TV recebe", async () => {
  assert.deepEqual((await naTV()).cara, { cor: "#ff5c1a", recado: "", relogio: true, fundo: ["#08090b", "#15171c", "#2b2e35"], arranjo: "auto", titulo: "esquerda", fuso: -3 * 60 * MIN });
  assert.match((await mudarAparencia(banco, prof, VISUAL)).erro, /gestão/);
  assert.match((await mudarAparencia(banco, g, { ...VISUAL, nome: " " })).erro, /nome/);
  assert.match((await mudarAparencia(banco, g, { ...VISUAL, recado: "x".repeat(81) })).erro, /80/);
  assert.match((await mudarAparencia(banco, g, { ...VISUAL, cor: "#fff" })).erro, /cores/);
  assert.deepEqual(await mudarAparencia(banco, g, VISUAL), { ok: true });
  const r = await naTV();
  assert.deepEqual([r.academia, r.cara.cor, r.cara.recado, r.cara.relogio], ["Academia Dois", "#38bdf8", "Guarde as anilhas", false]);
});

test("APA-08 a 10: fundo, blocos e nome do treino, só com as opções da lista", async () => {
  assert.match((await mudarAparencia(banco, g, { ...VISUAL, porBloco: 7 })).erro, /tempos/); // ENV-23
  assert.ok((await mudarAparencia(banco, g, { ...VISUAL, porBloco: 30 })).ok);
  assert.equal((await naTV()).cara.porBloco, 30);
  assert.equal((await naTV()).cara.aSeguir, undefined);
  assert.match((await mudarAparencia(banco, g, { ...VISUAL, aSeguir: 7 })).erro, /tempos/); // AUL-34
  assert.ok((await mudarAparencia(banco, g, { ...VISUAL, aSeguir: 0 })).ok);
  assert.equal((await naTV()).cara.aSeguir, 0);
  for (const mau of [{ fundo: "branco" }, { arranjo: "livre" }, { titulo: "direita" }]) assert.match((await mudarAparencia(banco, g, { ...VISUAL, ...mau })).erro, /layout/);
  assert.ok((await mudarAparencia(banco, g, { ...VISUAL, fundo: "azul", arranjo: "faixas", titulo: "centro" })).ok);
  assert.ok((await mudarAparencia(banco, g, VISUAL)).ok); // o que não vem fica
  const { cara } = await naTV();
  assert.deepEqual([cara.fundo[0], cara.arranjo, cara.titulo], ["#0a1628", "faixas", "centro"]);
});

test("APA-15 e 16: cor exata e fundo claro sempre deixam a letra legível", async () => {
  const passos = ["00", "44", "80", "bb", "ff"], cores = passos.flatMap((a) => passos.flatMap((b) => passos.map((c) => `#${a}${b}${c}`)));
  for (const fundo of [...cores, "claro"]) for (const cor of cores) {
    const t = tintaDe(cor, fundo);
    for (const atras of fundoDe(fundo).slice(0, 2)) assert.ok(contraste(t.texto, atras) >= 4.5 && contraste(t.mudo, atras) >= 4.5 && contraste(t.letra, atras) >= 3.5, `${cor} ${fundo}`);
    assert.ok(contraste(t.sobre, hexDa(cor)) >= 4.4, cor);
  }
  assert.equal(tintaDe("azul", "vinho"), null);
  assert.ok((await mudarAparencia(banco, g, { ...VISUAL, cor: "#7a1fa2", fundo: "claro" })).ok);
  const { cara } = await naTV();
  assert.deepEqual([cara.cor, cara.fundo[0], cara.tinta.letra], ["#7a1fa2", "#eef0f3", "#7a1fa2"]);
});

test("APA-17 a 20: imagem, aparência de uma TV, posições e layouts", async () => {
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(200)]).toString("base64");
  assert.match((await salvarFundo(banco, prof, jpg)).erro, /gestão/);
  const { id } = await salvarFundo(banco, g, jpg);
  assert.match((await mudarAparencia(banco, g, { ...VISUAL, imagemId: "outra" })).erro, /imagem/);
  assert.match((await mudarAparencia(banco, g, { ...VISUAL, imagemId: id, veu: 10 })).erro, /50 a 95/);
  const proprio = { cor: "rosa", fundo: "vinho", imagemId: id, veu: 80, arranjo: "faixas", titulo: "centro", relogio: true, partes: partesIniciais() };
  assert.match((await mudarCaraDaTV(banco, prof, { tv: tv.id, visual: proprio })).erro, /gestão/);
  assert.ok((await mudarCaraDaTV(banco, g, { tv: tv.id, visual: proprio })).ok);
  assert.ok((await mudarAparencia(banco, g, VISUAL)).ok); // a academia muda; a TV fica com a dela, mas segue o nome e o recado
  let r = await naTV();
  assert.deepEqual([r.cara.cor, r.cara.foto, r.cara.veu, r.cara.recado, r.academia, r.cara.partes.blocos], ["#ff5a7a", id, 80, VISUAL.recado, "Academia Dois", [2, 24, 96, 67]]);
  assert.ok((await salvarLayout(banco, g, { nome: "Verão", visual: proprio })).ok);
  assert.equal((await salvarLayout(banco, g, { nome: "verão", visual: { ...proprio, cor: "azul" } })).trocou, true);
  assert.deepEqual((await listarLayouts(banco, g)).map((l) => [l.nome, l.dados.cor]), [["verão", "azul"]]);
  assert.ok((await apagarFundo(banco, g, id)).ok);
  assert.deepEqual([await listarFundos(banco, g), (await naTV()).cara.foto], [[], undefined]);
  assert.ok((await mudarCaraDaTV(banco, g, { tv: tv.id })).ok);
  r = await naTV();
  assert.deepEqual([r.cara.cor, r.cara.partes], ["#38bdf8", undefined]);
  assert.deepEqual(limparPartes({ ...partesIniciais(), marca: [-9, 200, 1, 300] }).marca, [0, 0, 4, 100]);
  assert.equal(limparPartes({ marca: [1, 2, 3, 4] }), null);
  const todas = { marca: 1, relogio: 1, titulo: 1, blocos: 1, recado: 1, qr: 1 };
  assert.equal(cobertas(partesIniciais(), todas), null);
  assert.deepEqual(cobertas({ ...partesIniciais(), relogio: [2, 3, 14, 8] }, todas), ["Logo ou nome", "Relógio"]);
});

test("APA critério 1: trocar a cor na aula não mexe no cronômetro", async () => {
  const { id } = await criarTreino(banco, prof, { nome: "T", modalidade: "" });
  const t = await lerTreino(banco, prof, id);
  await salvarTreino(banco, prof, { ...t, blocos: [{ id: "b", nome: "A", formato: "Séries", minutos: 5, exercicios: [{ id: "e", nome: "Supino com barra", prescricao: "" }] }] });
  await naTV();
  assert.ok((await iniciarAula(banco, prof, { treino: id, versao: 2, tvs: [tv.id], contagem: 5 }, { agora: T0 })).ok);
  const antes = await naTV(mais(1));
  assert.equal(antes.conteudo.blocos[0].exercicios[0].ic, "barra");
  await mudarAparencia(banco, g, VISUAL);
  const depois = await naTV(mais(1));
  assert.deepEqual(depois.conteudo, antes.conteudo);
  assert.equal(depois.cara.cor, "#38bdf8");
});

test("ADS-01 a 03: criar com limites, editar, ordenar, desativar e remover", async () => {
  assert.match((await salvarAnuncio(banco, prof, { titulo: "A" })).erro, /gestão/);
  for (const [d, e] of [[{ titulo: " " }, /título/], [{ titulo: "A", segundos: 2 }, /3 a 120/], [{ titulo: "A", segundos: "121" }, /3 a 120/], [{ titulo: "A", segundos: "abc" }, /3 a 120/], [{ titulo: "A", validade: "2026-13-01" }, /validade/], [{ titulo: "A", validade: "2026-12-27" }, /já passou/]]) assert.match((await poe(d)).erro, e);
  for (const titulo of ["A", "B", "C"]) assert.ok((await poe({ titulo, segundos: "" })).ok);
  let l = await listarAnuncios(banco, g);
  assert.deepEqual([l[0].segundos, l[0].ativo], [8, true]);
  await moverAnuncio(banco, g, { id: l[2].id, para: -1 });
  await moverAnuncio(banco, g, { id: l[0].id, para: -1 });
  await poe({ id: l[1].id, titulo: "B2", segundos: 20 });
  l = await listarAnuncios(banco, g);
  assert.deepEqual(l.map((a) => [a.titulo, a.segundos]), [["A", 8], ["C", 8], ["B2", 20]]);
  assert.ok((await removerAnuncio(banco, g, { id: l[0].id })).ok);
  assert.match((await ativarAnuncio(banco, g, { id: l[0].id, ativo: true })).erro, /não existe/);
  const { id: academiaId } = await banco.academia.create({ data: { nome: "Outra" } });
  const outra = await banco.conta.create({ data: { nome: "X", email: "x@x.com", senhaHash: "x.y", academiaId, papel: "GESTAO", situacao: "ATIVA" } });
  assert.match((await poe({ id: l[1].id, titulo: "Z" }) && (await removerAnuncio(banco, outra, { id: l[1].id }))).erro, /não existe/);
});

test("ADS-10 e 11: imagem no anúncio, com troca, retirada e recusa", async () => {
  const jpg = (n) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(n, 1)]).toString("base64");
  for (const ruim of [Buffer.from("<svg onload=alert(1)>".repeat(20)).toString("base64"), jpg(650_000), jpg(5), 7, {}]) assert.match((await poe({ titulo: "A", imagem: ruim })).erro, /imagem/);
  assert.equal(await banco.anuncio.count(), 0);
  assert.ok((await poe({ titulo: "Arte", imagem: jpg(500) })).ok);
  await mudarPadrao(banco, g, { tv: tv.id, treino: "propaganda" });
  const um = (await naTV()).conteudo;
  const id = um.anuncios[0].imagem;
  assert.equal(Buffer.from((await imagemDoAnuncio(banco, id)).dados).toString("base64"), jpg(500));
  const [a] = await listarAnuncios(banco, g);
  assert.ok((await poe({ id: a.id, titulo: "Arte 2" })).ok);
  assert.equal((await naTV()).conteudo.anuncios[0].imagem, id, "editar o texto não mexe na imagem");
  assert.ok((await poe({ id: a.id, titulo: "Arte 2", imagem: jpg(600) })).ok);
  const dois = (await naTV(T0, um.envio)).conteudo;
  assert.notEqual(dois.anuncios[0].imagem, id);
  assert.equal(await imagemDoAnuncio(banco, id), null);
  assert.ok((await poe({ id: a.id, titulo: "Arte 2", imagem: null })).ok);
  assert.equal((await naTV()).conteudo.anuncios[0].imagem, undefined);
  await poe({ id: a.id, titulo: "Arte 2", imagem: jpg(600) });
  await removerAnuncio(banco, g, { id: a.id });
  assert.equal(await banco.imagemAnuncio.count(), 0);
});

test("IMG-01, 02, 04 e critério 1: a imagem é do nome, vale em todo treino e aparece na aula", async () => {
  const arq = (cabeca, n) => Buffer.concat([Buffer.from(cabeca, "latin1"), Buffer.alloc(n, 1)]).toString("base64");
  const jpg = arq("\xff\xd8\xff", 500), gif = arq("GIF89a", 900_000);
  for (const ruim of [arq("GIF89a", 1_000_000), arq("\xff\xd8\xff", 300_000), arq("<svg>", 500), undefined, 3]) assert.match((await salvarFoto(banco, prof, { nome: "Supino", imagem: ruim })).erro, /imagem/);
  assert.match((await salvarFoto(banco, prof, { nome: " - ", imagem: jpg })).erro, /nome/);
  const um = await salvarFoto(banco, prof, { nome: "Supino  com Barra", imagem: jpg });
  const dois = await salvarFoto(banco, g, { nome: "supino com barra.", imagem: gif });
  assert.notEqual(um.id, dois.id);
  assert.equal(await fotoDoExercicio(banco, um.id), null);
  assert.equal((await fotoDoExercicio(banco, dois.id)).tipo, "image/gif");
  const { id: outra } = await banco.academia.create({ data: { nome: "Outra" } });
  assert.deepEqual(await lerFotos(banco, outra), {});
  const { id } = await criarTreino(banco, prof, { nome: "T", modalidade: "" });
  const t = await lerTreino(banco, prof, id);
  await salvarTreino(banco, prof, { ...t, blocos: [{ id: "b", nome: "A", formato: "Séries", minutos: 5, exercicios: [{ id: "e", nome: "SUPINO com bárra", prescricao: "" }, { id: "f", nome: "Remada", prescricao: "" }] }] });
  await naTV();
  assert.ok((await iniciarAula(banco, prof, { treino: id, versao: 2, tvs: [tv.id], contagem: 5 }, { agora: T0 })).ok);
  assert.deepEqual((await naTV()).conteudo.blocos[0].exercicios.map((x) => x.foto), [dois.id, undefined]);
  assert.deepEqual(await salvarFoto(banco, prof, { nome: "Supino com barra", imagem: null }), { ok: true, id: null });
  assert.equal(await banco.fotoExercicio.count(), 0);
});

test("IMG-10: os que faltam primeiro, os mais usados antes, e imagem sem treino no fim", async () => {
  const b = (...n) => [{ id: "b", nome: "A", formato: "Séries", minutos: null, exercicios: n.map((nome, i) => ({ id: `e${i}`, nome, prescricao: "" })) }];
  const novo = async (...n) => { const { id } = await criarTreino(banco, prof, { nome: "T", modalidade: "" }); await salvarTreino(banco, prof, { ...(await lerTreino(banco, prof, id)), blocos: b(...n) }); return id; };
  await novo("Supino", "supino.", "Prancha", " ");
  await novo("Agachamento", "Prancha");
  await arquivarTreino(banco, prof, { id: await novo("Velho") });
  const imagem = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(200)]).toString("base64");
  for (const nome of ["Supíno", "Remada"]) assert.ok((await salvarFoto(banco, prof, { nome, imagem })).ok);
  assert.deepEqual((await listarExercicios(banco, prof)).map((x) => [x.chave, x.treinos, !!x.foto]), [["prancha", 2, false], ["agachamento", 1, false], ["supino", 1, true], ["remada", 0, true]]);
});

test("ADS-15: QR code de link ou WhatsApp", async () => {
  for (const [v, r] of [["", ""], ["academia.com.br/planos", "https://academia.com.br/planos"], ["(11) 98765-4321", "https://wa.me/5511987654321"], ["+55 11 3456-7890", "https://wa.me/551134567890"], ["http://a.com", "http://a.com/"],
    ["javascript:alert(1)", null], ["123", null], ["oi", null], ["https://x@y.com", null], ["a.com/" + "x".repeat(300), null]]) assert.equal(lerLink(v), r, v);
  assert.match((await poe({ titulo: "A", link: "javascript:alert(1)" })).erro, /QR code/);
  assert.ok((await poe({ titulo: "A", link: "11987654321" })).ok);
  await mudarPadrao(banco, g, { tv: tv.id, treino: "propaganda" });
  const { qr } = (await naTV()).conteudo.anuncios[0];
  assert.match(qr.d, /^(M\d+ \d+h\d+v1h-\d+z)+$/);
  assert.ok(qr.n >= 21);
});

test("ADS-13 e 14: treino e propaganda se alternam, e na aula não", async () => {
  const { id } = await criarTreino(banco, prof, { nome: "Peito", modalidade: "" });
  const t = await lerTreino(banco, prof, id);
  await salvarTreino(banco, prof, { ...t, blocos: [{ id: "b", nome: "A", formato: "Séries", minutos: 5, exercicios: [{ id: "e", nome: "Supino", prescricao: "" }] }] });
  await naTV();
  assert.ok((await enviarTreino(banco, prof, { id, versao: 2, tvs: [tv.id], ads: true }, { agora: T0 })).ok);
  const so = (await naTV()).conteudo;
  assert.deepEqual([so.tipo, so.nome, so.anuncios], ["treino", "Peito", undefined], "sem anúncio, só o treino");
  await poe({ titulo: "Plano", segundos: 10 });
  const c = (await naTV(T0, so.envio)).conteudo;
  assert.deepEqual([c.tipo, c.base, c.anuncios.length, c.blocos.length], ["treino", 40, 1, 1]);
  assert.deepEqual(Object.keys((await naTV(T0, c.envio)).conteudo).sort(), ["envio", "tipo"]);
  const [lista] = await listarTVs(banco, g, { agora: T0 });
  assert.deepEqual([lista.conteudo, lista.treinoId, lista.comAds], ["Peito, com propaganda", id, true]);
  for (const ruim of ["", "9", 601, "abc", 12.5, null]) assert.match((await mudarTempoDoTreino(banco, g, ruim)).erro, /10 a 600/);
  assert.match((await mudarTempoDoTreino(banco, prof, 60)).erro, /gestão/);
  assert.ok((await mudarTempoDoTreino(banco, g, "90")).ok);
  assert.equal((await naTV(T0, c.envio)).conteudo.base, 90, "a TV recebe o tempo novo");
  assert.ok((await mudarTempoDoTreino(banco, g, 40)).ok);
  // troca à mão, padrão e horário
  assert.ok((await trocarConteudo(banco, prof, { tv: tv.id, treino: id }, { agora: T0 })).ok);
  assert.equal((await naTV()).conteudo.anuncios, undefined);
  assert.ok((await trocarConteudo(banco, prof, { tv: tv.id, treino: `ads:${id}` }, { agora: T0 })).ok);
  assert.equal((await naTV()).conteudo.base, 40);
  assert.match((await trocarConteudo(banco, prof, { tv: tv.id, treino: "ads:nada" }, { agora: T0 })).erro, /já enviado/);
  await voltarProgramacao(banco, prof, { tv: tv.id });
  assert.ok((await mudarPadrao(banco, g, { tv: tv.id, treino: `ads:${id}` })).ok);
  assert.equal((await naTV()).conteudo.base, 40);
  await adicionarHorario(banco, g, { tv: tv.id, dia: 0 });
  const [h] = (await lerGrade(banco, g, tv.id, { agora: T0 })).semana;
  assert.ok((await mudarHorario(banco, g, { id: h.id, ini: "09:00", fim: "10:00", treino: `ads:${id}` })).ok);
  assert.equal(conteudoDe((await lerGrade(banco, g, tv.id, { agora: T0 })).semana[0]), `ads:${id}`);
  assert.equal((await naTV()).conteudo.base, 40);
  assert.ok((await agendarTreino(banco, g, { id, versao: 2, tvs: [tv.id], ads: true, quando: "data", data: "2026-12-30", ini: "09:00", fim: "10:00" }, { agora: T0 })).ok);
  assert.equal((await naTV(mais(2 * 1440))).conteudo.base, 40);
  assert.ok((await iniciarAula(banco, prof, { treino: id, versao: 2, tvs: [tv.id], contagem: 5 }, { agora: T0 })).ok);
  assert.deepEqual([(await naTV()).conteudo.tipo, (await naTV()).conteudo.anuncios], ["aula", undefined]);
});

test("ADS-04, 06, 07, 09 e critérios: troca à mão, horário, padrão, validade e ciclo vazio", async () => {
  await poe({ titulo: "Plano anual", texto: "Fale na recepção", segundos: 10 });
  await poe({ titulo: "Fim de ano", validade: "2026-12-28" });
  assert.ok((await trocarConteudo(banco, prof, { tv: tv.id, treino: "propaganda" }, { agora: T0 })).ok);
  const r = await naTV();
  assert.deepEqual(r.conteudo.anuncios.map(({ id, ...a }) => a), [{ titulo: "Plano anual", texto: "Fale na recepção", segundos: 10 }, { titulo: "Fim de ano", texto: "", segundos: 8 }]);
  assert.deepEqual((await naTV(T0, r.conteudo.envio)).conteudo, { tipo: "propaganda", envio: r.conteudo.envio }, "não repete o que a TV já tem");
  assert.equal((await listarTVs(banco, g, { agora: T0 }))[0].conteudo, "Propaganda");
  await voltarProgramacao(banco, prof, { tv: tv.id });
  assert.equal((await naTV()).conteudo.tipo, "academia");

  await mudarPadrao(banco, g, { tv: tv.id, treino: "propaganda" });
  assert.equal((await naTV()).conteudo.anuncios.length, 2);
  assert.equal((await naTV(mais(24 * 60))).conteudo.anuncios.length, 1, "vencido some no dia seguinte");
  const l = await listarAnuncios(banco, g);
  for (const a of l) await ativarAnuncio(banco, g, { id: a.id, ativo: false });
  const v = await naTV();
  assert.deepEqual([v.conteudo, v.academia], [{ tipo: "academia" }, "Academia Um"]);
  assert.match((await listarTVs(banco, g, { agora: T0 }))[0].motivo, /Nenhum anúncio ativo/);
  await ativarAnuncio(banco, g, { id: l[0].id, ativo: true });
  await mudarPadrao(banco, g, { tv: tv.id, treino: "" });
  await adicionarHorario(banco, g, { tv: tv.id, dia: 0 });
  const [h] = await banco.horario.findMany();
  assert.ok((await mudarHorario(banco, g, { id: h.id, ini: "09:00", fim: "10:00", treino: "propaganda" })).ok);
  assert.equal((await naTV()).conteudo.tipo, "propaganda");
  await copiarDia(banco, g, { tv: tv.id, dia: 0 });
  assert.deepEqual((await lerGrade(banco, g, tv.id, { agora: T0 })).semana.map((x) => x.propaganda), Array(5).fill(true));
  assert.ok((await mudarHorario(banco, g, { id: h.id, ini: "09:00", fim: "10:00", treino: "" })).ok);
  assert.equal((await naTV()).conteudo.tipo, "academia");
});

test("EQP-01 a 05 e critério 1: o ícone sai do nome, e a escolha à mão fica", () => {
  assert.deepEqual(ICONES.slice(1), Object.keys(EQUIP));
  const casos = { "Remada curvada com barra": "barra", "Barra fixa": "corpo", "Supino com halteres": "halter", "Kettlebell swing": "kettlebell", "KB clean": "kettlebell", "Tríceps na polia com corda": "polia", "Pular corda": "corda", "Agachamento com elástico": "elastico", "Prancha": "corpo", "Esteira": "cardio", "Leg press": "polia", "Xyz": "outro", " ": "" };
  for (const [nome, k] of Object.entries(casos)) assert.equal(adivinha(nome), k, nome);
  assert.equal(equipamento({ nome: "Barra", eq: "halter" }), "halter");
  assert.equal(equipamento({ nome: "Barra", eq: "" }), "");
  const b = (eq) => [{ id: "b", nome: "A", formato: "Séries", minutos: null, trava: "base", exercicios: [{ id: "e", nome: "Barra", prescricao: "", ...(eq !== undefined && { eq }) }] }];
  assert.equal(limparBlocos(b("nave")), null);
  const t = (eq) => ({ nome: "T", modalidade: "Geral", blocos: b(eq) });
  assert.equal(mesmoConteudo(t(), t("halter")), false, "a TV precisa receber");
  assert.equal(mudouEstrutura(b(), b("halter")), false);
  assert.equal(aplicarTravas(b(), b("halter"))[0].exercicios[0].eq, undefined, "bloco travado mantém o ícone");
});

const bl = (formato, ...nomes) => ({ formato, exercicios: nomes.map((nome) => ({ nome })) });
test("EQP-06 a 11 e critério 2: o que separar", () => {
  const estacoes = [bl("Estações", "Kettlebell swing", "Prancha", "Burpee")];
  assert.equal(calcula(estacoes, "kettlebell", 12), 4);
  const blocos = [...estacoes, bl("Séries", "Goblet com kettlebell", "Leg press", "Esteira", "Xyz")];
  assert.equal(calcula(blocos, "kettlebell", 12), 12, "vale a maior, não a soma");
  const s = separar(blocos);
  assert.deepEqual(s.itens.map((i) => [i.nome, i.exercicios]), [["Kettlebells", ["Kettlebell swing", "Goblet com kettlebell"]]]);
  assert.deepEqual([s.livres, s.duvida], [["Leg press", "Esteira"], ["Xyz"]]);
  assert.equal(resumoSepare(s.itens, 0), "kettlebells");
  assert.equal(resumoSepare(separar(blocos, { alunos: 1 }).itens, 1), "1 kettlebell");
  assert.equal(resumoSepare(separar(blocos, { alunos: 9, ajustes: { kettlebell: 0 } }).itens, 9), "");
});

test("EQP-12, 13 e critérios 3 e 4: cadastro opcional e aviso de falta", async () => {
  const falta = (tem, op = { alunos: 12 }) => separar([bl("Séries", "Kettlebell swing")], { ...op, tem }).itens[0].falta;
  assert.equal(falta({ kettlebell: 8 }), "A academia tem 8, faltam 4");
  assert.equal(falta({ kettlebell: 11 }), "A academia tem 11, falta 1");
  assert.equal(falta({ kettlebell: 12 }), null);
  assert.equal(falta(null), null);
  assert.equal(falta({ kettlebell: 0 }, {}), "A academia não tem");
  assert.equal(falta({ kettlebell: 1 }, {}), null);
  assert.match((await mudarEquipamentos(banco, prof, { barra: 1 })).erro, /gestão/);
  assert.match((await mudarEquipamentos(banco, g, { barra: -1 })).erro, /números/);
  assert.ok((await mudarEquipamentos(banco, g, { barra: 0, corda: "", nave: 3 })).ok);
  assert.deepEqual((await banco.academia.findFirst({ where: { id: g.academiaId } })).equipamentos, { barra: 0 });
});

test("ADS-16 a 18: a gestão escolhe o que cada TV passa", async () => {
  const { id } = await criarTreino(banco, prof, { nome: "Peito", modalidade: "" });
  const t = await lerTreino(banco, prof, id);
  await salvarTreino(banco, prof, { ...t, blocos: [{ id: "b", nome: "A", formato: "Séries", minutos: 5, exercicios: [{ id: "e", nome: "Supino", prescricao: "" }] }] });
  await poe({ titulo: "Plano", segundos: 10 });
  const envia = () => enviarTreino(banco, prof, { id, versao: 2, tvs: [tv.id], ads: true }, { agora: T0 });
  const usa = (uso, ator = g) => mudarUso(banco, ator, { id: tv.id, uso });
  assert.ok((await envia()).ok);
  await mudarPadrao(banco, g, { tv: tv.id, treino: id });
  assert.match((await usa("treino", prof)).erro, /gestão/);
  assert.ok((await usa("outro")).erro);
  assert.ok((await mudarUso(banco, g, { id: "x", uso: "treino" })).erro);

  assert.ok((await usa("propaganda")).ok);
  assert.equal((await naTV()).conteudo.tipo, "propaganda");
  assert.equal((await listarTVs(banco, g, { agora: T0 }))[0].motivo, "Esta TV passa só propaganda");
  // Nada fica travado: envio, troca e aula passam, e depois os anúncios voltam.
  assert.ok((await envia()).ok);
  assert.equal((await naTV()).conteudo.nome, "Peito");
  await voltarProgramacao(banco, prof, { tv: tv.id });
  assert.equal((await naTV()).conteudo.tipo, "propaganda");
  assert.ok((await trocarConteudo(banco, prof, { tv: tv.id, treino: id }, { agora: T0 })).ok);
  assert.equal((await naTV()).conteudo.anuncios, undefined);
  await voltarProgramacao(banco, prof, { tv: tv.id });
  const aula = await iniciarAula(banco, prof, { treino: id, versao: 2, tvs: [tv.id], contagem: 0 }, { agora: T0 });
  assert.equal((await naTV()).conteudo.tipo, "aula");
  await comandarAula(banco, prof, { id: aula.id, acao: "encerrar" }, { agora: T0 });
  assert.equal((await naTV()).conteudo.tipo, "propaganda");
  const semana = Array(7).fill(null); // segunda fechada
  semana[1] = { ini: 360, fim: 1320 };
  await banco.academia.update({ where: { id: g.academiaId }, data: { funcionamento: semana } });
  assert.deepEqual((await naTV()).conteudo, { tipo: "fechada", abre: "Abre amanhã às 06:00" });
  assert.equal((await naTV(new Date("2026-12-29T12:00:00Z"))).conteudo.tipo, "propaganda");
  await banco.academia.update({ where: { id: g.academiaId }, data: { funcionamento: [0, 1, 2, 3, 4, 5, 6].map(() => ({ ini: 0, fim: 1440 })) } });

  assert.ok((await usa("treino")).ok);
  const c = (await naTV()).conteudo;
  assert.deepEqual([c.tipo, c.nome, c.anuncios], ["treino", "Peito", undefined], "o padrão guardado voltou");
  await mudarPadrao(banco, g, { tv: tv.id, treino: `ads:${id}` });
  assert.equal((await naTV()).conteudo.anuncios, undefined, "programação sem anúncio");
  await trocarConteudo(banco, prof, { tv: tv.id, treino: "propaganda" }, { agora: T0 });
  assert.equal((await naTV()).conteudo.tipo, "propaganda", "à mão vale");
  await usa("propaganda");
  const ag = await agendarTreino(banco, g, { id, versao: 2, tvs: [tv.id], quando: "semana", dia: 0, ini: "10:00", fim: "11:00" }, { agora: T0 });
  assert.deepEqual(ag.voltam, ["Sala 1"]);
  assert.deepEqual([(await naTV()).conteudo.tipo, (await naTV(mais(60))).conteudo.tipo, (await naTV(mais(120))).conteudo.tipo], ["propaganda", "treino", "propaganda"]);

  assert.ok((await iniciarAula(banco, prof, { treino: id, versao: 2, tvs: [tv.id], contagem: 0 }, { agora: T0 })).ok);
  await usa("propaganda");
  assert.equal((await naTV()).conteudo.tipo, "aula", "a aula em andamento segue");
});

test("ADS-19 cada anúncio nas TVs escolhidas", async () => {
  const c = await sinal(banco, {}, { agora: T0 });
  await conectarTV(banco, g, { nome: "Sala 2", codigo: c.codigo }, { agora: T0 });
  const tv2 = await banco.tV.findFirst({ where: { nome: "Sala 2" } });
  for (const id of [tv.id, tv2.id]) await mudarUso(banco, g, { id, uso: "propaganda" });
  await poe({ titulo: "Todas" });
  assert.match((await poe({ titulo: "X", menosTvs: [tv.id, tv2.id] })).erro, /pelo menos uma TV/);
  assert.ok((await poe({ titulo: "Só 1", menosTvs: [tv2.id, "de-outra"] })).ok);
  const na = async (ch) => ((await sinal(banco, { chave: ch }, { agora: T0 })).conteudo.anuncios ?? []).map((a) => a.titulo);
  assert.deepEqual([await na(chave), await na(c.chave)], [["Todas", "Só 1"], ["Todas"]]);
  const [todas, so1] = await listarAnuncios(banco, g);
  assert.deepEqual(so1.menosTvs, [tv2.id]);
  await poe({ id: so1.id, titulo: "Só 1 editado" });
  assert.deepEqual((await banco.anuncio.findUnique({ where: { id: so1.id } })).menosTvs, [tv2.id], "sem o campo, nada muda");
  await ativarAnuncio(banco, g, { id: todas.id, ativo: false });
  assert.match((await listarTVs(banco, g, { agora: T0 }))[1].motivo, /Nenhum anúncio ativo para esta TV/);
});

test("ALU-01 a 04: o aluno vê o treino da TV sem conta, só com o QR code ligado", async () => {
  const cria = async (nome) => {
    const { id } = await criarTreino(banco, prof, { nome, modalidade: "" });
    const t = await lerTreino(banco, prof, id);
    await salvarTreino(banco, prof, { ...t, blocos: [{ id: "b", nome: "Força", formato: "Séries", minutos: 5, exercicios: [{ id: "e", nome: "Supino com barra", prescricao: "4 × 10" }] }] });
    assert.ok((await enviarTreino(banco, prof, { id, versao: 2, tvs: [tv.id] }, { agora: T0 })).ok);
    return id;
  };
  const [a, b] = [await cria("A"), await cria("B")];
  const ve = (cod = tv.publico) => treinoNoCelular(banco, cod, { agora: T0 });
  assert.match(tv.publico, /^[0-9a-f]{16}$/);
  assert.deepEqual([await ve(), (await naTV()).cara.qr], [null, undefined], "desligado");
  assert.ok((await mudarAparencia(banco, g, { ...VISUAL, qrTreino: true })).ok);
  assert.ok((await naTV()).cara.qr.n > 20);
  for (const ruim of ["", "exemplo", null, tv.id]) assert.equal(await ve(ruim), null);
  await trocarConteudo(banco, prof, { tv: tv.id, treino: `${a}+${b}` }, { agora: T0 });
  const r = await ve();
  assert.deepEqual([r.academia, r.treinos.map((t) => t.nome), r.treinos[0].blocos[0].exercicios[0].ic], ["Academia Dois", ["A", "B"], "barra"]);
  assert.doesNotMatch(JSON.stringify(r), /Lucas|Helena|@/);
  await iniciarAula(banco, prof, { treino: b, versao: 2, tvs: [tv.id], contagem: 0 }, { agora: T0 });
  const n = await ve();
  assert.deepEqual(n.treinos.map((t) => t.nome), ["B"]);
  assert.doesNotMatch(JSON.stringify(n), /Lucas/);
  await banco.aula.updateMany({ data: { encerradaEm: T0 } });
  await voltarProgramacao(banco, prof, { tv: tv.id });
  assert.deepEqual((await ve()).treinos, []);
});

const mp4 = (n) => { const b = Buffer.alloc(n, 7); b.write("ftypisom", 4, "latin1"); return b; };
async function mandaVideo(b, ator = g) {
  const r = await comecarVideo(banco, ator, { bytes: b.length }, { agora: T0 });
  if (r.erro) return r;
  for (let n = 0; n * LIMITE_VIDEO.pedaco < b.length; n++) {
    const p = await mandarPedaco(banco, ator, { id: r.id, n, dados: b.subarray(n * LIMITE_VIDEO.pedaco, (n + 1) * LIMITE_VIDEO.pedaco).toString("base64") });
    if (p.erro) return p;
  }
  return r;
}

test("ADS-20 e 22: o vídeo vem em pedaços, a TV recebe quantos são, e trocar ou remover apaga", async () => {
  await trocarConteudo(banco, g, { tv: tv.id, treino: "propaganda" }, { agora: T0 });
  assert.match((await mandaVideo(mp4(2000), prof)).erro, /gestão/);
  assert.match((await mandaVideo(mp4(LIMITE_VIDEO.bytes + 1))).erro, /pesado/);
  assert.match((await mandaVideo(Buffer.alloc(2000, 1))).erro, /não é um vídeo/);
  const arquivo = mp4(LIMITE_VIDEO.pedaco + 500), { id } = await mandaVideo(arquivo);
  assert.equal(await lerPedaco(banco, id, 0), null, "só abre depois de salvo");
  assert.ok((await poe({ titulo: "Whey", anunciante: "Loja  do Zé", segundos: 5, video: id })).ok);
  const [a] = (await naTV()).conteudo.anuncios;
  assert.deepEqual([a.video, a.anunciante], [{ id, partes: 2, tipo: "video/mp4" }, "Loja do Zé"]); // ADS-23
  assert.ok(Buffer.concat([(await lerPedaco(banco, id, 0)).dados, (await lerPedaco(banco, id, 1)).dados]).equals(arquivo));
  assert.equal(await lerPedaco(banco, id, 2), null);
  const [{ id: ad }] = await listarAnuncios(banco, g);
  assert.ok((await poe({ id: ad, titulo: "Whey 2", segundos: 5 })).ok);
  assert.equal((await naTV()).conteudo.anuncios[0].video.id, id, "editar o texto não tira o vídeo");
  assert.equal((await naTV()).conteudo.anuncios[0].anunciante, "Loja do Zé");
  const outro = await mandaVideo(mp4(3000));
  assert.ok((await poe({ id: ad, titulo: "Whey 2", segundos: 5, video: outro.id })).ok);
  assert.equal(await lerPedaco(banco, id, 0), null);
  assert.ok((await poe({ id: ad, titulo: "Whey 2", segundos: 5, video: null })).ok);
  assert.equal(await banco.pedacoDeVideo.count(), 0 + await banco.pedacoDeVideo.count({ where: { video: { anuncioId: null } } }));
  assert.equal((await naTV()).conteudo.anuncios[0].video, undefined);
  assert.match((await poe({ titulo: "x", anunciante: "a".repeat(41) })).erro, /40/);
});

test("ADS-20: vídeo incompleto não cria anúncio, e passar de 5 é recusado", async () => {
  const { id } = await comecarVideo(banco, g, { bytes: 3000 }, { agora: T0 });
  assert.match((await poe({ titulo: "Meio", video: id })).erro, /se perdeu/);
  assert.equal((await listarAnuncios(banco, g)).length, 0);
  for (let i = 0; i < 5; i++) assert.ok((await poe({ titulo: `V${i}`, video: (await mandaVideo(mp4(2000 + i))).id })).ok);
  assert.match((await poe({ titulo: "V6", video: (await mandaVideo(mp4(2000))).id })).erro, /até 5 anúncios com vídeo/);
  assert.equal((await listarAnuncios(banco, g)).length, 5);
});
