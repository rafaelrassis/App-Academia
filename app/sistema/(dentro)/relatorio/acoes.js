"use server";

import { obterBanco } from "../../../../lib/servidor/banco.js";
import { lerComprovante } from "../../../../lib/servidor/exibicoes.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";

export async function comprovante(dados) { return lerComprovante(obterBanco(), await exigirGestao(), dados ?? {}); }
