"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { avisarTVs } from "../../../../lib/servidor/aviso.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import { mudarRodizio } from "../../../../lib/servidor/casa.js";
import * as prog from "../../../../lib/servidor/programacao.js";

const ACOES = { mudar: prog.mudarHorario, adicionar: prog.adicionarHorario, remover: prog.removerHorario, rodizio: (banco, ator, { segundos }) => mudarRodizio(banco, ator, segundos), copiar: prog.copiarDia, copiarTV: prog.copiarParaTV, padrao: prog.mudarPadrao };

export async function mudar(acao, dados) {
  const ator = await exigirGestao(); // ACE-08
  const r = Object.hasOwn(ACOES, acao) ? await ACOES[acao](obterBanco(), ator, dados ?? {}) : { erro: "Ação desconhecida." };
  if (r.ok) after(() => avisarTVs(obterBanco(), ator.academiaId));
  revalidatePath("/sistema", "layout");
  return r;
}
