"use server";

import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import * as men from "../../../../lib/servidor/mensalidades.js";
import { contaDaAcademia } from "../../../../lib/servidor/pagamento.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";

async function faz(acao, dados) {
  const r = await acao(obterBanco(), await exigirGestao(), dados ?? {});
  if (r.ok) revalidatePath("/sistema/mensalidades");
  return r;
}
export async function guardarPlano(dados) { return faz(men.salvarPlanoDeAluno, dados); }
export async function apagarPlano(dados) { return faz(men.tirarPlanoDeAluno, dados); }
export async function matricular(dados) { return faz(men.matricular, dados); }
export async function marcar(dados) { return faz(men.marcarCobranca, dados); }
export async function guardarPix(dados) { return faz(men.salvarPix, dados); }
export async function guardarConta(dados) { return faz(contaDaAcademia, dados); }
