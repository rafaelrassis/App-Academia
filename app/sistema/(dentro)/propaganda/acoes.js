"use server";

import { revalidatePath } from "next/cache";
import * as ads from "../../../../lib/servidor/anuncios.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import { avisarDepois } from "../../avisar";

const ACOES = { salvar: ads.salvarAnuncio, ativar: ads.ativarAnuncio, mover: ads.moverAnuncio, remover: ads.removerAnuncio };

export async function mudar(acao, dados) {
  const ator = await exigirGestao();
  const r = Object.hasOwn(ACOES, acao) ? await ACOES[acao](obterBanco(), ator, dados ?? {}) : { erro: "Ação desconhecida." };
  if (r.ok) avisarDepois(ator);
  revalidatePath("/sistema", "layout");
  return r;
}
