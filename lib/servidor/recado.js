// Recado na hora (spec 16): qualquer conta manda, vale por um tempo e some sozinho.
import { DURACOES, LIMITE_CASA } from "../aparencia.js";
import { ate, instante, noFuso } from "../horario.js";
import { quemEnvia } from "./permissao.js";
import { limparNome } from "./validacao.js";

const mudar = (banco, ator, data) => banco.academia.update({ where: { id: ator.academiaId }, data });

export const mandarRecado = quemEnvia(async function mandarRecado(banco, ator, { texto: t, dura }, { agora = new Date() } = {}) {
  const texto = limparNome(t), duracao = DURACOES.find(([v]) => v === dura);
  if (!texto || texto.length > LIMITE_CASA.recado) return { erro: `Escreva o recado, com até ${LIMITE_CASA.recado} letras.` };
  if (!duracao) return { erro: "Escolha por quanto tempo." };
  const { fuso } = await banco.academia.findUnique({ where: { id: ator.academiaId }, select: { fuso: true } });
  const fimDoDia = instante(noFuso(agora, fuso).data, 1440, fuso);
  const recadoAte = duracao[2] ? new Date(Math.min(agora.getTime() + duracao[2] * 60_000, fimDoDia)) : fimDoDia;
  await mudar(banco, ator, { recadoHora: texto, recadoAte, recadoPor: ator.nome });
  return { ok: true };
});
export const tirarRecado = quemEnvia(async function tirarRecado(banco, ator) {
  await mudar(banco, ator, { recadoHora: "", recadoAte: null, recadoPor: "" });
  return { ok: true };
});
export const recadoAgora = (casa, agora) => (casa.recadoAte > agora ? { texto: casa.recadoHora, por: casa.recadoPor, ate: ate(noFuso(casa.recadoAte, casa.fuso).min || 1440) } : null);
