import { DIAS, minutos } from "../horario.js";
import { Prisma } from "@prisma/client";
import { travarGestao } from "./contas.js";

// PRO-15. `dias`: sete { aberta, ini, fim }, com horas "HH:MM"; null volta para sempre aberta.
export async function mudarFuncionamento(banco, ator, dias) {
  let semana = null;
  if (dias !== null) {
    if (!Array.isArray(dias) || dias.length !== 7) return { erro: "Confira os horários." };
    semana = [];
    for (const [i, d] of dias.entries()) {
      if (!d?.aberta) { semana.push(null); continue; }
      const h = { ini: minutos(d.ini), fim: minutos(d.fim, true) };
      if (h.ini === null || h.fim === null) return { erro: `Preencha a abertura e o fechamento de ${DIAS[i].toLowerCase()}.` };
      if (h.fim <= h.ini) return { erro: `Em ${DIAS[i].toLowerCase()}, o fechamento precisa ser depois da abertura.` };
      semana.push(h);
    }
    if (!semana.some(Boolean)) return { erro: "Marque pelo menos um dia aberto." };
  }
  return travarGestao(banco, ator, async (tx) => {
    // Em JSON, null do JavaScript precisa virar o nulo do banco.
    await tx.academia.update({ where: { id: ator.academiaId }, data: { funcionamento: semana ?? Prisma.DbNull } });
    return { ok: true };
  });
}
