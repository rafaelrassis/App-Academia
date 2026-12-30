"use server";

import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import * as alunos from "../../../../lib/servidor/alunos.js";
import * as area from "../../../../lib/servidor/area.js";
import { exigirConta, exigirGestao } from "../../../../lib/servidor/sessao.js";

async function faz(acao, dados, quem = exigirConta) {
  const r = await acao(obterBanco(), await quem(), dados ?? {});
  if (r.ok) revalidatePath("/sistema/alunos");
  return r;
}
export async function salvar(dados) { return faz(alunos.salvarAluno, dados); }
export async function trocarLink(dados) { return faz(alunos.trocarLink, dados); }
export async function arquivar(dados) { return faz(alunos.arquivarAluno, dados); }
export async function apagar(dados) { return faz(alunos.apagarAluno, dados, exigirGestao); }
export async function cargas(dados) { return alunos.cargasDoAluno(obterBanco(), await exigirConta(), dados ?? {}); }
export async function medidas(dados) { return area.medidasDoAluno(obterBanco(), await exigirConta(), dados ?? {}); }
export async function anotarMedida(dados) { return area.salvarMedida(obterBanco(), await exigirConta(), dados ?? {}); }
export async function tirarMedida(dados) { return area.apagarMedida(obterBanco(), await exigirConta(), dados ?? {}); }
export async function darAcesso(dados) { return area.linkDeAcesso(obterBanco(), await exigirConta(), dados ?? {}); }
