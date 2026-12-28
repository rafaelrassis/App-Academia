"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { exigirConta } from "../../../../lib/servidor/sessao.js";
import * as treinos from "../../../../lib/servidor/treinos.js";
import { quandoMudou } from "./quando";

// Sem isto, voltar para a edição mostraria uma versão velha guardada no aparelho.
const atualizar = () => revalidatePath("/sistema/treinos", "layout");

export async function criar(_, form) {
  const ator = await exigirConta();
  const copia = form.get("base") === "copia";
  const dados = { nome: form.get("nome"), modalidade: form.get("modalidade"), copiaDe: copia ? form.get("copiaDe") || "-" : null };
  const r = await treinos.criarTreino(obterBanco(), ator, dados);
  if (r.erro) return r;
  atualizar();
  redirect(`/sistema/treinos/${r.id}`);
}

export async function salvar(dados) {
  const ator = await exigirConta();
  const r = await treinos.salvarTreino(obterBanco(), ator, dados);
  if (r.versao) atualizar();
  return r.versao ? { ...r, mudou: quandoMudou(ator.nome, new Date()) } : r;
}

export async function arquivar(form) {
  await treinos.arquivarTreino(obterBanco(), await exigirConta(), { id: form.get("id") });
  atualizar();
  redirect("/sistema/treinos?aviso=arquivado");
}

export async function recuperar(form) {
  const id = form.get("id");
  const r = await treinos.recuperarTreino(obterBanco(), await exigirConta(), { id });
  atualizar();
  redirect(r.ok ? `/sistema/treinos/${id}` : "/sistema/treinos/arquivados");
}
