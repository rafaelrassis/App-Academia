import { imagemDoAnuncio } from "../../../../../lib/servidor/anuncios.js";
import { fotoDoExercicio } from "../../../../../lib/servidor/fotos.js";
import { fundoPorId, logoPorId } from "../../../../../lib/servidor/casa.js";
import { obterBanco } from "../../../../../lib/servidor/banco.js";

// ADS-10 e IMG-05: sem login, porque a TV não tem. O endereço não dá para adivinhar e nunca muda de conteúdo.
export async function GET(_, { params }) {
  const { id } = await params;
  const i = (await imagemDoAnuncio(obterBanco(), id)) ?? (await fotoDoExercicio(obterBanco(), id)) ?? (await logoPorId(obterBanco(), id)) ?? (await fundoPorId(obterBanco(), id));
  if (!i) return new Response("Não encontramos essa imagem.", { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(i.dados, { headers: { "Content-Type": i.tipo ?? "image/jpeg", "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" } });
}
