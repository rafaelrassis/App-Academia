"use server";

import { after } from "next/server";
import { obterBanco } from "../../lib/servidor/banco.js";
import { avisarEquipe } from "../../lib/servidor/celular.js";
import { anotar } from "../../lib/servidor/erros.js";
import { pedirTeste } from "../../lib/servidor/vendas.js";

// VEN-03. Aberto a todos.
export async function pedir(dados) {
  const { novo, ...r } = await pedirTeste(obterBanco(), dados ?? {});
  if (novo) after(() => avisarEquipe(obterBanco(), { titulo: "Pedido de teste", texto: `${novo} quer testar o Treino na TV.`, url: "/sistema/equipe/vendas", ttl: 86400 }).catch((e) => anotar("pedido de teste", e)));
  return r;
}
