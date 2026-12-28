export const PAPEL = { PROFESSOR: "Professor", GESTAO: "Gestão" };
export const iniciais = (nome) => {
  const p = nome.split(" ");
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p.at(-1)[0] : "")).toUpperCase();
};
