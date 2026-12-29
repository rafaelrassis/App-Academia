// Formatos que o leitor ainda não entende (spec 10, PDF-22 e 23).
import { createHash } from "node:crypto";
import { erroDocumento, LIMITE_DOC } from "../documento.js";
import { cartas } from "./correio.js";
import { limparNome } from "./validacao.js";

const texto = (v) => (typeof v === "string" ? v : "");
const SEM_DADOS = { dados: true };

export async function enviarDocumento(banco, ator, { nome, dados }, { agora = new Date(), enviar = async () => {} } = {}) {
  const bytes = Buffer.from(dados ?? []), arquivo = limparNome(nome).slice(-120);
  const erro = erroDocumento({ name: arquivo, size: bytes.length });
  if (erro) return { erro };
  const hash = createHash("sha256").update(bytes).digest("hex");
  const r = await banco.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Academia" WHERE id = ${ator.academiaId} FOR UPDATE`;
    const antes = await tx.documentoNovo.findUnique({ where: { academiaId_hash: { academiaId: ator.academiaId, hash } }, omit: SEM_DADOS });
    if (antes && !antes.liberadoEm) return { ok: true, repetido: true };
    if (await tx.documentoNovo.count({ where: { academiaId: ator.academiaId, liberadoEm: null } }) >= LIMITE_DOC.espera) return { erro: `A academia já tem ${LIMITE_DOC.espera} documentos em análise. Espere a equipe liberar algum.` };
    const novo = { arquivo, tamanho: bytes.length, dados: bytes, em: agora, porId: ator.id, liberadoEm: null };
    // Liberado, mas ainda não leu: volta para a fila.
    if (antes) await tx.documentoNovo.update({ where: { id: antes.id }, data: novo });
    else await tx.documentoNovo.create({ data: { ...novo, academiaId: ator.academiaId, hash } });
    return { ok: true };
  });
  if (r.ok && !r.repetido) { // PDF-24
    const [academia, equipe] = await Promise.all([banco.academia.findUnique({ where: { id: ator.academiaId }, select: { nome: true } }), banco.conta.findMany({ where: { equipe: true, situacao: "ATIVA" }, select: { email: true } })]);
    for (const { email } of equipe) await enviar(cartas.formatoNovo(email, { arquivo, academia: academia.nome, por: ator.nome }));
  }
  return r;
}

// Os da própria academia: em análise e os últimos liberados.
export const listarDocumentos = (banco, ator) => banco.documentoNovo.findMany({
  where: { academiaId: ator.academiaId }, omit: SEM_DADOS, include: { por: { select: { nome: true } } }, orderBy: { em: "desc" }, take: 10,
});

// Daqui para baixo, só a equipe. Confere no banco, não na sessão.
const daEquipe = async (banco, ator) => !!(await banco.conta.findFirst({ where: { id: ator.id, equipe: true, situacao: "ATIVA" }, select: { id: true } }));

export const contarDocumentos = async (banco, ator) => (await daEquipe(banco, ator) ? banco.documentoNovo.count({ where: { liberadoEm: null } }) : 0);
export const filaDaEquipe = async (banco, ator) => (await daEquipe(banco, ator) ? banco.documentoNovo.findMany({
  omit: SEM_DADOS, include: { por: { select: { nome: true, email: true } }, academia: { select: { nome: true } } }, orderBy: [{ liberadoEm: { sort: "desc", nulls: "first" } }, { em: "asc" }], take: 100,
}) : null);
export async function baixarDocumento(banco, ator, id) {
  if (!(await daEquipe(banco, ator))) return null;
  const d = await banco.documentoNovo.findUnique({ where: { id: texto(id) }, select: { arquivo: true, dados: true } });
  return d?.dados ? d : null;
}
export async function liberarDocumento(banco, ator, { id }, { agora = new Date() } = {}) {
  if (!(await daEquipe(banco, ator))) return { erro: "Essa área é da equipe." };
  const { count } = await banco.documentoNovo.updateMany({ where: { id: texto(id), liberadoEm: null }, data: { liberadoEm: agora, dados: null } });
  return count ? { ok: true } : { erro: "Este documento já foi liberado. Atualize a página." };
}
