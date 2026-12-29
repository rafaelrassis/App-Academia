"use server";

import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import * as prog from "../../../../lib/servidor/programacao.js";

const ACOES = { mudar: prog.mudarHorario, adicionar: prog.adicionarHorario, remover: prog.removerHorario, copiar: prog.copiarDia, padrao: prog.mudarPadrao };

export async function mudar(acao, dados) {
  const ator = await exigirGestao(); // ACE-08
  const r = Object.hasOwn(ACOES, acao) ? await ACOES[acao](obterBanco(), ator, dados ?? {}) : { erro: "Ação desconhecida." };
  revalidatePath("/sistema", "layout");
  return r;
}
