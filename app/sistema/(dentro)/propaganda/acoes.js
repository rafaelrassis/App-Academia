"use server";

import { revalidatePath } from "next/cache";
import * as ads from "../../../../lib/servidor/anuncios.js";
import * as videos from "../../../../lib/servidor/videos.js";
import { mudarTempoDoTreino } from "../../../../lib/servidor/casa.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import { avisarDepois } from "../../avisar";

const ACOES = { salvar: ads.salvarAnuncio, ativar: ads.ativarAnuncio, mover: ads.moverAnuncio, remover: ads.removerAnuncio, tempo: (banco, ator, { segundos }) => mudarTempoDoTreino(banco, ator, segundos) };

// ADS-20
export async function comecarVideo(dados) {
  return videos.comecarVideo(obterBanco(), await exigirGestao(), dados ?? {});
}
export async function mandarPedaco(dados) {
  return videos.mandarPedaco(obterBanco(), await exigirGestao(), dados ?? {});
}

export async function mudar(acao, dados) {
  const ator = await exigirGestao();
  const r = Object.hasOwn(ACOES, acao) ? await ACOES[acao](obterBanco(), ator, dados ?? {}) : { erro: "Ação desconhecida." };
  const { outras, ...resposta } = r;
  if (r.ok) avisarDepois(ator, outras);
  revalidatePath("/sistema", "layout");
  return resposta;
}
