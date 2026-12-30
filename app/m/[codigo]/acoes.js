"use server";

import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../lib/servidor/banco.js";
import { abrirPagamento, conferirPagamento } from "../../../lib/servidor/pagamento.js";

export async function pagar(id) { return abrirPagamento(obterBanco(), `p-${id}`); }
// PAG-05
export async function conferir(id, pagamento) {
  try { await conferirPagamento(obterBanco(), `p-${id}`, { pagamento }); } catch { return { erro: "O Mercado Pago não respondeu. Atualize a página em instantes." }; }
  revalidatePath(`/m/${id}`);
  return { ok: true };
}
