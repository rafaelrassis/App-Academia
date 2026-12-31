// Backup automático (spec 25).
import { randomUUID } from "node:crypto";
import { PassThrough, Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGzip } from "node:zlib";
import pg from "pg";
import { daEquipe } from "./cobranca.js";
import { linhasDoBackup } from "./copiador.js";
import { obterDeposito } from "./deposito.js";
import { anotar, limparErros } from "./erros.js";

const HORA = 3_600_000, DIA = 24 * HORA;
export const ATRASO = 36 * HORA; // BKP-05
const GUARDA = { dados: 14, arquivos: 4 }, MINIMO = { dados: 3, arquivos: 1 };
const TETO = 700e6; // o depósito grátis tem 1 GB
const enderecoDoBanco = () => process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
const OCUPADO = { erro: "Já existe um backup em andamento. Espere terminar." };
const SEM_LUGAR = { erro: "Falta ligar o depósito dos backups na Vercel." };
const opcoes = (o) => ({ agora: new Date(), deposito: obterDeposito(), url: enderecoDoBanco(), ...o });

export async function fazerBackup(banco, tipo, o) {
  const { agora, deposito, url } = opcoes(o);
  if (!deposito) return SEM_LUGAR;
  const cliente = new pg.Client({ connectionString: url });
  cliente.on("error", () => {}); // a consulta em curso já falha com o motivo
  await cliente.connect();
  const id = randomUUID(), caminho = `backup/${agora.toISOString().slice(0, 10)}-${tipo}-${id.slice(0, 8)}.ndjson.gz`;
  let criado = false;
  try {
    await cliente.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    if (!(await cliente.query("SELECT pg_try_advisory_xact_lock(25) AS meu")).rows[0].meu) return OCUPADO;
    await banco.backup.create({ data: { id, tipo, caminho, inicio: agora } });
    criado = true;
    const conta = {};
    let bytes = 0;
    const medidor = new Transform({ transform(p, _, ok) { bytes += p.length; ok(null, p); } });
    const fluxo = new PassThrough(), fonte = Readable.from(linhasDoBackup(cliente, tipo, conta));
    for (const f of [fonte, fluxo]) f.on("error", () => {}); // quem conta é o Promise.all
    // Se a leitura ou o envio falhar, o outro para junto: arquivo pela metade não conta como backup.
    try { await Promise.all([pipeline(fonte, createGzip(), medidor, fluxo), deposito.guardar(caminho, fluxo)]); } catch (e) { fluxo.destroy(e); throw e; }
    await cliente.query("COMMIT");
    await banco.backup.update({ where: { id }, data: { fim: new Date(), bytes, linhas: conta.linhas } });
    return { ok: true, id };
  } catch (e) {
    if (criado) await banco.backup.update({ where: { id }, data: { erro: "Não terminou. Veja o motivo em Erros." } }).catch(() => {});
    await anotar(`backup de ${tipo}`, e, { banco, agora });
    return { erro: "O backup não terminou. O motivo está na lista de erros." };
  } finally { await cliente.end().catch(() => {}); }
}

// BKP-04. Apaga primeiro o arquivo: se falhar, a linha fica e a próxima vez tenta de novo.
export async function limparBackups(banco, o) {
  const { agora, deposito } = opcoes(o), bons = await banco.backup.findMany({ where: { fim: { not: null } }, orderBy: { inicio: "desc" } });
  const sai = new Set();
  for (const t of Object.keys(GUARDA)) bons.filter((b) => b.tipo === t).slice(GUARDA[t]).forEach((b) => sai.add(b));
  let total = bons.filter((b) => !sai.has(b)).reduce((s, b) => s + b.bytes, 0);
  for (const t of ["arquivos", "dados"]) for (const b of bons.filter((x) => x.tipo === t && !sai.has(x)).slice(MINIMO[t]).reverse()) if (total > TETO) { sai.add(b); total -= b.bytes; }
  const falhos = await banco.backup.findMany({ where: { fim: null, inicio: { lt: new Date(agora.getTime() - 30 * DIA) } } });
  for (const b of [...sai, ...falhos]) { await deposito.apagar(b.caminho); await banco.backup.delete({ where: { id: b.id } }); }
}

const ultimo = (banco, tipo) => banco.backup.findFirst({ where: { tipo, fim: { not: null } }, orderBy: { inicio: "desc" } });
const passou = (b, agora, ms) => !b || agora - b.inicio >= ms;
// A tarefa de todo dia. Chamada duas vezes, faz uma só.
export async function rotina(banco, o) {
  const x = opcoes(o), { agora } = x, feitos = [];
  await limparErros(banco, { agora });
  // LEG-07: os prazos da política valem mesmo que ninguém abra a tela.
  await banco.interessado.deleteMany({ where: { respondidoEm: { lt: new Date(agora.getTime() - 180 * DIA) } } });
  await banco.tentativaLogin.deleteMany({ where: { em: { lt: new Date(agora.getTime() - DIA) } } });
  if (!x.deposito) return SEM_LUGAR;
  if (passou(await ultimo(banco, "dados"), agora, 12 * HORA)) feitos.push(await fazerBackup(banco, "dados", x));
  if (passou(await ultimo(banco, "arquivos"), agora, 6.5 * DIA)) feitos.push(await fazerBackup(banco, "arquivos", x));
  try { await limparBackups(banco, x); } catch (e) { await anotar("limpeza dos backups", e, { banco, agora }); }
  return feitos.find((r) => r.erro) ?? { ok: true, feitos: feitos.length };
}

// Pela tela da equipe.
const SO_EQUIPE = { erro: "Essa área é da equipe." };
export async function backupAgora(banco, ator, _, o) {
  if (!(await daEquipe(banco, ator))) return SO_EQUIPE;
  for (const tipo of ["dados", "arquivos"]) { const r = await fazerBackup(banco, tipo, o); if (r.erro) return r; }
  await limparBackups(banco, o);
  return { ok: true };
}
export async function lerBackups(banco, ator, { agora = new Date() } = {}) {
  if (!(await daEquipe(banco, ator))) return null;
  const lista = await banco.backup.findMany({ orderBy: { inicio: "desc" }, take: 30 });
  return { lista, ligado: !!obterDeposito(), atrasado: passou(await ultimo(banco, "dados"), agora, ATRASO) };
}
export async function abrirBackup(banco, ator, id, { deposito = obterDeposito() } = {}) {
  if (!deposito || !(await daEquipe(banco, ator))) return null;
  const b = await banco.backup.findFirst({ where: { id: String(id ?? ""), fim: { not: null } } }), fluxo = b && (await deposito.abrir(b.caminho));
  return fluxo ? { nome: b.caminho.split("/").pop(), fluxo } : null;
}
