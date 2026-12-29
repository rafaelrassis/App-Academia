"use server";

import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { liberarDocumento } from "../../../../lib/servidor/documentos.js";
import { exigirConta } from "../../../../lib/servidor/sessao.js";

export async function liberar(dados) {
  const r = await liberarDocumento(obterBanco(), await exigirConta(), dados ?? {});
  revalidatePath("/sistema", "layout");
  return r;
}
