const FUSO = { timeZone: "America/Sao_Paulo" };

export function quando(em, agora = new Date()) {
  const dia = (d) => d.toLocaleDateString("pt-BR", FUSO);
  const hora = em.toLocaleTimeString("pt-BR", { ...FUSO, hour: "2-digit", minute: "2-digit" });
  return `${dia(em) === dia(agora) ? "hoje" : `em ${dia(em)}`} às ${hora}`;
}

// TRE-17
export const quandoMudou = (nome, em, agora) => `${nome} mudou ${quando(em, agora)}`;
