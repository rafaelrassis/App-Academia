import { createHash, timingSafeEqual } from "node:crypto";

const resumo = (t) => createHash("sha256").update(t).digest();
// BKP-01. A Vercel chama as tarefas de todo dia (vercel.json) e se identifica com CRON_SECRET.
export const daVercel = (req) => { const s = process.env.CRON_SECRET; return !!s && timingSafeEqual(resumo(req.headers.get("authorization") ?? ""), resumo(`Bearer ${s}`)); };
