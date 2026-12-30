"use server";

import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import * as casa from "../../../../lib/servidor/casa.js";
import { mudarAparencia, salvarLogo } from "../../../../lib/servidor/casa.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import { avisarDepois } from "../../avisar";

export async function mudarLogo(imagem) {
  const ator = await exigirGestao();
  const r = await salvarLogo(obterBanco(), ator, imagem);
  if (r.ok) { avisarDepois(ator); revalidatePath("/sistema", "layout"); }
  return r;
}

export async function salvar(dados) {
  const ator = await exigirGestao();
  const r = await mudarAparencia(obterBanco(), ator, dados ?? {});
  if (r.ok) { avisarDepois(ator); revalidatePath("/sistema", "layout"); }
  return r;
}

// APA-17, 18 e 20
async function faz(acao, naTV, ...dados) {
  const ator = await exigirGestao();
  const r = await acao(obterBanco(), ator, ...dados);
  if (r.ok) { if (naTV) avisarDepois(ator); revalidatePath("/sistema", "layout"); }
  return r;
}
export async function salvarDaTV(dados) { return faz(casa.mudarCaraDaTV, true, dados ?? {}); }
export async function porFundo(imagem) { return faz(casa.salvarFundo, false, imagem); }
export async function tirarFundo(id) { return faz(casa.apagarFundo, true, id); }
export async function guardarLayout(dados) { return faz(casa.salvarLayout, false, dados ?? {}); }
export async function tirarLayout(id) { return faz(casa.apagarLayout, false, id); }
