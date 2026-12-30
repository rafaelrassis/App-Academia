import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { banco, migrar, comGestao, SENHA } from "./apoio.js";
import { entrar, lerSessao } from "../lib/servidor/acesso.js";
import { aceitarConvite, convidar, lerConvite } from "../lib/servidor/contas.js";
import { aceitarComConta } from "../lib/servidor/unidades.js";
import { abrirAcademia } from "../lib/servidor/equipe.js";
import { vagaDeProfessor } from "../lib/servidor/cobranca.js";
import { anotarCarga, apagarAluno, arquivarAluno, cargasDoAluno, fichaDoAluno, listarAlunos, salvarAluno } from "../lib/servidor/alunos.js";
import { listarAnuncios, ondeMais, removerAnuncio, salvarAnuncio } from "../lib/servidor/anuncios.js";
import { comecarVideo, lerPedaco, mandarPedaco } from "../lib/servidor/videos.js";
import { apagarInteressado, contarInteressados, listarInteressados, pedirVaga, responder, virarAluno } from "../lib/servidor/interessados.js";
import { salvarSite } from "../lib/servidor/site.js";
import { copiaDosTreinos } from "../lib/servidor/copia.js";
import { lerRelatorio, lerTodas } from "../lib/servidor/relatorio.js";
import { arquivarTreino, criarTreino, salvarTreino } from "../lib/servidor/treinos.js";
import { lerPeso, temCarga } from "../lib/aluno.js";
import { pertoDoFim } from "../lib/anuncio.js";
import { linhasLidas } from "../lib/leitor.js";
import { lerMeses } from "../lib/pdf.js";
import { lerPlanilha } from "../lib/planilha.js";
import { novoBloco, novoId } from "../lib/treino.js";

const T0 = new Date("2026-12-30T12:00:00Z"), DIA = 86_400_000, depois = (n) => new Date(T0.getTime() + n * DIA);
const codigoDe = (link) => new URL(link).searchParams.get("codigo");
let gestao, codigo, B;
const eu = () => lerSessao(banco, codigo);
before(migrar);
beforeEach(async () => {
  await comGestao();
  await banco.conta.updateMany({ data: { equipe: true } });
  codigo = (await entrar(banco, { email: "helena@um.com", senha: SENHA })).codigo;
  gestao = await eu();
  // A mesma pessoa é gestão de uma segunda unidade.
  const r = await abrirAcademia(banco, gestao, { nome: "Academia Dois" });
  assert.ok((await aceitarComConta(banco, gestao, { convite: codigoDe(r.link), codigo }, { vaga: vagaDeProfessor })).ok);
  B = (await eu()).academiaId;
  await banco.sessao.updateMany({ data: { academiaId: gestao.academiaId } });
  gestao = await eu();
});
after(() => banco.$disconnect());

const bloco = (nome, xs, mais = {}) => novoBloco({ nome, formato: "Séries", minutos: null, exercicios: xs.map(([n, p]) => ({ id: novoId(), nome: n, prescricao: p })), ...mais });
async function treino(nome, blocos) {
  const { id } = await criarTreino(banco, gestao, { nome, modalidade: "Geral" });
  assert.ok((await salvarTreino(banco, gestao, { id, versao: 1, nome, modalidade: "Geral", blocos })).versao);
  return id;
}

