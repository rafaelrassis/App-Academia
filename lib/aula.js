import { ritmo } from "./treino.js";

// A conta do tempo da aula, igual no servidor e no celular. public/sistema/tv.js repete em ES5.
export const CONTAGENS = [0, 5, 10]; // AUL-03
export const ENCERRAR_EM = 3 * 60 * 60_000; // AUL-22
export const AVISOS = [10, 15, 20, 30, 45, 60, 0]; // minutos sem toque até o aviso; 0 é nunca (AUL-38)
export const minutos = (n) => (n === 60 ? "1 hora" : `${n} minutos`);

export const MODOS = [["bloco", "Bloco inteiro"], ["grande", "Relógio grande"], ["exercicio", "Um exercício"]]; // AUL-11, 12 e 27
export const modoDe = (e) => (e.umPorVez ? "exercicio" : e.grande ? "grande" : "bloco");
export const comModo = (m) => ({ umPorVez: m === "exercicio", grande: m === "grande" });
export const MOTIVO_AULA = (quem) => `Aula em andamento, com ${quem.split(" ")[0]}`;
export const viva = (aula, agora) => !!aula && !aula.encerradaEm && agora - aula.toqueEm < ENCERRAR_EM;
const ms = (d) => (d ? d.getTime() : null);

// O que muda durante a aula, em milissegundos do relógio do servidor.
export const aulaParaTela = (a) => ({
  versao: a.versao, umPorVez: a.umPorVez, grande: a.grande, auto: a.auto, bloco: a.bloco, exercicio: a.exercicio,
  comecaEm: ms(a.comecaEm), desde: ms(a.desde), pausadaEm: ms(a.pausadaEm), descansoAte: ms(a.descansoAte),
});

// AUL-33: o tempo do bloco acabou há 10 segundos e a aula avança sozinha. Celular, TV e servidor chegam ao mesmo ponto sem se falar.
export const PASSAGEM = 10_000;
const fimDe = (e, blocos) => (e.auto && blocos[e.bloco]?.minutos && e.bloco < blocos.length - 1 ? e.desde + blocos[e.bloco].minutos * 60_000 : null);
export function avancada(e, blocos, agora) {
  const t = e.pausadaEm ?? agora;
  for (let fim = fimDe(e, blocos); fim !== null && t >= fim + PASSAGEM; fim = fimDe(e, blocos)) e = { ...e, bloco: e.bloco + 1, exercicio: 0, desde: fim + PASSAGEM, descansoAte: null };
  return e;
}
// Os 10 segundos entre um bloco e outro, ou null. `e` já avançada.
export function passagem(e, blocos, agora) {
  const fim = fimDe(e, blocos), t = e.pausadaEm ?? agora;
  return fim !== null && t >= fim ? { resta: Math.ceil((fim + PASSAGEM - t) / 1000), nome: blocos[e.bloco + 1].nome } : null;
}

// Segundos para mostrar. `falta` é a contagem inicial; 0 depois que a aula começa.
export function tempos(e, bloco, agora) {
  const { minutos } = bloco;
  const t = e.pausadaEm ?? agora;
  const falta = Math.max(0, Math.ceil((e.comecaEm - agora) / 1000));
  const corrido = Math.max(0, t - e.desde);
  const resta = minutos ? Math.max(0, minutos * 60_000 - corrido) : null;
  return {
    falta, pausada: !!e.pausadaEm, acabou: resta === 0,
    tempo: resta === null ? Math.floor(corrido / 1000) : Math.ceil(resta / 1000),
    descanso: e.descansoAte ? Math.max(0, Math.ceil((e.descansoAte - t) / 1000)) : 0,
    inter: resta === 0 ? null : intervalo(bloco, corrido),
  };
}
// AUL-24, 25 e 32: EMOM e Tabata contam força e descanso. `corrido` em ms; `ate`, segundos até a próxima largada.
export function intervalo(bloco, corrido) {
  const r = ritmo(bloco);
  if (!r) return null;
  const [forca, folga] = r, volta = (forca + folga) * 1000, n = Math.floor(corrido / volta), dentro = corrido - n * volta, pausa = folga > 0 && dentro >= forca * 1000;
  const total = bloco.minutos ? Math.ceil((bloco.minutos * 60_000) / volta) : 0, nome = bloco.formato === "EMOM" ? "minuto" : "série";
  return {
    volta: n, passo: folga ? n * 2 + (pausa ? 1 : 0) : n, resta: Math.ceil(((pausa || !folga ? volta : forca * 1000) - dentro) / 1000), ate: Math.ceil((volta - dentro) / 1000),
    descanso: pausa, folga: folga > 0, ultima: total > 0 && n + 1 >= total,
    texto: `${folga ? `${pausa ? "Descanso" : "Força"}, ${nome}` : "Minuto"} ${n + 1}${total ? ` de ${total}` : ""}`,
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
  return exercicios.map((_, i) => !!m && m.minutos[i] === (inter.volta % m.total) + 1);
};
// AUL-29 e 34: no descanso ou nos segundos finais do minuto (`antes`), o que vem no próximo. "" fora disso, no último minuto do bloco ou com `antes` em 0.
export function aSeguir(formato, exercicios, inter, antes = 10) {
  const m = formato === "EMOM" && inter && antes > 0 && (inter.descanso || inter.ate <= antes) && !inter.ultima ? minutosDe(exercicios) : null;
  if (!m) return "";
  return exercicios.filter((_, i) => m.minutos[i] === ((inter.volta + 1) % m.total) + 1)
    .map((x) => [x.nome.replace(/^min(?:uto)?\.?\s*\d+[\s\-–:.)]*/i, "") || x.nome, x.prescricao].filter(Boolean).join(" ")).join(" + ");
}
export const relogio = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
