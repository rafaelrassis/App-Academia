export const vezes = (n) => (n === 1 ? "1 vez" : `${n.toLocaleString("pt-BR")} vezes`);
export const tempo = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`);
export const naTela = (s) => (s < 60 ? `${s} s` : tempo(Math.round(s / 60)));
export const emDias = (n) => (n === 1 ? "1 dia" : `${n} dias`);
