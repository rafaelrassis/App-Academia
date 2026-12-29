import { obterBanco } from "../../../../lib/servidor/banco.js";
import { sinal } from "../../../../lib/servidor/tvs.js";

export async function POST(req) {
  let dados;
  try { dados = JSON.parse((await req.text()).slice(0, 500)); } catch { return Response.json({ erro: "Pedido inválido." }, { status: 400 }); }
  return Response.json({ ...(await sinal(obterBanco(), dados)), agora: Date.now(), versao: process.env.TV_VERSAO }, { headers: { "Cache-Control": "no-store" } });
}
