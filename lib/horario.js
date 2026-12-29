// Horários da programação: minutos do dia (0 a 1440) no fuso da academia (PRO-11).
export const DIAS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
const DIA = 24 * 60;

function local(d, fuso) {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: fuso, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
  }).formatToParts(d);
  const p = Object.fromEntries(partes.map((x) => [x.type, Number(x.value)]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}

// Data, dia da semana (0 é segunda) e minuto neste instante.
export function noFuso(agora, fuso) {
  const d = new Date(local(agora, fuso));
  return { data: d.toISOString().slice(0, 10), dia: (d.getUTCDay() + 6) % 7, min: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

// Quantos ms somar ao UTC para ter a hora da academia.
export const deslocamento = (agora, fuso) => local(agora, fuso) - Math.floor(agora / 1000) * 1000;

// O instante em que o relógio da academia marca esse minuto.
export function instante(data, min, fuso) {
  const alvo = Date.parse(`${data}T00:00:00Z`) + min * 60_000;
  const diferenca = (d) => local(d, fuso) - d.getTime();
  // A diferença para o UTC pode mudar no caminho (horário de verão).
  const perto = new Date(alvo - diferenca(new Date(alvo)));
  return new Date(alvo - diferenca(perto));
}

export const texto = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
export const faixa = (h) => `${texto(h.ini)} às ${texto(h.fim)}`;
export const diaDaData = (data) => (new Date(`${data}T00:00:00Z`).getUTCDay() + 6) % 7;
export const dataCurta = (data) => `${DIAS[diaDaData(data)]}, ${data.slice(8)}/${data.slice(5, 7)}`;
export const ehData = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v);

// "HH:MM" em minutos. No fim, 00:00 é a meia-noite que encerra o dia.
export function minutos(v, ehFim = false) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(typeof v === "string" ? v : "");
  if (!m) return null;
  const n = Number(m[1]) * 60 + Number(m[2]);
  return ehFim && n === 0 ? DIA : n;
}

export const bate = (a, b) => a.ini < b.fim && b.ini < a.fim;

// O que vale no dia, em ordem: os da data e o que sobra dos da semana (PRO-14). `inteiro` guarda o horário original.
export function doDia(horarios, { data, dia }) {
  const daData = horarios.filter((h) => h.data === data);
  let semana = horarios.filter((h) => h.data === null && h.dia === dia).map((h) => ({ ...h, inteiro: h }));
  for (const d of daData) {
    semana = semana.flatMap((h) => (bate(h, d) ? [{ ...h, fim: d.ini }, { ...h, ini: d.fim }].filter((x) => x.ini < x.fim) : [h]));
  }
  return [...daData.map((h) => ({ ...h, inteiro: h })), ...semana].sort((a, b) => a.ini - b.ini);
}

export const valendo = (doDiaTodo, min) => doDiaTodo.find((h) => h.ini <= min && min < h.fim); // PRO-05
// O próximo início ou fim depois de agora, ou a meia-noite (ENV-07).
export const proximaTroca = (doDiaTodo, min) => Math.min(DIA, ...doDiaTodo.flatMap((h) => [h.ini, h.fim]).filter((x) => x > min));
export const ate = (min) => (min >= DIA ? "até o fim do dia" : `até ${texto(min)}`);

// PRO-15. `semana`: sete dias a partir de segunda, { ini, fim } ou null. Sem semana definida, está sempre aberta.
export const aberta = (semana, { dia, min }) => !semana || (!!semana[dia] && semana[dia].ini <= min && min < semana[dia].fim);
export function quandoAbre(semana, { dia, min }) {
  for (let i = 0; i <= 7; i++) {
    const h = semana[(dia + i) % 7];
    if (!h || (i === 0 && h.ini <= min)) continue;
    return `Abre ${i === 0 ? "hoje" : i === 1 ? "amanhã" : DIAS[(dia + i) % 7].toLowerCase()} às ${texto(h.ini)}`;
  }
  return "";
}