test("ALN-09 a 11: carga pelo link, só de exercício da ficha, com a última vez", async () => {
  assert.deepEqual([lerPeso("42,5"), lerPeso("60 kg"), lerPeso(""), lerPeso("abc"), lerPeso("0"), lerPeso("1000")], [425, 600, 0, null, null, null]);
  assert.deepEqual(["4 x 10", "", "10 reps", "4 x 8 90s", "5 min", "3 x 30s", "400 m"].map(temCarga), [true, true, true, true, false, false, false]);
  const t = await treino("A", [bloco("Força", [["Supino reto", "4 x 10"], ["Prancha", "3 x 30s"]])]), t2 = await treino("B", [bloco("Força", [["Supino Reto", "5 x 5"]])]);
  const { id } = await salvarAluno(banco, gestao, { nome: "Ana Lima", treinos: [t, t2] }), { publico } = (await listarAlunos(banco, gestao))[0];
  const anota = (chave, peso, agora = T0, p = publico) => anotarCarga(banco, { publico: p, chave, peso }, { agora });
  assert.ok((await anota("supino reto", "40")).ok);
  assert.ok((await anota("supino reto", "42,5", depois(7))).ok);
  assert.match((await anota("leg press", "100")).erro, /saiu da ficha/);
  assert.match((await anota("supino reto", "muito")).erro, /número/);
  assert.match((await anota("supino reto", "50", T0, "f".repeat(24))).erro, /não vale/);
  const f = await fichaDoAluno(banco, publico, { agora: depois(7) });
  assert.deepEqual(f.cargas, { "supino reto": { pontos: [["2026-12-30", 400], ["2027-01-06", 425]], hoje: 425, ultima: { peso: 400, dia: "2026-12-30" } } });
  assert.deepEqual(f.treinos.map((x) => x.blocos[0].exercicios.map((y) => y.carga)), [["supino reto", undefined], ["supino reto"]]);
  assert.deepEqual((await cargasDoAluno(banco, gestao, { id })).cargas, [{ nome: "Supino reto", ultima: 425, dia: "2027-01-06", maior: 425, vezes: 2, pontos: [["2026-12-30", 400], ["2027-01-06", 425]] }]);
  assert.deepEqual((await cargasDoAluno(banco, { ...gestao, academiaId: B }, { id })).cargas, []);
  assert.ok((await anota("supino reto", "", depois(7))).ok);
  assert.equal(await banco.carga.count(), 1);
  await arquivarAluno(banco, gestao, { id });
  assert.ok((await anota("supino reto", "44")).erro);
  await apagarAluno(banco, gestao, { id });
  assert.equal(await banco.carga.count(), 0);
});

test("SIT-07 e 08: pedido pelo site, sem repetir, sem robô e só para a gestão", async () => {
  const site = { endereco: "academia-um", noAr: true, interesse: false }, pede = (d, agora = T0) => pedirVaga(banco, { endereco: "academia-um", nome: "Bia", telefone: "11 98888-7777", ...d }, { agora });
  await salvarSite(banco, gestao, site);
  assert.match((await pede()).erro, /não está/);
  await salvarSite(banco, gestao, { ...site, interesse: true });
  assert.equal((await pede({ mensagem: "Manhã" })).novo.nome, "Bia");
  assert.deepEqual(await pede({ nome: "Outra" }), { ok: true });
  assert.deepEqual(await pede({ telefone: "11 97777-6666", apelido: "robô" }), { ok: true });
  assert.match((await pede({ telefone: "123" })).erro, /WhatsApp/);
  assert.match((await pede({ nome: " " })).erro, /nome/);
  const [i, ...resto] = await listarInteressados(banco, gestao);
  assert.deepEqual([i.nome, i.telefone, i.mensagem, resto.length, await contarInteressados(banco, gestao)], ["Bia", "5511988887777", "Manhã", 0, 1]);
  await assert.rejects(listarInteressados(banco, { ...gestao, papel: "PROFESSOR" }));
  assert.ok((await responder(banco, { ...gestao, academiaId: B }, { id: i.id })).erro);
  assert.ok((await virarAluno(banco, gestao, { id: i.id }, { agora: T0 })).ok);
  assert.deepEqual([(await listarAlunos(banco, gestao))[0].telefone, await contarInteressados(banco, gestao)], ["5511988887777", 0]);
  assert.match((await virarAluno(banco, gestao, { id: i.id })).erro, /Já existe/);
  assert.equal((await listarInteressados(banco, gestao, { agora: depois(181) })).length, 0);
  for (let n = 0; n < 50; n++) await banco.interessado.create({ data: { academiaId: gestao.academiaId, nome: "x", telefone: `55119000000${n}`, criadoEm: T0 } });
  assert.match((await pede({ telefone: "11 95555-4444" })).erro, /demais/);
  assert.ok((await pede({ telefone: "11 95555-4444" }, depois(2))).ok);
  await apagarInteressado(banco, gestao, { id: (await listarInteressados(banco, gestao))[0].id });
  assert.equal(await banco.interessado.count(), 50);
});

