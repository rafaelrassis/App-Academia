import { createHash, timingSafeEqual } from "node:crypto";
import { obterBanco } from "../../../lib/servidor/banco.js";
import { rotina } from "../../../lib/servidor/backup.js";
import { conferirCartoes } from "../../../lib/servidor/assinatura.js";
import { emDia } from "../../../lib/servidor/cobranca.js";
import { anotar } from "../../../lib/servidor/erros.js";
import { rotinaDeNotas } from "../../../lib/servidor/nota.js";
import { limparPedidos } from "../../../lib/servidor/vendas.js";

export const maxDuration = 300;
export const dynamic = "force-dynamic";
const resumo = (t) => createHash("sha256").update(t).digest();

// BKP-01. A Vercel chama todo dia (vercel.json) e se identifica com CRON_SECRET.
export async function GET(req) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || !timingSafeEqual(resumo(req.headers.get("authorization") ?? ""), resumo(`Bearer ${segredo}`))) return new Response(null, { status: 401 });
  const banco = obterBanco();
  // Uma parte que falha não segura as outras. O cartão vem antes da nota: a nota sai do que foi pago.
  for (const [nome, faz] of [["mensalidades", () => emDia(banco, {}, new Date())], ["cartão automático", () => conferirCartoes(banco)], ["nota fiscal", () => rotinaDeNotas(banco)], ["pedidos de teste", () => limparPedidos(banco, new Date())]]) {
    try { await faz(); } catch (e) { await anotar(nome, e, { banco }); }
  }
  const r = await rotina(banco);
  return Response.json(r, { status: r.erro ? 500 : 200 });
}
