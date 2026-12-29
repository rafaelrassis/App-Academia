"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { exigirConta } from "../../../../lib/servidor/sessao.js";
import { comandarAula, iniciarAula } from "../../../../lib/servidor/aulas.js";

export async function iniciar(dados) {
  const r = await iniciarAula(obterBanco(), await exigirConta(), dados);
  if (r.erro) return r;
  revalidatePath("/sistema", "layout");
  redirect(`/sistema/aulas/${r.id}`);
}

export async function comandar(dados) {
  const r = await comandarAula(obterBanco(), await exigirConta(), dados);
  if (r.acabou) revalidatePath("/sistema", "layout");
  return { ...r, agora: Date.now() };
}
