import { baixarDocumento } from "../../../../lib/servidor/documentos.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { exigirConta } from "../../../../lib/servidor/sessao.js";

// PDF-23. Sempre baixa, nunca abre no site: o arquivo veio de fora.
export async function GET(_, { params }) {
  const conta = await exigirConta();
  const d = await baixarDocumento(obterBanco(), conta, (await params).id);
  if (!d) return new Response("Não encontramos esse documento.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(d.dados, { headers: { "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(d.arquivo).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" } });
}
