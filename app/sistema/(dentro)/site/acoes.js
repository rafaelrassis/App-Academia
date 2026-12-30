"use server";

import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { salvarSite } from "../../../../lib/servidor/site.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";

export async function salvar(dados) {
  const r = await salvarSite(obterBanco(), await exigirGestao(), dados ?? {});
  if (r.ok) revalidatePath("/sistema/site");
  return r;
}
