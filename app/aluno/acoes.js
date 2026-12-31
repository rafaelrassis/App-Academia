"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { enviarEmail, temEmail } from "../../lib/servidor/correio.js";
import { anotar } from "../../lib/servidor/erros.js";
import { revalidatePath } from "next/cache";
import * as area from "../../lib/servidor/area.js";
import { aceitar, FALTA_ACEITE, legalNoAr } from "../../lib/servidor/legal.js";
import { erroEmail, limparEmail } from "../../lib/servidor/validacao.js";
import { obterBanco } from "../../lib/servidor/banco.js";
import { apagarCodigoDoAluno, exigirAluno, guardarCodigoDoAluno, lerCodigoDoAluno } from "../../lib/servidor/sessaodoaluno.js";

const texto = (f, k) => String(f.get(k) ?? "");
export async function entrar(_, form) {
  const r = await area.entrarAluno(obterBanco(), { email: texto(form, "email"), senha: texto(form, "senha"), aluno: texto(form, "aluno") });
  if (!r.ok) return { ...r, email: texto(form, "email") };
  await guardarCodigoDoAluno(r.codigo);
  redirect("/aluno");
}
// ARE-11. Depois da resposta: o tempo não revela se a conta existe.
export async function recuperar(_, form) {
  const email = limparEmail(texto(form, "email")), erro = erroEmail(email);
  if (erro) return { erro, email };
  if (!temEmail()) return { erro: "O envio de e-mail não está ligado. Peça o link para o seu professor.", email };
  after(async () => { try { await area.recuperarAcesso(obterBanco(), { email }, { enviar: enviarEmail }); } catch (e) { await anotar("e-mail de acesso", e); } });
  return { ok: true };
}
export async function criar(_, form) {
  const aceita = form.get("aceita") === "sim";
  if (!aceita && (await legalNoAr(obterBanco()))) return { erro: FALTA_ACEITE, email: texto(form, "email") }; // LEG-04
  const r = await area.criarAcesso(obterBanco(), { aceita, codigo: texto(form, "codigo"), email: texto(form, "email"), senha: texto(form, "senha") });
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
// LEG-05
export async function aceitarTermos() {
  const aluno = await exigirAluno(), r = await aceitar(obterBanco(), { alunoId: aluno.id });
  revalidatePath("/aluno");
  return r;
}
