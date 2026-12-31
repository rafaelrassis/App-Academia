import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { gunzipSync } from "node:zlib";
import pg from "pg";
import { banco, comGestao, migrar } from "./apoio.js";
import { abrirBackup, backupAgora, fazerBackup, lerBackups, rotina } from "../lib/servidor/backup.js";
import { restaurar } from "../lib/servidor/copiador.js";
import { naPasta } from "../lib/servidor/deposito.js";
import { criarBanco } from "../lib/servidor/banco.js";
import { lerErros, limparMensagem, registrarErro, resolverErro } from "../lib/servidor/erros.js";

const servidor = process.env.SERVIDOR_TESTE ?? "postgresql://academia:academia@localhost:5432";
const url = `${servidor}/academia_backup_teste`, urlVolta = `${servidor}/academia_volta_teste`;
const T0 = new Date("2026-12-31T07:00:00Z"), em = (dias) => new Date(T0.getTime() + dias * 86_400_000);
let gestao, pasta, o;
const ler = async (tipo) => { const n = (await readdir(join(pasta, "backup"))).find((x) => x.includes(tipo)); return gunzipSync(await readFile(join(pasta, "backup", n))).toString(); };

before(migrar);
beforeEach(async () => {
  await banco.backup.deleteMany(); await banco.erroDoSistema.deleteMany();
  gestao = await comGestao();
  pasta = await mkdtemp(join(tmpdir(), "bkp-"));
  o = { url, deposito: naPasta(pasta), agora: T0 };
});
after(() => banco.$disconnect());

async function encher() {
  const { academiaId } = gestao;
  const treino = await banco.treino.create({ data: { academiaId, nome: "Força \"A\"\n\tção", modalidade: "Musculação", blocos: [{ nome: "x", exercicios: [] }], mudadoEm: T0, mudadoPorId: gestao.id, diasNoArquivo: ["2026-12-31", "a,b"] } });
  const envio = await banco.envio.create({ data: { treinoId: treino.id, nome: "A", modalidade: "M", blocos: [], em: T0, porId: gestao.id } });
  await banco.treino.update({ where: { id: treino.id }, data: { envioAtualId: envio.id } }); // ligação nos dois sentidos
  await banco.logo.create({ data: { academiaId, tipo: "image/png", dados: Buffer.from([0, 1, 2, 250, 255, 10, 13, 92]) } });
  const a = await banco.anuncio.create({ data: { academiaId, titulo: "Vai sair", ordem: 1 } });
  await banco.imagemAnuncio.create({ data: { anuncioId: a.id, dados: Buffer.alloc(3000, 7) } });
  await banco.aluno.create({ data: { academiaId, nome: "Bia", publico: "p1", medidasEm: T0, medidas: { create: { dia: "2026-12-30", peso: 725 } } } });
  await banco.sessao.create({ data: { hash: "segredo-da-sessao", contaId: gestao.id, expiraEm: em(10) } });
  return { treino, anuncio: a };
}

