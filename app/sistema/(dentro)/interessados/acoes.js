"use server";

import { revalidatePath } from "next/cache";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import * as gente from "../../../../lib/servidor/interessados.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";

const ACOES = { responder: gente.responder, apagar: gente.apagarInteressado, aluno: gente.virarAluno };
export async function mudar(acao, dados) {
  const ator = await exigirGestao();
  const r = Object.hasOwn(ACOES, acao) ? await ACOES[acao](obterBanco(), ator, dados ?? {}) : { erro: "Ação desconhecida." };
  if (r.ok) revalidatePath("/sistema", "layout");
  return r;
}
