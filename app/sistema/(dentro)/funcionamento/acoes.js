"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { avisarTVs } from "../../../../lib/servidor/aviso.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import { mudarFuncionamento } from "../../../../lib/servidor/funcionamento.js";

export async function salvar(dias) {
  const ator = await exigirGestao();
  const r = await mudarFuncionamento(obterBanco(), ator, dias);
  if (r.ok) after(() => avisarTVs(obterBanco(), ator.academiaId));
  revalidatePath("/sistema", "layout");
  return r;
}
