// Registro de erros (ERR). Nunca atrapalha quem chamou: se o banco também caiu, sobra o log.
import { createHash } from "node:crypto";
import { obterBanco } from "./banco.js";
import { avisarEquipe } from "./celular.js";
import { daEquipe } from "./cobranca.js";

const DIA = 86_400_000, MAX_ABERTOS = 300;

// ERR-02: só o suficiente para achar a falha. Sai tudo o que pode ser de uma pessoa ou abrir uma porta.
export function limparMensagem(v) {
  const linhas = String(v ?? "").replace(/\u001b\[[\d;]*m/g, "").split("\n").map((l) => l.trim()).filter(Boolean);
  // O Prisma mostra o pedido inteiro, com os dados, e só no fim o motivo.
  const t = /^Invalid .*invocation/.test(linhas[0] ?? "") ? `Prisma: ${linhas.at(-1)}` : linhas[0] ?? "";
  return t.replace(/\w+:\/\/\S+/g, "[endereço]").replace(/\S+@\S+/g, "[e-mail]").replace(/"[^"]*"|'[^']*'|`[^`]*`/g, "[texto]")
    .replace(/[\w-]{20,}/g, "[código]").replace(/\+?\d[\d\s().-]{6,}\d/g, "[número]").slice(0, 300) || "Sem mensagem";
}

export async function registrarErro(banco, onde, erro, { agora = new Date(), avisar = avisarEquipe } = {}) {
  const nome = erro?.name && erro.name !== "Error" ? `${erro.name}: ` : "", codigo = /^\w{2,20}$/.test(erro?.code ?? "") ? ` (${erro.code})` : "";
  const mensagem = nome + limparMensagem(erro?.message ?? erro) + codigo, lugar = String(onde).slice(0, 120);
  const chave = createHash("sha256").update(`${lugar}\n${mensagem.replace(/\d+/g, "0")}`).digest("hex").slice(0, 24);
  if (!(await banco.erroDoSistema.findUnique({ where: { chave }, select: { chave: true } })) && (await banco.erroDoSistema.count({ where: { resolvidoEm: null } })) >= MAX_ABERTOS) return; // uma enxurrada não enche o banco
  // Voltou depois de resolvido: avisa de novo na hora.
  await banco.$executeRaw`INSERT INTO "ErroDoSistema" (chave, onde, mensagem, vezes, "primeiraEm", "ultimaEm") VALUES (${chave}, ${lugar}, ${mensagem}, 1, ${agora}, ${agora})
    ON CONFLICT (chave) DO UPDATE SET vezes = "ErroDoSistema".vezes + 1, "ultimaEm" = EXCLUDED."ultimaEm",
      "avisadoEm" = CASE WHEN "ErroDoSistema"."resolvidoEm" IS NULL THEN "ErroDoSistema"."avisadoEm" END, "resolvidoEm" = NULL`;
  // ERR-04: um aviso por dia para cada falha, e só o primeiro pedido manda.
  const { count } = await banco.erroDoSistema.updateMany({ where: { chave, OR: [{ avisadoEm: null }, { avisadoEm: { lt: new Date(agora.getTime() - DIA) } }] }, data: { avisadoEm: agora } });
  if (count) await avisar(banco, { titulo: "Falha no Treino na TV", texto: `${lugar}: ${mensagem}`.slice(0, 160), url: "/sistema/equipe/saude", ttl: 86_400 });
}

export async function anotar(onde, erro, { banco, ...o } = {}) {
  console.error(`[${onde}]`, erro?.message ?? erro);
  try { await registrarErro(banco ?? obterBanco(), onde, erro, o); } catch (e) { console.error("[erros] não guardou:", e.message); }
}

// ERR-05
export const limparErros = (banco, { agora = new Date() } = {}) => banco.erroDoSistema.deleteMany({ where: { ultimaEm: { lt: new Date(agora.getTime() - 90 * DIA) } } });
export async function lerErros(banco, ator) {
  return (await daEquipe(banco, ator)) ? banco.erroDoSistema.findMany({ where: { resolvidoEm: null }, orderBy: { ultimaEm: "desc" }, take: 100 }) : null;
}
export async function resolverErro(banco, ator, { chave }, { agora = new Date() } = {}) {
  if (!(await daEquipe(banco, ator))) return { erro: "Essa área é da equipe." };
  await banco.erroDoSistema.updateMany({ where: { chave: String(chave ?? "") }, data: { resolvidoEm: agora } });
  return { ok: true };
}
