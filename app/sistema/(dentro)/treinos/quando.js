const FUSO = { timeZone: "America/Sao_Paulo" };

// TRE-17
export function quandoMudou(nome, em, agora = new Date()) {
  const dia = (d) => d.toLocaleDateString("pt-BR", FUSO);
  const hora = em.toLocaleTimeString("pt-BR", { ...FUSO, hour: "2-digit", minute: "2-digit" });
  return `${nome} mudou ${dia(em) === dia(agora) ? "hoje" : `em ${dia(em)}`} às ${hora}`;
}
