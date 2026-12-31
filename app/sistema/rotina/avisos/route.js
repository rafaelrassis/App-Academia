import { obterBanco } from "../../../../lib/servidor/banco.js";
import { anotar } from "../../../../lib/servidor/erros.js";
import { avisarIndicacoes } from "../../../../lib/servidor/indicacao.js";
import { daVercel } from "../../../../lib/servidor/tarefa.js";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

// IND-07. Às 10h de Brasília: a outra rotina é de madrugada, e aviso no celular a essa hora incomoda.
export async function GET(req) {
  if (!daVercel(req)) return new Response(null, { status: 401 });
  try { return Response.json({ ok: true, avisos: await avisarIndicacoes(obterBanco()) }); } catch (e) { await anotar("aviso de indicação", e); return new Response(null, { status: 500 }); }
}
