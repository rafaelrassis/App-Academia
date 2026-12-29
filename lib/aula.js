// A conta do tempo da aula, igual no servidor e no celular. public/sistema/tv.js repete em ES5.
export const CONTAGENS = [0, 5, 10]; // AUL-03
export const AVISAR_EM = 30 * 60_000, ENCERRAR_EM = 3 * 60 * 60_000; // AUL-22

export const MODOS = [["bloco", "Bloco inteiro"], ["grande", "Relógio grande"], ["exercicio", "Um exercício"]]; // AUL-11, 12 e 27
export const modoDe = (e) => (e.umPorVez ? "exercicio" : e.grande ? "grande" : "bloco");
export const comModo = (m) => ({ umPorVez: m === "exercicio", grande: m === "grande" });
export const MOTIVO_AULA = (quem) => `Aula em andamento, com ${quem.split(" ")[0]}`;
export const viva = (aula, agora) => !!aula && !aula.encerradaEm && agora - aula.toqueEm < ENCERRAR_EM;
const ms = (d) => (d ? d.getTime() : null);

// O que muda durante a aula, em milissegundos do relógio do servidor.
export const aulaParaTela = (a) => ({
  versao: a.versao, umPorVez: a.umPorVez, grande: a.grande, bloco: a.bloco, exercicio: a.exercicio,
  comecaEm: ms(a.comecaEm), desde: ms(a.desde), pausadaEm: ms(a.pausadaEm), descansoAte: ms(a.descansoAte),
});

// Segundos para mostrar. `falta` é a contagem inicial; 0 depois que a aula começa.
export function tempos(e, minutos, agora, formato) {
  const t = e.pausadaEm ?? agora;
  const falta = Math.max(0, Math.ceil((e.comecaEm - agora) / 1000));
  const corrido = Math.max(0, t - e.desde);
  const resta = minutos ? Math.max(0, minutos * 60_000 - corrido) : null;
  return {
    falta, pausada: !!e.pausadaEm, acabou: resta === 0,
    tempo: resta === null ? Math.floor(corrido / 1000) : Math.ceil(resta / 1000),
    descanso: e.descansoAte ? Math.max(0, Math.ceil((e.descansoAte - t) / 1000)) : 0,
    inter: resta === 0 ? null : intervalo(formato, minutos, corrido),
  };
}
// AUL-24 e 25: no EMOM, um minuto por vez; no Tabata, 20 s de força e 10 s de descanso. `corrido` em ms.
export function intervalo(formato, minutos, corrido) {
  const tabata = formato === "Tabata";
  if (!tabata && formato !== "EMOM") return null;
  const volta = tabata ? 30_000 : 60_000, n = Math.floor(corrido / volta), dentro = corrido - n * volta, pausa = tabata && dentro >= 20_000;
  const de = minutos ? ` de ${Math.round((minutos * 60_000) / volta)}` : "";
  return {
    passo: tabata ? n * 2 + (pausa ? 1 : 0) : n, resta: Math.ceil(((tabata && !pausa ? 20_000 : volta) - dentro) / 1000), descanso: pausa,
    texto: `${pausa ? "Descanso, série" : tabata ? "Força, série" : "Minuto"} ${n + 1}${de}`,
  };
}
// AUL-28: de que minuto é cada exercício ("MIN 2 - Prancha"). Sem número, segue o de cima. null se o bloco não numera.
export function minutosDe(exercicios) {
  let atual = 0, total = 0;
  const l = [];
  for (const { nome } of exercicios) {
    if (/^min(uto)?s?\b/i.test(nome)) {
      const n = /^min(?:uto)?\.?\s*(\d+)(?!\d|\s*(?:a|e|,|\/|&)\s*\d)/i.exec(nome);
      if (!n || !Number(n[1])) return null; // "MIN 1 a 3": melhor não destacar do que errar
      atual = Number(n[1]);
      total = Math.max(total, atual);
    }
    l.push(atual);
  }
  return total > 1 ? { minutos: l, total } : null;
}
export const noMinuto = (formato, exercicios, inter) => {
  const m = formato === "EMOM" && inter ? minutosDe(exercicios) : null;
  return exercicios.map((_, i) => !!m && m.minutos[i] === (inter.passo % m.total) + 1);
};
// AUL-29: nos 10 segundos finais do minuto, o que vem no próximo. "" fora disso e no último minuto do bloco.
export function aSeguir(formato, exercicios, inter, minutos) {
  const m = formato === "EMOM" && inter && inter.resta <= 10 && !(minutos && inter.passo + 1 >= minutos) ? minutosDe(exercicios) : null;
  if (!m) return "";
  return exercicios.filter((_, i) => m.minutos[i] === ((inter.passo + 1) % m.total) + 1)
    .map((x) => [x.nome.replace(/^min(?:uto)?\.?\s*\d+[\s\-–:.)]*/i, "") || x.nome, x.prescricao].filter(Boolean).join(" ")).join(" + ");
}
export const relogio = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
