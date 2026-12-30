"use server";

import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { pedirDominio, salvarSite } from "../../../../lib/servidor/site.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";

export async function salvar(dados) {
  const r = await salvarSite(obterBanco(), await exigirGestao(), dados ?? {});
  if (r.ok) revalidatePath("/sistema/site");
  return r;
}
export async function dominio(dados) {
  const r = await pedirDominio(obterBanco(), await exigirGestao(), dados ?? {});
  if (r.ok) revalidatePath("/sistema/site");
  return r;
}
