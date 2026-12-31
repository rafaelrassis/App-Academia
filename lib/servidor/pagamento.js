// Mercado Pago (spec 24). O aviso nunca é prova: a resposta vem sempre da consulta (PAG-04).
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { travarGestao } from "./contas.js";
import { endereco } from "./correio.js";
import { anotar } from "./erros.js";

export const EQUIPE = "equipe";
const API = () => process.env.MP_API || "https://api.mercadopago.com";
const texto = (v) => (typeof v === "string" ? v : "");

// PAG-03
export const temCofre = () => (process.env.COFRE_CHAVE ?? "").length >= 32;
const segredo = () => createHash("sha256").update(process.env.COFRE_CHAVE).digest();
export function cifrar(t) {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", segredo(), iv), corpo = Buffer.concat([c.update(t, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), corpo].map((b) => b.toString("base64url")).join(".");
}
export function decifrar(t) {
  const [iv, selo, corpo] = t.split(".").map((p) => Buffer.from(p, "base64url")), d = createDecipheriv("aes-256-gcm", segredo(), iv, { authTagLength: 16 });
  d.setAuthTag(selo);
  return Buffer.concat([d.update(corpo), d.final()]).toString("utf8");
}

export async function chamar(chave, caminho, corpo, method = corpo ? "POST" : "GET") {
  const r = await fetch(API() + caminho, { method, headers: { Authorization: `Bearer ${chave}`, ...(corpo && { "Content-Type": "application/json" }) }, ...(corpo && { body: JSON.stringify(corpo) }), signal: AbortSignal.timeout(10_000) });
  if (r.status === 404) return null;
  if (!r.ok) throw Object.assign(new Error(`Mercado Pago respondeu ${r.status}.`), { status: r.status });
  return r.json();
}

// Só o nome: a chave nunca sai daqui.
export const lerContaMP = async (banco, dono) => (temCofre() ? banco.contaMP.findUnique({ where: { dono }, select: { nome: true } }) : null);
export async function chaveDe(banco, dono) {
  const c = temCofre() && (await banco.contaMP.findUnique({ where: { dono } }));
  if (!c) return null;
  try { return decifrar(c.chave); } catch { return null; } // o segredo mudou: precisa ligar de novo
}
async function ligar(banco, dono, bruta) {
  const chave = texto(bruta).trim();
  if (!temCofre()) return { erro: "Falta a equipe ligar o cofre das chaves. Avise a equipe do Treino na TV." };
  if (!/^(APP_USR|TEST)-[\w-]{20,200}$/.test(chave)) return { erro: "Cole o Access Token inteiro. Ele começa com APP_USR-." };
  let eu;
  try { eu = await chamar(chave, "/users/me"); } catch (e) { return { erro: e.status === 401 || e.status === 403 ? "O Mercado Pago não aceitou essa chave. Copie de novo." : "O Mercado Pago não respondeu. Tente de novo em instantes." }; }
  const dados = { chave: cifrar(chave), nome: texto(eu?.nickname).slice(0, 60) || "conta ligada" };
  await banco.contaMP.upsert({ where: { dono }, create: { dono, ...dados }, update: dados });
  return { ok: true };
}
const mudarConta = (banco, dono, d) => (d.desliga === true ? banco.contaMP.deleteMany({ where: { dono } }).then(() => ({ ok: true })) : ligar(banco, dono, d.chave));
export async function contaDaAcademia(banco, ator, d) {
  const r = await travarGestao(banco, ator, async () => ({ ok: true })); // confere o papel no banco, sem prender a transação durante a consulta
  return r.erro ? r : mudarConta(banco, ator.academiaId, d);
}
export async function contaDaEquipe(banco, ator, d) {
  if (!(await banco.conta.findFirst({ where: { id: ator.id, equipe: true, situacao: "ATIVA" }, select: { id: true } }))) return { erro: "Essa área é da equipe." };
  if (d.desliga === true && (await banco.assinatura.count({ where: { situacao: { not: "cancelled" } } }))) return { erro: "Há academia com cartão automático por esta conta. Cancele antes, ou o cartão continua sendo cobrado sem o sistema saber." };
  return mudarConta(banco, EQUIPE, d);
}

