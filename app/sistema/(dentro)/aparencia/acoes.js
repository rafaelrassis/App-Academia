"use server";

import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { mudarAparencia } from "../../../../lib/servidor/casa.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import { avisarDepois } from "../../avisar";

export async function salvar(dados) {
  const ator = await exigirGestao();
  const r = await mudarAparencia(obterBanco(), ator, dados ?? {});
  if (r.ok) { avisarDepois(ator); revalidatePath("/sistema", "layout"); }
  return r;
}
