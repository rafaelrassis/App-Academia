"use server";

import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { mandarRecado, tirarRecado } from "../../../../lib/servidor/recado.js";
import { exigirConta } from "../../../../lib/servidor/sessao.js";
import { avisarDepois } from "../../avisar";

export async function mudarRecado(dados) {
  const ator = await exigirConta();
  const r = dados ? await mandarRecado(obterBanco(), ator, dados) : await tirarRecado(obterBanco(), ator);
  if (r.ok) { avisarDepois(ator); revalidatePath("/sistema", "layout"); }
  return r;
}