// A referência é p-<id> para a cobrança do aluno e m-<id> para a mensalidade da academia.
async function achar(banco, ref) {
  const m = /^([pm])-([0-9a-f-]{36})$/.exec(texto(ref));
  if (!m) return null;
  const [, tipo, id] = m;
  if (tipo === "p") {
    const c = await banco.parcela.findUnique({ where: { id }, include: { aluno: { select: { academiaId: true, academia: { select: { nome: true } } } } } });
    return c && { c, tabela: banco.parcela, dono: c.aluno.academiaId, titulo: `${c.titulo}, ${c.aluno.academia.nome}`, volta: `/m/${id}` };
  }
  const c = await banco.mensalidade.findUnique({ where: { id } });
  return c && { c, tabela: banco.mensalidade, dono: EQUIPE, titulo: `Treino na TV, ${c.mes}`, volta: `/sistema/plano?pago=${id}`, academiaId: c.academiaId };
}

export const urlDoMP = (u) => (/^https:\/\/([\w-]+\.)*mercadopago\.com(\.br)?\//.test(texto(u)) ? u : null);
// PAG-02: devolve o endereço da página do Mercado Pago.
export async function abrirPagamento(banco, ref, { academiaId } = {}) {
  const x = await achar(banco, ref);
  if (!x || (x.academiaId && x.academiaId !== academiaId)) return { erro: "Não encontramos essa cobrança." };
  if (x.c.pagaEm || x.c.dispensadaEm) return { erro: "Esta cobrança já foi resolvida. Atualize a página." };
  const chave = await chaveDe(banco, x.dono), base = endereco(), seguro = base.startsWith("https://"), volta = base + x.volta;
  if (!chave) return { erro: "O pagamento online está desligado agora. Use o Pix ou fale com quem cobra." };
  let r;
  try {
    r = await chamar(chave, "/checkout/preferences", {
      items: [{ id: ref, title: x.titulo.slice(0, 200), quantity: 1, currency_id: "BRL", unit_price: x.c.centavos / 100 }],
      external_reference: ref, payment_methods: { installments: 1 },
      ...(seguro && { back_urls: { success: volta, pending: volta, failure: volta }, auto_return: "approved", notification_url: `${base}/m/aviso?ref=${ref}` }),
    });
  } catch (e) { await anotar("pagamento", e, { banco }); }
  const url = urlDoMP(r?.init_point);
  return url ? { ok: true, url } : { erro: "O Mercado Pago não respondeu. Tente de novo em instantes." };
}

export const VOLTOU = ["refunded", "charged_back", "cancelled"];
// PAG-04 a 06. Falha de rede sobe como erro, para o aviso ser mandado de novo.
export async function conferirPagamento(banco, ref, { pagamento } = {}, { agora = new Date() } = {}) {
  const x = await achar(banco, ref);
  if (!x) return { ok: true };
  const chave = await chaveDe(banco, x.dono);
  if (!chave) return { ok: true };
  const { c, tabela } = x, lista = [];
  for (const id of new Set([String(pagamento ?? ""), c.pagamento ?? ""])) if (/^\d{1,20}$/.test(id)) { const p = await chamar(chave, `/v1/payments/${id}`); if (p) lista.push(p); }
  if (!lista.some((p) => p.status === "approved")) lista.push(...((await chamar(chave, `/v1/payments/search?${new URLSearchParams({ sort: "date_created", criteria: "desc", external_reference: ref, range: "date_created", begin_date: "NOW-12MONTHS", end_date: "NOW" })}`))?.results ?? []));
  const meus = lista.filter((p) => p.external_reference === ref && p.currency_id === "BRL");
  const bom = meus.find((p) => p.status === "approved" && Math.round((Number(p.transaction_amount) - Number(p.transaction_amount_refunded ?? 0)) * 100) >= c.centavos);
  if (bom && !c.pagaEm) await tabela.updateMany({ where: { id: c.id, pagaEm: null }, data: { pagaEm: agora, forma: "online", pagamento: String(bom.id) } });
  else if (bom && !c.pagamento) await tabela.updateMany({ where: { id: c.id, pagamento: null }, data: { pagamento: String(bom.id) } }); // pagou duas vezes: a tela avisa
  else if (!bom && c.pagamento && meus.some((p) => String(p.id) === c.pagamento && (VOLTOU.includes(p.status) || p.status === "approved"))) await tabela.updateMany({ where: { id: c.id, pagamento: c.pagamento }, data: { pagamento: null, ...(c.forma === "online" && { pagaEm: null, forma: null }) } });
  return { ok: true, paga: !!bom };
}
