import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { obterBanco } from "./banco.js";
import { estaPausada } from "./cobranca.js";
import { soEdita } from "./permissao.js";
import { DURACAO_SESSAO, lerSessao } from "./acesso.js";

const NOME = "sessao";

export const lerCodigo = async () => (await cookies()).get(NOME)?.value;

export async function guardarCodigo(codigo) {
  (await cookies()).set(NOME, codigo, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: DURACAO_SESSAO / 1000,
  });
}
export const apagarCodigo = async () => (await cookies()).delete(NOME);

export const contaAtual = cache(async () => {
  const codigo = await lerCodigo();
  return codigo ? lerSessao(obterBanco(), codigo) : null;
});

// A equipe entra sempre: é ela quem resolve.
export const pausada = cache(async (conta) => !conta.equipe && estaPausada(obterBanco(), conta.academia));

// Toda página e ação chama uma destas: o layout sozinho não protege.
export async function exigirConta() {
  const conta = await contaAtual();
  if (!conta) redirect("/sistema/entrar"); // ACE-06
  if (conta.situacao !== "ATIVA") redirect("/sistema/aguardando"); // ACE-16
  if (await pausada(conta)) redirect("/sistema/pausada"); // COB-14
  return conta;
}

// ACE-27: quem só edita não entra nas telas de envio e de aula.
export async function exigirQuemEnvia() {
  const conta = await exigirConta();
  if (soEdita(conta)) redirect("/sistema?aviso=edita");
  return conta;
}

export async function exigirGestao() {
  const conta = await exigirConta();
  if (conta.papel !== "GESTAO") redirect("/sistema?aviso=gestao"); // ACE-07
  return conta;
}
