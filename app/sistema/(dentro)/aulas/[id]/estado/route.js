import { contaAtual } from "../../../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../../../lib/servidor/banco.js";
import { lerAula } from "../../../../../../lib/servidor/aulas.js";

export async function GET(_, { params }) {
  const conta = await contaAtual();
  if (conta?.situacao !== "ATIVA") return Response.json({ erro: "Entre de novo." }, { status: 401 });
  const aula = await lerAula(obterBanco(), conta, (await params).id);
  return Response.json({ aula, agora: Date.now() }, { headers: { "Cache-Control": "no-store" } });
}
