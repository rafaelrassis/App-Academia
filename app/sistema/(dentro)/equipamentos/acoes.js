"use server";

import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { mudarEquipamentos } from "../../../../lib/servidor/casa.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";

export async function salvar(dados) {
  const r = await mudarEquipamentos(obterBanco(), await exigirGestao(), dados);
  if (r.ok) revalidatePath("/sistema", "layout");
  return r;
}
