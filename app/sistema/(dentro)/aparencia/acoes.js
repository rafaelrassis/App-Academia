"use server";

import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { mudarAparencia, salvarLogo } from "../../../../lib/servidor/casa.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import { avisarDepois } from "../../avisar";

export async function mudarLogo(imagem) {
  const ator = await exigirGestao();
  const r = await salvarLogo(obterBanco(), ator, imagem);
  if (r.ok) { avisarDepois(ator); revalidatePath("/sistema", "layout"); }
  return r;
}

export async function salvar(dados) {
  const ator = await exigirGestao();
  const r = await mudarAparencia(obterBanco(), ator, dados ?? {});
  if (r.ok) { avisarDepois(ator); revalidatePath("/sistema", "layout"); }
  return r;
}