test("ACE-29: convite de quem só edita, para conta nova e para quem já tem conta", async () => {
  const novo = codigoDe((await convidar(banco, gestao, { soEdita: true })).link);
  assert.equal((await lerConvite(banco, novo)).soEdita, true);
  await aceitarConvite(banco, { codigo: novo, nome: "Lucas", email: "l@um.com", senha: SENHA });
  assert.equal((await banco.conta.findUnique({ where: { email: "l@um.com" } })).soEdita, true);
  const lucas = await lerSessao(banco, (await entrar(banco, { email: "l@um.com", senha: SENHA })).codigo);
  await aceitarComConta(banco, lucas, { convite: codigoDe((await convidar(banco, { ...gestao, academiaId: B }, { soEdita: true })).link), codigo: "" }, { vaga: vagaDeProfessor });
  assert.equal((await banco.vinculo.findFirst({ where: { contaId: lucas.id } })).soEdita, true);
});

test("ADS-24 a 26: o mesmo anúncio em duas unidades, com imagem e vídeo", async () => {
  assert.deepEqual(["2027-01-06", "2027-01-07", "2026-12-23", "2026-12-22", null].map((validade) => pertoDoFim({ validade }, "2026-12-30")), [7, null, -7, null, null]);
  const casaB = { ...gestao, academiaId: B }, foto = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(300, 1)]).toString("base64");
  const salvar = (d) => salvarAnuncio(banco, gestao, { titulo: "Verão", ...d }, { agora: T0 });
  assert.deepEqual((await salvar({ imagem: foto, unidades: [B] })).outras, [B]);
  let [a] = await listarAnuncios(banco, gestao), [b] = await listarAnuncios(banco, casaB);
  assert.ok(a.grupo && a.grupo === b.grupo && b.imagem && b.imagem.id !== a.imagem.id);
  assert.deepEqual([...await ondeMais(banco, [a], [B])], [[a.grupo, [B]]]);
  // Mudar aqui muda lá; ligar e ordem são de cada uma.
  await banco.anuncio.update({ where: { id: b.id }, data: { ativo: false } });
  assert.ok((await salvar({ id: a.id, titulo: "Inverno", unidades: [B] })).ok);
  const depoisB = (await listarAnuncios(banco, casaB))[0];
  assert.deepEqual([depoisB.titulo, depoisB.ativo, depoisB.imagem.id], ["Inverno", false, b.imagem.id]);
  // Vídeo
  const bytes = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.alloc(2000, 7)]), v = await comecarVideo(banco, gestao, { bytes: bytes.length });
  assert.ok((await mandarPedaco(banco, gestao, { id: v.id, n: 0, dados: bytes.toString("base64") })).ok);
  assert.ok((await salvar({ id: a.id, titulo: "Inverno", video: v.id, unidades: [B] })).ok);
  [b] = await listarAnuncios(banco, casaB);
  assert.ok(b.video.id !== v.id && Buffer.from((await lerPedaco(banco, b.video.id, 0)).dados).equals(bytes));
  // Unidade alheia: nada muda em nenhuma.
  const { link } = await abrirAcademia(banco, gestao, { nome: "Três" }), C = (await banco.academia.findFirst({ where: { nome: "Três" } })).id;
  assert.ok(link);
  assert.match((await salvar({ id: a.id, titulo: "Golpe", unidades: [B, C] })).erro, /não é da gestão/);
  assert.equal((await listarAnuncios(banco, casaB))[0].titulo, "Inverno");
  // No limite, a tela diz qual unidade.
  await banco.anuncio.createMany({ data: Array.from({ length: 29 }, (_, i) => ({ academiaId: B, titulo: `x${i}`, ordem: i + 5 })) });
  assert.match((await salvar({ titulo: "Outro", unidades: [B] })).erro, /Academia Dois já tem 30/);
  assert.equal((await listarAnuncios(banco, gestao)).length, 1);
  await banco.anuncio.deleteMany({ where: { titulo: { startsWith: "x" } } });
  // Desmarcar tira; sem dizer nada, fica como está; remover de todas.
  assert.ok((await salvar({ id: a.id, titulo: "Só aqui" })).ok);
  assert.equal((await listarAnuncios(banco, casaB))[0].titulo, "Inverno");
  assert.ok((await salvar({ id: a.id, titulo: "Só aqui", unidades: [] })).ok);
  assert.equal((await listarAnuncios(banco, casaB)).length, 0);
  await salvar({ id: a.id, titulo: "Volta", unidades: [B] });
  await removerAnuncio(banco, gestao, { id: a.id, todas: true });
  assert.equal(await banco.anuncio.count(), 0);
});