test("BKP-01, 03 e 06: o que foi guardado volta igual em um banco vazio", async () => {
  const { treino, anuncio } = await encher();
  assert.ok((await fazerBackup(banco, "arquivos", o)).ok);
  await banco.anuncio.delete({ where: { id: anuncio.id } }); // a imagem do backup semanal fica sem dono
  assert.ok((await fazerBackup(banco, "dados", o)).ok);
  const dados = await ler("dados"), arquivos = await ler("arquivos");
  assert.ok(!dados.includes("segredo-da-sessao"));
  assert.ok(!dados.includes('"Logo"\t') && arquivos.includes('"Logo"\t'));

  execFileSync("npx", ["prisma", "migrate", "deploy"], { env: { ...process.env, DATABASE_URL: urlVolta }, stdio: "pipe" });
  const c = new pg.Client({ connectionString: urlVolta }); await c.connect();
  const volta = criarBanco(urlVolta);
  try {
    await c.query('TRUNCATE "Academia" CASCADE');
    const antes = (await c.query("SELECT count(*)::int n FROM pg_constraint WHERE contype = 'f'")).rows[0].n;
    // Cortado: nada fica.
    await assert.rejects(restaurar(c, [Readable.from(dados.split("\n").slice(0, -2).join("\n"))]), /cortado/);
    await assert.rejects(restaurar(c, [Readable.from(dados.replace(/"migracao":"[^"]+"/, '"migracao":"velha"'))]), /versão velha/);
    assert.equal(await volta.academia.count(), 0);
    const n = await restaurar(c, [Readable.from(dados), Readable.from(arquivos)]);
    assert.equal(n.Academia, 1);
    for (const t of ["academia", "conta", "treino", "envio", "logo", "aluno", "medida"]) assert.deepEqual(await volta[t].findMany(), await banco[t].findMany(), t);
    assert.equal(await volta.imagemAnuncio.count(), 0);
    assert.ok((await volta.treino.findUnique({ where: { id: treino.id } })).envioAtualId);
    assert.equal((await c.query("SELECT count(*)::int n FROM pg_constraint WHERE contype = 'f'")).rows[0].n, antes);
    await assert.rejects(restaurar(c, [Readable.from(dados)]), /já tem academias/); // nunca escreve por cima
  } finally { await volta.$disconnect(); await c.end(); }
});

test("BKP-01 e 04: um por dia, arquivos por semana, e os velhos saem", async () => {
  assert.deepEqual(await rotina(banco, o), { ok: true, feitos: 2 });
  assert.deepEqual(await rotina(banco, o), { ok: true, feitos: 0 });
  for (let d = 1; d <= 40; d++) assert.ok((await rotina(banco, { ...o, agora: em(d) })).ok);
  const l = await banco.backup.findMany({ orderBy: { inicio: "asc" } });
  assert.deepEqual(["dados", "arquivos"].map((t) => l.filter((b) => b.tipo === t).length), [14, 4]);
  assert.equal((await readdir(join(pasta, "backup"))).length, 18);
  assert.equal(l.at(-1).inicio.getTime(), em(40).getTime());
  // Perto do teto do depósito, saem os mais antigos, mas nunca todos.
  await banco.backup.updateMany({ data: { bytes: 400_000_000 } });
  assert.ok((await rotina(banco, { ...o, agora: em(41) })).ok);
  assert.deepEqual(await Promise.all(["dados", "arquivos"].map((tipo) => banco.backup.count({ where: { tipo } }))), [3, 1]);
});

test("BKP-05: falha vira erro registrado, e só a equipe vê e baixa", async () => {
  const quebrado = { ...o, deposito: { guardar: async (_, f) => { f.resume(); throw new Error("Sem espaço"); }, apagar: async () => {} } };
  assert.ok((await rotina(banco, quebrado)).erro);
  assert.equal(await lerBackups(banco, gestao), null);
  assert.ok((await backupAgora(banco, gestao, {}, o)).erro);
  await banco.conta.update({ where: { id: gestao.id }, data: { equipe: true } });
  const r = await lerBackups(banco, gestao, { agora: T0 });
  assert.equal(r.atrasado, true); assert.ok(r.lista.every((b) => b.erro && !b.fim));
  assert.ok((await lerErros(banco, gestao)).some((e) => e.onde === "backup de dados" && e.mensagem.includes("Sem espaço")));
  assert.ok((await backupAgora(banco, gestao, {}, o)).ok);
  assert.equal((await lerBackups(banco, gestao, { agora: em(1) })).atrasado, false);
  assert.equal((await lerBackups(banco, gestao, { agora: em(2) })).atrasado, true);
  const bom = await banco.backup.findFirst({ where: { tipo: "dados", fim: { not: null } } });
  assert.match((await abrirBackup(banco, gestao, bom.id, o)).nome, /\.gz$/);
  await banco.conta.update({ where: { id: gestao.id }, data: { equipe: false } });
  assert.equal(await abrirBackup(banco, gestao, bom.id, o), null);
  assert.match((await fazerBackup(banco, "dados", { ...o, deposito: null })).erro, /depósito/);
});

test("ERR-01, 03 e 04: junta as iguais e avisa uma vez por dia", async () => {
  const avisos = [], avisar = async (_, r) => avisos.push(r.texto), e = { avisar };
  await banco.conta.update({ where: { id: gestao.id }, data: { equipe: true } });
  for (let i = 0; i < 5; i++) await registrarErro(banco, "/m/[codigo]", new Error(`Falhou em ${i} s`), { ...e, agora: T0 });
  let [x, ...mais] = await lerErros(banco, gestao);
  assert.deepEqual([x.vezes, mais.length, avisos.length], [5, 0, 1]);
  await registrarErro(banco, "/m/[codigo]", new Error("Falhou em 9 s"), { ...e, agora: em(2) });
  assert.equal(avisos.length, 2);
  await resolverErro(banco, gestao, { chave: x.chave }, { agora: em(2) });
  assert.equal((await lerErros(banco, gestao)).length, 0);
  await registrarErro(banco, "/m/[codigo]", new Error("Falhou em 9 s"), { ...e, agora: em(2) });
  assert.deepEqual([(await lerErros(banco, gestao)).length, avisos.length], [1, 3]);
  await banco.interessado.create({ data: { academiaId: gestao.academiaId, nome: "Velho", telefone: "1", respondidoEm: em(-181) } });
  await banco.interessado.create({ data: { academiaId: gestao.academiaId, nome: "Sem resposta", telefone: "2", criadoEm: em(-181) } });
  await banco.tentativaLogin.create({ data: { email: "x@y.com", em: em(-2) } });
  await rotina(banco, { ...o, agora: T0 });
  assert.deepEqual([(await banco.interessado.findMany()).map((i) => i.nome), await banco.tentativaLogin.count()], [["Sem resposta"], 0]); // LEG-07
  await rotina(banco, { ...o, agora: em(100) });
  assert.equal(await banco.erroDoSistema.count(), 0); // ERR-05
});

test("ERR-02: a mensagem não guarda dados de pessoas nem segredos", () => {
  for (const [m, ruim] of [
    ["Conta bia@um.com não achada", "bia@"], ["fone (11) 99999-8888 inválido", "9999"], ["falhou postgresql://u:senha@host/db", "senha"],
    ['valor "Bia Souza" recusado', "Souza"], ["chave APP_USR-1234567890123456-segredo", "segredo"],
    ["\nInvalid `banco.aluno.create()` invocation:\n{ data: { nome: Bia } }\n\nUnique constraint failed", "Bia"],
  ]) { const t = limparMensagem(m); assert.ok(!t.includes(ruim), t); }
  assert.equal(limparMensagem("\nInvalid `x()` invocation:\n{}\nUnique constraint failed"), "Prisma: Unique constraint failed");
});
