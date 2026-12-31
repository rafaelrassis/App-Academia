"use server";

import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { abrirPagamento, conferirPagamento } from "../../../../lib/servidor/pagamento.js";
import { assinar, conferirCartao, desligarCartao } from "../../../../lib/servidor/assinatura.js";
import { usarMesGratis } from "../../../../lib/servidor/indicacao.js";
import { contratar, salvarDados } from "../../../../lib/servidor/cobranca.js";
import { avisarTVs } from "../../../../lib/servidor/aviso.js";
import { contaAtual, exigirGestao } from "../../../../lib/servidor/sessao.js";
import { after } from "next/server";

// PAG-08 a 11
export async function ligarCartao(dados) { return assinar(obterBanco(), await exigirGestao(), dados ?? {}); }
export async function tirarCartao() {
  const r = await desligarCartao(obterBanco(), await exigirGestao());
  if (r.ok) revalidatePath("/sistema/plano");
  return r;
}
export async function olharCartao() {
  const { academiaId } = await exigirGestao();
  try { await conferirCartao(obterBanco(), academiaId); } catch { return { erro: "O Mercado Pago não respondeu. Atualize a página em instantes." }; }
  revalidatePath("/sistema/plano");
  return { ok: true };
}
// IND-04
export async function mesGratis() {
  const r = await usarMesGratis(obterBanco(), await exigirGestao());
  if (r.ok) revalidatePath("/sistema/plano");
  return r;
}
// COB-18
export async function guardarDados(dados) {
  const { academia, indicadaPor, ...d } = dados ?? {};
  const r = await salvarDados(obterBanco(), await exigirGestao(), d);
  if (r.ok) revalidatePath("/sistema/plano");
  return r;
}

// COB-13. Sem exigirGestao, porque vale também com a academia pausada.
export async function contratarPlano(dados) {
  const ator = await contaAtual();
  if (ator?.situacao !== "ATIVA") return { erro: "Entre de novo para continuar." };
  const r = await contratar(obterBanco(), ator, dados ?? {});
  if (r.ok) { after(() => avisarTVs(obterBanco(), ator.academiaId)); revalidatePath("/sistema", "layout"); }
  return r;
}


export async function pagar(id) { return abrirPagamento(obterBanco(), `m-${id}`, { academiaId: (await exigirGestao()).academiaId }); }
export async function conferir(id, pagamento) {
  await exigirGestao();
  try { await conferirPagamento(obterBanco(), `m-${id}`, { pagamento }); } catch { return { erro: "O Mercado Pago não respondeu. Atualize a página em instantes." }; }
  revalidatePath("/sistema/plano");
  return { ok: true };
}
