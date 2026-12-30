import { noFuso } from "../../../../../lib/horario.js";
import { obterBanco } from "../../../../../lib/servidor/banco.js";
import { copiaDosTreinos } from "../../../../../lib/servidor/copia.js";
import { exigirGestao } from "../../../../../lib/servidor/sessao.js";

// TRE-26
export async function GET() {
  const conta = await exigirGestao();
  return new Response(await copiaDosTreinos(obterBanco(), conta), { headers: {
    "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="treinos-${noFuso(new Date(), conta.academia.fuso).data}.xlsx"`, "Cache-Control": "no-store",
  } });
}
