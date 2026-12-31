import { obterBanco } from "../../../lib/servidor/banco.js";
import { anotar } from "../../../lib/servidor/erros.js";
import { conferirPagamento } from "../../../lib/servidor/pagamento.js";

// PAG-04. Daqui só se aproveita o número do pagamento, para perguntar ao Mercado Pago. Em falha, 500 faz ele avisar de novo.
export async function POST(req) {
  const q = new URL(req.url).searchParams, corpo = await req.json().catch(() => null);
  try { await conferirPagamento(obterBanco(), q.get("ref"), { pagamento: q.get("data.id") ?? q.get("id") ?? corpo?.data?.id }); } catch (e) { await anotar("aviso de pagamento", e); return new Response(null, { status: 500 }); }
  return new Response(null, { status: 200 });
}
