"use server";

import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import { mudarFuncionamento } from "../../../../lib/servidor/funcionamento.js";

export async function salvar(dias) {
  const r = await mudarFuncionamento(obterBanco(), await exigirGestao(), dias);
  revalidatePath("/sistema", "layout");
  return r;
}
