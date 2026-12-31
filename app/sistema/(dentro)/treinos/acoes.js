"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { avisarTVs } from "../../../../lib/servidor/aviso.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { copiarParaUnidade } from "../../../../lib/servidor/unidades.js";
import { exigirConta, exigirGestao } from "../../../../lib/servidor/sessao.js";
import * as treinos from "../../../../lib/servidor/treinos.js";
import * as envios from "../../../../lib/servidor/envios.js";
import { agendarTreino } from "../../../../lib/servidor/programacao.js";
import { salvarFoto } from "../../../../lib/servidor/fotos.js";
import { enviarEmail } from "../../../../lib/servidor/correio.js";
import { anotar } from "../../../../lib/servidor/erros.js";
import { enviarDocumento } from "../../../../lib/servidor/documentos.js";
import { LIMITE_DOC } from "../../../../lib/documento.js";
import * as meses from "../../../../lib/servidor/meses.js";
import * as blocos from "../../../../lib/servidor/blocos.js";
import { quando, quandoMudou } from "./quando";

// Sem isto, voltar para a edição mostraria uma versão velha guardada no aparelho.
const atualizar = () => { revalidatePath("/sistema/aulas", "layout"); revalidatePath("/sistema/treinos", "layout"); revalidatePath("/sistema/tvs"); revalidatePath("/sistema/programacao"); revalidatePath("/sistema"); };

export async function criar(_, form) {
  const ator = await exigirConta();
  const copia = form.get("base") === "copia";
  let pdf = null;
  if (form.get("pdf")) try { pdf = JSON.parse(form.get("pdf")); } catch { return { erro: "Não deu para importar. Tente de novo." }; }
  const dados = { nome: form.get("nome"), modalidade: form.get("modalidade"), copiaDe: copia ? form.get("copiaDe") || "-" : null, pdf };
  const r = await treinos.criarTreino(obterBanco(), ator, dados);
  if (r.erro) return r;
  atualizar();
  redirect(`/sistema/treinos/${r.id}`);
}

export async function conferir(form) {
  await treinos.conferirPdf(obterBanco(), await exigirConta(), { id: form.get("id") });
  atualizar();
}

export async function salvar(dados) {
  const ator = await exigirConta();
  const r = await treinos.salvarTreino(obterBanco(), ator, dados);
  if (r.versao) atualizar();
  return r.versao ? { ...r, mudou: quandoMudou(ator.nome, new Date()) } : r;
}

const avisar = (ator) => after(() => avisarTVs(obterBanco(), ator.academiaId));

export async function enviar(dados) {
  const ator = await exigirConta();
  const r = await envios.enviarTreino(obterBanco(), ator, dados);
  if (r.ok) avisar(ator);
  atualizar();
  return r;
}

export async function agendar(dados) {
  const ator = await exigirGestao();
  const r = await agendarTreino(obterBanco(), ator, dados);
  if (r.ok) avisar(ator);
  atualizar();
  return r;
}

export async function desfazer(dados) {
  const ator = await exigirConta();
  const r = await envios.desfazerEnvio(obterBanco(), ator, dados);
  if (r.ok) avisar(ator);
  atualizar();
  return r;
}

export async function arquivar(_, form) {
  const r = await treinos.arquivarTreino(obterBanco(), await exigirConta(), { id: form.get("id") });
  atualizar();
  if (r.erro) return r;
  redirect("/sistema/treinos?aviso=arquivado");
}

export async function recuperar(form) {
  const id = form.get("id");
  const r = await treinos.recuperarTreino(obterBanco(), await exigirConta(), { id });
  atualizar();
  redirect(r.ok ? `/sistema/treinos/${id}` : "/sistema/treinos/arquivados");
}

// Blocos salvos (spec 8)
export async function blocosSalvos() {
  const l = await blocos.listarBlocos(obterBanco(), await exigirConta());
  return l.map(({ por, salvoEm, mudou, ...b }) => ({ ...b, mudou: !!mudou, quem: `Salvo por ${por} ${quando(salvoEm)}${mudou ? `. ${quandoMudou(mudou.por, mudou.em)}` : ""}` })); // BLO-17
}

export async function salvarBloco(dados) {
  return blocos.salvarBloco(obterBanco(), await exigirConta(), dados);
}

// BLO-18 a 20
export async function usosDoBloco(dados) {
  return blocos.usosDoBloco(obterBanco(), await exigirConta(), dados ?? {});
}
export async function atualizarUsos(dados) {
  const ator = await exigirConta();
  const r = await blocos.atualizarUsos(obterBanco(), ator, dados ?? {});
  if (r.ok) { if (r.enviados) after(() => avisarTVs(obterBanco(), ator.academiaId)); atualizar(); }
  return r;
}

export async function travarSalvo(dados) {
  const r = await blocos.travarBloco(obterBanco(), await exigirGestao(), dados);
  return r.ok ? { ok: true, quem: (await blocosSalvos()).find((b) => b.id === dados.id)?.quem } : r;
}

export async function removerSalvo(dados) {
  return blocos.removerBloco(obterBanco(), await exigirConta(), dados);
}

export async function restaurarSalvo(dados) {
  return blocos.restaurarBloco(obterBanco(), await exigirConta(), dados);
}

// IMG-02
export async function porImagem(dados) {
  const r = await salvarFoto(obterBanco(), await exigirConta(), dados ?? {});
  if (r.ok) { revalidatePath("/sistema/exercicios"); revalidatePath("/sistema/treinos", "layout"); }
  return r;
}

// Importar meses (PDF-11 a 19)
async function mudarMeses(fazer, dados) {
  const ator = await exigirConta();
  const r = await fazer(obterBanco(), ator, dados ?? {});
  if (r.ok) { avisar(ator); atualizar(); }
  return r;
}
export async function importar(dados) { return mudarMeses(meses.importarMeses, dados); }
export async function desfazerMeses(dados) { return mudarMeses(meses.desfazerImportacao, dados); }

// PDF-22
export async function mandarDocumento(form) {
  const ator = await exigirConta();
  const arquivo = form.get("arquivo");
  if (!(arquivo instanceof File) || arquivo.size > LIMITE_DOC.bytes) return { erro: "Não deu para enviar este arquivo. Escolha outro." };
  const r = await enviarDocumento(obterBanco(), ator, { nome: arquivo.name, dados: await arquivo.arrayBuffer() }, { enviar: async (carta) => after(() => enviarEmail(carta).catch((x) => anotar("e-mail de formato novo", x))) });
  if (r.ok) revalidatePath("/sistema/treinos/importar");
  return r;
}

// PDF-34: o conferido sai da fila, então o próximo fica na mesma posição.
export async function conferirEProximo(form) {
  await treinos.conferirPdf(obterBanco(), await exigirConta(), { id: form.get("id") });
  atualizar();
  redirect(`/sistema/treinos/conferir?n=${Number.parseInt(form.get("n"), 10) || 0}`);
}

export async function copiarPara(dados) {
  return copiarParaUnidade(obterBanco(), await exigirConta(), dados ?? {});
}
