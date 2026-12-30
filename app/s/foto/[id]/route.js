import { obterBanco } from "../../../../lib/servidor/banco.js";
import { fotoNoSite } from "../../../../lib/servidor/site.js";

// SIT-04: cache curto, para a foto sumir logo depois de a pessoa sair do site.
export async function GET(_, { params }) {
  const f = await fotoNoSite(obterBanco(), (await params).id);
  if (!f) return new Response("Não encontramos essa foto.", { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(f.dados, { headers: { "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=300" } });
}
