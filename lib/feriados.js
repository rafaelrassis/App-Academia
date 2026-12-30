// Feriados nacionais e os pontos facultativos em que muita academia fecha (CAL-12). Os da cidade e do estado, a gestão marca à mão.
const FIXOS = [["01-01", "Ano-Novo"], ["04-21", "Tiradentes"], ["05-01", "Dia do Trabalho"], ["09-07", "Independência"], ["10-12", "Nossa Senhora Aparecida"], ["11-02", "Finados"], ["11-15", "Proclamação da República"], ["11-20", "Consciência Negra"], ["12-25", "Natal"]];
const DA_PASCOA = [[-48, "Carnaval", true], [-47, "Carnaval", true], [-2, "Sexta-feira Santa"], [60, "Corpus Christi", true]];

// Meeus, calendário gregoriano.
function pascoa(ano) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - d - g + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return Date.UTC(ano, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
}
export function feriadosDe(ano) {
  const p = pascoa(ano), dia = (n) => new Date(p + n * 86_400_000).toISOString().slice(0, 10);
  return [...FIXOS.map(([d, nome]) => ({ data: `${ano}-${d}`, nome })), ...DA_PASCOA.map(([n, nome, facultativo]) => ({ data: dia(n), nome, ...(facultativo && { facultativo }) }))].sort((a, b) => a.data.localeCompare(b.data));
}
export function feriadosEntre(de, ate) {
  const l = [];
  for (let ano = Number(de.slice(0, 4)); ano <= Number(ate.slice(0, 4)); ano++) l.push(...feriadosDe(ano));
  return l.filter((f) => f.data >= de && f.data <= ate);
}
