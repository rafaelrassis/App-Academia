"use server";

import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { mudarJuntos, mudarUso } from "../../../../lib/servidor/tvs.js";
import { mandarRecado, tirarRecado } from "../../../../lib/servidor/recado.js";
import { exigirConta, exigirGestao } from "../../../../lib/servidor/sessao.js";
import { avisarDepois } from "../../avisar";

export async function mudarRecado(dados) {
  const ator = await exigirConta();
  const r = dados ? await mandarRecado(obterBanco(), ator, dados) : await tirarRecado(obterBanco(), ator);
  if (r.ok) { avisarDepois(ator); revalidatePath("/sistema", "layout"); }
  return r;
}

export async function escolherJuntos(id, juntos) {
  const ator = await exigirGestao();
  const r = await mudarJuntos(obterBanco(), ator, { id, juntos });
  if (r.ok) { avisarDepois(ator); revalidatePath("/sistema", "layout"); }
  return r;
}

export async function escolherUso(id, uso) {
  const ator = await exigirGestao();
  const r = await mudarUso(obterBanco(), ator, { id, uso });
  if (r.ok) { avisarDepois(ator); revalidatePath("/sistema", "layout"); }
  return r;
}
