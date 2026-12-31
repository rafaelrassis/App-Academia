"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { avisarTVs } from "../../../../lib/servidor/aviso.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import * as cobranca from "../../../../lib/servidor/cobranca.js";
import * as equipe from "../../../../lib/servidor/equipe.js";
import { backupAgora } from "../../../../lib/servidor/backup.js";
import { resolverErro } from "../../../../lib/servidor/erros.js";
import { salvarLegal } from "../../../../lib/servidor/legal.js";
import { liberarDocumento } from "../../../../lib/servidor/documentos.js";
import { contaDaEquipe } from "../../../../lib/servidor/pagamento.js";
import { ligarDominio } from "../../../../lib/servidor/site.js";
import { exigirConta } from "../../../../lib/servidor/sessao.js";

export async function liberar(dados) {
  const r = await liberarDocumento(obterBanco(), await exigirConta(), dados ?? {});
  revalidatePath("/sistema", "layout");
  return r;
}

async function faz(acao, dados) {
  const r = await acao(obterBanco(), await exigirConta(), dados ?? {});
  if (r.ok) revalidatePath("/sistema", "layout");
  return r;
}
export async function abrir(dados) { return faz(equipe.abrirAcademia, dados); }
export async function gerarGestao(dados) { return faz(equipe.linkDeGestao, dados); }
export async function gerarSenha(dados) { return faz(equipe.linkDeSenhaPelaEquipe, dados); }
export async function darPlano(dados) {
  const r = await faz(cobranca.escolherPlano, dados);
  if (r.ok) after(() => avisarTVs(obterBanco(), String(dados.academia))); // COB-14
  return r;
}
export async function guardarRegra(dados) { return faz(cobranca.salvarRegra, dados); }
export async function guardarPlano(dados) { return faz(cobranca.salvarPlano, dados); }
export async function apagarPlano(dados) { return faz(cobranca.tirarPlano, dados); }
export async function guardarRecebedor(dados) { return faz(cobranca.salvarRecebedor, dados); }
export async function marcar(dados) { return faz(cobranca.marcarPaga, dados); }
export async function guardarConta(dados) { return faz(contaDaEquipe, dados); }
export async function guardarDominio(dados) { return faz(ligarDominio, dados); }
// Specs 25 e 26
export async function fazerCopia() { return faz(backupAgora); }
export async function resolver(dados) { return faz(resolverErro, dados); }
export async function guardarLegal(dados) { return faz(salvarLegal, dados); }
