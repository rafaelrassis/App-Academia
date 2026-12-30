"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import * as area from "../../lib/servidor/area.js";
import { obterBanco } from "../../lib/servidor/banco.js";
import { apagarCodigoDoAluno, exigirAluno, guardarCodigoDoAluno, lerCodigoDoAluno } from "../../lib/servidor/sessaodoaluno.js";

const texto = (f, k) => String(f.get(k) ?? "");
export async function entrar(_, form) {
  const r = await area.entrarAluno(obterBanco(), { email: texto(form, "email"), senha: texto(form, "senha"), aluno: texto(form, "aluno") });
  if (!r.ok) return { ...r, email: texto(form, "email") };
  await guardarCodigoDoAluno(r.codigo);
  redirect("/aluno");
}
export async function criar(_, form) {
  const r = await area.criarAcesso(obterBanco(), { codigo: texto(form, "codigo"), email: texto(form, "email"), senha: texto(form, "senha") });
  if (!r.ok) return { ...r, email: texto(form, "email") };
  await guardarCodigoDoAluno(r.codigo);
  redirect("/aluno");
}
export async function sair() {
  await area.sairAluno(obterBanco(), await lerCodigoDoAluno());
  await apagarCodigoDoAluno();
  redirect("/aluno/entrar");
}
export async function autorizar(dados) {
  const r = await area.autorizarMedidas(obterBanco(), await exigirAluno(), dados ?? {});
  revalidatePath("/aluno");
  return r;
}
