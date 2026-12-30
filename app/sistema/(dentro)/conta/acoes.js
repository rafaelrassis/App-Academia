"use server";

import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { exigirConta } from "../../../../lib/servidor/sessao.js";
import * as celular from "../../../../lib/servidor/celular.js";
import { salvarFotoDaConta, salvarPerfil } from "../../../../lib/servidor/perfil.js";

const mudou = (r) => { if (r.ok) revalidatePath("/sistema", "layout"); return r; };

export async function mudarPerfil(_, form) {
  const dados = { nome: form.get("nome"), cref: form.get("cref") };
  const r = mudou(await salvarPerfil(obterBanco(), await exigirConta(), dados));
  return r.ok ? r : { ...r, nome: String(dados.nome ?? ""), cref: String(dados.cref ?? "") };
}
export async function mudarFoto(imagem) { return mudou(await salvarFotoDaConta(obterBanco(), await exigirConta(), imagem)); }

// AUL-37
export async function situacaoDoAparelho(endereco) {
  const ator = await exigirConta(), banco = obterBanco();
  return { chave: await celular.chavePublica(banco), ligado: !!endereco && (await celular.temAparelho(banco, ator, endereco)) };
}
export async function ligar(aparelho) { return celular.ligarAparelho(obterBanco(), await exigirConta(), aparelho); }
export async function desligar(endereco) { return celular.desligarAparelho(obterBanco(), await exigirConta(), endereco); }
