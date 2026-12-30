"use server";

import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { abrirPagamento, conferirPagamento } from "../../../../lib/servidor/pagamento.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";

export async function pagar(id) { return abrirPagamento(obterBanco(), `m-${id}`, { academiaId: (await exigirGestao()).academiaId }); }
export async function conferir(id, pagamento) {
  await exigirGestao();
  try { await conferirPagamento(obterBanco(), `m-${id}`, { pagamento }); } catch { return { erro: "O Mercado Pago não respondeu. Atualize a página em instantes." }; }
  revalidatePath("/sistema/plano");
  return { ok: true };
}
