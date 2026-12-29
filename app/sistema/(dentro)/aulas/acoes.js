"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { avisarTVs } from "../../../../lib/servidor/aviso.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { exigirConta } from "../../../../lib/servidor/sessao.js";
import { comandarAula, iniciarAula } from "../../../../lib/servidor/aulas.js";

export async function iniciar(dados) {
  const ator = await exigirConta();
  const r = await iniciarAula(obterBanco(), ator, dados);
  if (r.erro) return r;
  after(() => avisarTVs(obterBanco(), ator.academiaId));
  revalidatePath("/sistema", "layout");
  redirect(`/sistema/aulas/${r.id}`);
}

export async function comandar(dados) {
  const ator = await exigirConta();
  const r = await comandarAula(obterBanco(), ator, dados);
  if (r.ok) after(() => avisarTVs(obterBanco(), ator.academiaId));
  if (r.acabou) revalidatePath("/sistema", "layout");
  return { ...r, agora: Date.now() };
}
