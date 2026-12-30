import { lerPedaco } from "../../../../../../lib/servidor/videos.js";
import { obterBanco } from "../../../../../../lib/servidor/banco.js";

// ADS-22: sem login, como as imagens. Cada pedaço nunca muda, então a TV e a rede guardam.
export async function GET(_, { params }) {
  const { id, n } = await params;
  const p = /^\d{1,2}$/.test(n) ? await lerPedaco(obterBanco(), id, Number(n)) : null;
  if (!p) return new Response("Não encontramos esse vídeo.", { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(p.dados, { headers: { "Content-Type": "application/octet-stream", "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" } });
}
