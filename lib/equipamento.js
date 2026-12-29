// Equipamento de cada exercício (spec 9), a partir do nome. Mesmas pistas do protótipo.
import { chaveBusca } from "./treino.js";

export const EQUIP = {
  barra: ['Barra', '<path d="M1.5 12h21"/><path d="M5 6h3v12H5zM16 6h3v12h-3z" fill="currentColor"/>'],
  halter: ['Halter', '<g transform="rotate(-45 12 12)"><path d="M8 12h8"/><path d="M3 8h4.5v8H3zM16.500 8H21v8h-4.500z" fill="currentColor"/></g>'],
  kettlebell: ['Kettlebell', '<path d="M8.4 10.2 7.2 6.1C6.8 4.5 7.8 3.2 9.4 3.2h5.2c1.6 0 2.6 1.3 2.2 2.9l-1.2 4.1"/><path d="M12 9.4a6.1 6.1 0 0 0-4.4 10.3c.4.5 1 .8 1.7.8h5.4c.7 0 1.3-.3 1.7-.8A6.1 6.1 0 0 0 12 9.4z" fill="currentColor"/>'],
  polia: ['Polia ou máquina', '<path d="M4 21V3.500h13"/><circle cx="17" cy="5.5" r="2"/><path d="M17 7.500V14M13 14h8"/><path d="M2.500 15h6v6h-6z" fill="currentColor"/>'],
  corda: ['Corda', '<path d="M5.500 9c0 15 13 15 13 0"/><path d="M5.500 3v6M18.500 3v6" stroke-width="4"/>'],
  elastico: ['Elástico', '<ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-25 12 12)"/>'],
  corpo: ['Peso do corpo', '<circle cx="12" cy="4.5" r="2.300" fill="currentColor"/><path d="M5 10l7-1 7 1M12 9v6M12 15l-4 6.500M12 15l4 6.5"/>'],
  cardio: ['Cardio', '<path d="M2 13h4.500l2.500-7 4.500 13 3-8.500 1.300 2.500H22"/>'],
  outro: ['Outro equipamento', '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.8" stroke-width="1.6"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>']
};
// Primeiro o equipamento escrito no nome; depois os exercícios em que ele é conhecido.
const PISTAS = [
  ['corpo', /sem carga|barra fixa|paralela|pull.?up/], ['kettlebell', /kettlebell|\bkb\b/], ['halter', /halter|dumbbell/],
  ['polia', /polia|\bcabo\b|maquina|smith|triangulo|(?:triceps|puxador).*corda/], ['elastico', /elastico|band\b/], ['corda', /corda/], ['barra', /barra/],
  ['cardio', /esteira|bike|bicicleta|eliptico|corrida|correr|remo\b|ski/], ['polia', /leg press|cadeira|mesa flexora|puxada|face pull|cross.?over/],
  ['halter', /martelo|elevacao lateral/], ['barra', /thruster|deadlift|levantamento terra|snatch|clean|supino|agachamento frontal/],
  ['corpo', /burpee|prancha|abdominal|flexao|air squat|box jump|polichinelo|mobilidade|alongamento/]
];

// EQP-01, 03 e 04
export function adivinha(nome) {
  const t = chaveBusca(nome);
  return PISTAS.find(([, p]) => p.test(t))?.[0] ?? (t.trim() ? "outro" : "");
}
// EQP-05: `eq` é a escolha à mão, e vazio é sem ícone. Ausente, vale o nome.
export const equipamento = (e) => e.eq ?? adivinha(e.nome);
export const nomeEquip = (k) => EQUIP[k]?.[0] ?? "Sem ícone";

// O que a TV desenha, com o ícone já decidido. Envio antigo também ganha ícone.
export const comIcones = (blocos) => blocos.map((b) => ({ ...b, exercicios: b.exercicios.map((e) => ({ nome: e.nome, prescricao: e.prescricao, ic: equipamento(e) })) }));

// ---- Separe para a aula ----
// Um, vários e sem número.
export const SEPARA = {
  barra: ["barra", "barras", "barras"], halter: ["par de halteres", "pares de halteres", "halteres"], kettlebell: ["kettlebell", "kettlebells", "kettlebells"],
  corda: ["corda", "cordas", "cordas"], elastico: ["elástico", "elásticos", "elásticos"],
};
export const ALUNOS_MAX = 40;
export const QUANTOS_MAX = 99;
export const TEM_MAX = 999;

const usam = (blocos, k) => [...new Set(blocos.flatMap((b) => b.exercicios).filter((e) => equipamento(e) === k).map((e) => e.nome.trim()))];
// EQP-08: um por aluno. Em Estações a turma se divide; entre blocos vale a maior quantidade.
export const calcula = (blocos, k, alunos) => Math.max(0, ...blocos.map((b) => {
  const n = b.exercicios.filter((e) => equipamento(e) === k).length;
  return !n ? 0 : b.formato === "Estações" ? Math.min(alunos, n * Math.ceil(alunos / b.exercicios.length)) : alunos;
}));

const maiuscula = (t) => t[0].toUpperCase() + t.slice(1);
// EQP-13. Sem número de alunos, só avisa do que a academia não tem.
function falta(tem, n, alunos) {
  if (tem === undefined || (alunos ? n <= tem : tem > 0)) return null;
  return tem === 0 ? "A academia não tem" : `A academia tem ${tem}, ${n - tem === 1 ? "falta" : "faltam"} ${n - tem}`;
}
// `alunos` 0 é sem quantidade; `ajustes` são as quantidades mudadas à mão (EQP-09); `tem` é o cadastro (EQP-12).
export function separar(blocos, { alunos = 0, ajustes = {}, tem = {} } = {}) {
  const itens = Object.keys(SEPARA).map((k) => ({ k, exercicios: usam(blocos, k) })).filter((i) => i.exercicios.length).map((i) => {
    const n = alunos ? ajustes[i.k] ?? calcula(blocos, i.k, alunos) : 0;
    const nome = SEPARA[i.k][!alunos ? 2 : n === 1 ? 0 : 1];
    return { ...i, n, nome: maiuscula(nome), texto: alunos ? `${n} ${nome}` : nome, falta: alunos && !n ? null : falta(tem?.[i.k], n, alunos) };
  });
  return { itens, livres: [...usam(blocos, "polia"), ...usam(blocos, "cardio")], duvida: usam(blocos, "outro") }; // EQP-10
}
// EQP-11
export const resumoSepare = (itens, alunos) => itens.filter((i) => !alunos || i.n).map((i) => i.texto).join(", ");

// Cadastro: só números inteiros de 0 a 999; vazio fica de fora.
export function limparTem(dados) {
  const tem = {};
  for (const k of Object.keys(SEPARA)) {
    const v = dados?.[k];
    if (v === undefined || v === null || v === "") continue;
    if (!Number.isInteger(v) || v < 0 || v > TEM_MAX) return null;
    tem[k] = v;
  }
  return tem;
}
