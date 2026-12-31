import { createHash, timingSafeEqual } from "node:crypto";
import { obterBanco } from "../../../lib/servidor/banco.js";
import { rotina } from "../../../lib/servidor/backup.js";

export const maxDuration = 300;
export const dynamic = "force-dynamic";
const resumo = (t) => createHash("sha256").update(t).digest();

// BKP-01. A Vercel chama todo dia (vercel.json) e se identifica com CRON_SECRET.
export async function GET(req) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || !timingSafeEqual(resumo(req.headers.get("authorization") ?? ""), resumo(`Bearer ${segredo}`))) return new Response(null, { status: 401 });
  const r = await rotina(obterBanco());
  return Response.json(r, { status: r.erro ? 500 : 200 });
}
