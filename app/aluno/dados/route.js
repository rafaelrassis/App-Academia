import { obterBanco } from "../../../lib/servidor/banco.js";
import { dadosDoAluno } from "../../../lib/servidor/legal.js";
import { exigirAluno } from "../../../lib/servidor/sessaodoaluno.js";

// LEG-06
export async function GET() {
  const aluno = await exigirAluno();
  return new Response(JSON.stringify(await dadosDoAluno(obterBanco(), aluno.id), null, 2), { headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="meus-dados.json"', "Cache-Control": "private, no-store" } });
}