test("REL-10: soma só as unidades em que a pessoa é gestão agora", async () => {
  const aula = (academiaId, min) => banco.aula.create({ data: { academiaId, porId: gestao.id, nome: "WOD", blocos: [], comecaEm: depois(-1), desde: depois(-1), toqueEm: depois(-1), encerradaEm: new Date(depois(-1).getTime() + min * 60_000) } });
  await aula(gestao.academiaId, 30); await aula(B, 45);
  await banco.exibicao.createMany({ data: [gestao.academiaId, B].map((academiaId, i) => ({ academiaId, dia: "2026-12-29", anuncioId: `a${i}`, titulo: "Suco", anunciante: "Loja", vezes: 10 + i, segundos: 80 })) });
  const r = await lerTodas(banco, gestao, 30, { agora: T0 });
  assert.deepEqual([r.aulas, r.minutos, r.unidades.map((u) => [u.nome, u.aulas, u.vezes])], [2, 75, [["Academia Dois", 1, 11], ["Academia Um", 1, 10]]]);
  assert.deepEqual(r.professores, [{ nome: "Helena Dias", onde: ["Academia Dois", "Academia Um"], aulas: 2, minutos: 75 }]);
  assert.deepEqual(r.anunciantes.map((x) => [x.nome, x.vezes]), [["Loja", 21]]);
  await banco.vinculo.updateMany({ data: { papel: "PROFESSOR" } });
  assert.equal((await lerTodas(banco, gestao, 30, { agora: T0 })).aulas, 1);
  assert.equal((await lerRelatorio(banco, gestao, 30, { agora: T0 })).aulas, 1);
});

test("TRE-26: a cópia em Excel volta por Importar meses", async () => {
  await treino("Treino A", [bloco("Aquecimento", [["Corrida", "5 min"]], { minutos: 10, formato: "Tempo livre" }), bloco("WOD", [["Burpee <b> & 'x'", "10 reps"], ["Supino", ""]], { formato: "AMRAP", minutos: 12 })]);
  await treino("Treino B", [bloco("Força", [["=1+1", "4 x 8"], ["Remada", "3 x 12"]])]);
  await arquivarTreino(banco, gestao, { id: await treino("Velho", [bloco("Força", [["Rosca", "3 x 10"]])]) });
  await assert.rejects(copiaDosTreinos(banco, { ...gestao, papel: "PROFESSOR" }));
  const linhas = await lerPlanilha(await copiaDosTreinos(banco, gestao), { hoje: "2026-12-30" }), { treinos } = lerMeses(linhas, "2026-12-30");
  assert.deepEqual(treinos.map((t) => [t.rotulo, t.blocos.map((b) => [b.nome, b.formato, b.minutos, b.exercicios.map((x) => `${x.nome}|${x.prescricao}`)])]), [
    ["Treino A", [["Aquecimento", "Séries", 10, ["Corrida|5 min"]], ["WOD", "AMRAP", 12, ["Burpee <b> & 'x'|10 reps", "Supino|"]]]],
    ["Treino B", [["Força", "Séries", null, ["=1+1|4 x 8", "Remada|3 x 12"]]]],
    ["", [["Força", "Séries", null, ["Rosca|3 x 10"]]]],
  ].map((x, i) => (i === 2 ? [treinos[2].rotulo, x[1]] : x)));
});

test("PDF-37: o que o leitor de imagem entrega vira linhas, e a tabela vira um dia por coluna", () => {
  const linha = (y, texto, x, conf = 90) => { let a = x; return { bbox: { y0: y, y1: y + 20 }, words: texto.split(" ").map((t) => { const w = { text: t, confidence: conf, bbox: { x0: a, x1: a + t.length * 10 } }; a += t.length * 10 + 6; return w; }) }; };
  const blocos = (...lines) => [{ paragraphs: [{ lines }] }];
  assert.deepEqual(linhasLidas(blocos(linha(0, "Força", 0), linha(40, "Supino 4 x 10", 0), linha(80, "~~ |", 0), linha(120, "zz", 0), linha(160, "borrão", 0, 10)), "2026-12-30"), ["Força", "Supino 4 x 10"]);
  assert.deepEqual(linhasLidas(blocos(linha(0, "Segunda", 0), linha(40, "Agachamento 4 x 8", 0), linha(0, "Quarta", 300), linha(40, "Supino 4 x 10", 300)), "2026-12-30"), ["Segunda", "Agachamento 4 x 8", "Quarta", "Supino 4 x 10"]);
  assert.deepEqual(linhasLidas(null), []);
});
