"use server";

import { obterBanco } from "../../../lib/servidor/banco.js";
import { anotarCarga } from "../../../lib/servidor/alunos.js";

// ALN-10. Sem conta: quem tem o link anota.
export async function anotar(dados) { return anotarCarga(obterBanco(), dados ?? {}); }
