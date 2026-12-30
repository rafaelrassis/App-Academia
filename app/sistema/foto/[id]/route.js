import { contaAtual } from "../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { fotoDaConta } from "../../../../lib/servidor/perfil.js";

// ACE-28: rosto de gente fica atrás do login e fora do cache compartilhado.
export async function GET(_, { params }) {
  const conta = await contaAtual();
  const f = conta?.situacao === "ATIVA" && (await fotoDaConta(obterBanco(), conta, (await params).id));
  if (!f) return new Response("Não encontramos essa foto.", { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(f.dados, { headers: { "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=31536000, immutable" } });
}
