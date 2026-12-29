import { after } from "next/server";
import { avisarTVs } from "../../lib/servidor/aviso.js";
import { obterBanco } from "../../lib/servidor/banco.js";

// Depois da resposta, para a pessoa não esperar o aviso.
export const avisarDepois = (ator) => after(() => avisarTVs(obterBanco(), ator.academiaId));
