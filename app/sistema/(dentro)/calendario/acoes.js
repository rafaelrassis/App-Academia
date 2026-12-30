"use server";

import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import * as cal from "../../../../lib/servidor/calendario.js";
import { exigirConta } from "../../../../lib/servidor/sessao.js";
import { avisarDepois } from "../../avisar";

const ACOES = { mover: cal.moverDia, por: cal.porNoDia, tirar: cal.tirarDoDia, feriado: cal.marcarFeriado, desmarcar: cal.desmarcarFeriado, abre: cal.abrirNoFeriado };

export async function mudarDia(acao, dados) {
  const ator = await exigirConta();
  const r = Object.hasOwn(ACOES, acao) ? await ACOES[acao](obterBanco(), ator, dados ?? {}) : { erro: "Ação desconhecida." };
  if (r.ok) { avisarDepois(ator); revalidatePath("/sistema", "layout"); }
  return r;
}
