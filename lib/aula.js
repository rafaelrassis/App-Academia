// A conta do tempo da aula, igual no servidor e no celular. public/sistema/tv.js repete em ES5.
export const CONTAGENS = [0, 5, 10]; // AUL-03
export const AVISAR_EM = 30 * 60_000, ENCERRAR_EM = 3 * 60 * 60_000; // AUL-22

export const MOTIVO_AULA = (quem) => `Aula em andamento, com ${quem.split(" ")[0]}`;
export const viva = (aula, agora) => !!aula && !aula.encerradaEm && agora - aula.toqueEm < ENCERRAR_EM;
const ms = (d) => (d ? d.getTime() : null);

// O que muda durante a aula, em milissegundos do relógio do servidor.
export const aulaParaTela = (a) => ({
  versao: a.versao, umPorVez: a.umPorVez, bloco: a.bloco, exercicio: a.exercicio,
  comecaEm: ms(a.comecaEm), desde: ms(a.desde), pausadaEm: ms(a.pausadaEm), descansoAte: ms(a.descansoAte),
});

// Segundos para mostrar. `falta` é a contagem inicial; 0 depois que a aula começa.
export function tempos(e, minutos, agora) {
  const t = e.pausadaEm ?? agora;
  const falta = Math.max(0, Math.ceil((e.comecaEm - agora) / 1000));
  const corrido = Math.max(0, t - e.desde);
  const resta = minutos ? Math.max(0, minutos * 60_000 - corrido) : null;
  return {
    falta, pausada: !!e.pausadaEm, acabou: resta === 0,
    tempo: resta === null ? Math.floor(corrido / 1000) : Math.ceil(resta / 1000),
    descanso: e.descansoAte ? Math.max(0, Math.ceil((e.descansoAte - t) / 1000)) : 0,
  };
}
export const relogio = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
