import { abrirBackup } from "../../../../lib/servidor/backup.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { exigirConta } from "../../../../lib/servidor/sessao.js";

export const maxDuration = 300;

// BKP-05: só a equipe baixa.
export async function GET(_, { params }) {
  const b = await abrirBackup(obterBanco(), await exigirConta(), (await params).id);
  if (!b) return new Response("Não encontramos esse backup.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(b.fluxo, { headers: { "Content-Type": "application/gzip", "Content-Disposition": `attachment; filename="${b.nome}"`, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" } });
}
