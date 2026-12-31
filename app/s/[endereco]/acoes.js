"use server";

import { after } from "next/server";
import { obterBanco } from "../../../lib/servidor/banco.js";
import { avisarGestao } from "../../../lib/servidor/celular.js";
import { anotar } from "../../../lib/servidor/erros.js";
import { pedirVaga } from "../../../lib/servidor/interessados.js";

// SIT-07 e 08. Aberto a todos.
export async function pedir(dados) {
  const { novo, ...r } = await pedirVaga(obterBanco(), dados ?? {});
  if (novo) after(() => avisarGestao(obterBanco(), novo.academiaId, { titulo: "Quero treinar aqui", texto: `${novo.nome} pediu contato pelo site da academia.`, url: "/sistema/interessados", ttl: 86400 }).catch((e) => anotar("interessados", e)));
  return r;
}
