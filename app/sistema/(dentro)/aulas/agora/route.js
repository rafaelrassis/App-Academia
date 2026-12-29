import { contaAtual } from "../../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../../lib/servidor/banco.js";
import { listarAulas } from "../../../../../lib/servidor/aulas.js";

// Para a faixa: só as aulas de quem pergunta.
export async function GET() {
  const conta = await contaAtual();
  if (conta?.situacao !== "ATIVA") return Response.json({ erro: "Entre de novo." }, { status: 401 });
  const aulas = (await listarAulas(obterBanco(), conta)).filter((a) => a.minha);
  return Response.json({ aulas, agora: Date.now() }, { headers: { "Cache-Control": "no-store" } });
}
