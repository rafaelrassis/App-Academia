// Quadro da semana de box: um dia por coluna, título do bloco em letra maior e, embaixo, o formato e os exercícios (PDF-28 a 31).
import { sugestoes } from "./exercicios.js";
import { chaveBusca } from "./treino.js";

// "nome ⇥⇥ formato ⇥⇥ minutos" é um bloco; "nome ⇥ prescrição", um exercício.
const BLOCO = " ⇥⇥ ", ITEM = " ⇥ ";
export const temQuadro = (linhas) => linhas.some((l) => l.includes(BLOCO.trim()));

// Letra espaçada: "0 5 / 0 1 / 2 0 2 7" é "05/01/2027".
export const semEspacejo = (t) => (t.length >= 9 && /^(\S\s+)+\S$/.test(t.trim()) ? t.replace(/\s+/g, "") : t);

// O PDF às vezes parte a palavra ("ROP E"). Só junta quando a palavra inteira é conhecida.
const PALAVRAS = new Set(sugestoes([]).flatMap((x) => chaveBusca(x).split(/[^\p{L}]+/u)));
for (const p of "abmat abs air back ball bar bear bike box burpee butterfly cal carry clean crunch deadlift devil dip double down farm front hang hold jerk jump kettlebell knee leg lift lunge metabolic gymnastic muscle over plank press pull push raise rope round row run russian shoulder shuttle single sit skill skipping snatch squat start step strength sumo swing thruster thrust toes training twist up walk wall warm work workout".split(" ")) PALAVRAS.add(p);
const conhecida = (p) => { const c = chaveBusca(p); return PALAVRAS.has(c) || PALAVRAS.has(c.replace(/(e?s)$/, "")) || PALAVRAS.has(c.replace(/s$/, "")); };
export function colarPalavras(t) {
  const l = [];
  for (const p of t.replace(/^(\d) (\d{2,3}\/)/, "$1$2").replace(/\b([CT]2) (B)\b/gi, "$1$2").replace(/ ([.,])(?=\s|$)/g, "$1").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").split(" ")) {
    const antes = l.at(-1);
    if (antes && /^\p{L}+$/u.test(antes) && /^\p{L}+$/u.test(p) && (antes.length === 1 || p.length === 1) && conhecida(antes + p)) l[l.length - 1] = antes + p; else l.push(p);
  }
  return l.join(" ");
}

const MIN = /^(.*?\p{L}.*?)[\s:–—(-]*?(\d{1,3})\s*(?:min(?:utos?)?|['’])\.?\s*\)?$/iu;
const COMECO = /^(warm|aquec|start|wod|skill|strength|for[cç]a|cool|metcon|finali|workout)/i;
const ESQUEMA = /^\d+(\s*[-–,/]\s*\d+)+[\s\-–,.…]*(partner|dupla)?$/i;
const FORMATO = [[/^amrap\b/i, "AMRAP"], [/^emo[mn]\b/i, "EMOM"], [/^tabata\b/i, "Tabata"], [/^(for time|por tempo|time cap)\b/i, "For time"], [/^\d+\s*(ro?u?nds?|rodadas?|voltas?)\b/i, "Rounds"]];
const formatoDe = (t) => FORMATO.find(([re]) => re.test(t))?.[1];
const ehRotulo = (t) => (!!formatoDe(t) && t.length < 45) || (LIGA.test(t) && t.length < 45) || ESQUEMA.test(t) || /^(ladder|escada|partner|em dupla|time cap)\b/i.test(t);
const semFormato = (t) => t.replace(/^(amrap|emo[mn]|tabata(?!\s*\d)|for time|por tempo|time cap)\b[\s\-–:.]*/i, "").replace(/[\s\-–:]+$/, "");
// "40 on 20 off", com ou sem aspas: segundos de força e descanso (PDF-35).
const LIGA = /(\d{1,3})\s*(?:s|seg|["”'’]{1,2})?\s*(?:on|for[cç]a|work)\b\s*[-–/xe]?\s*(\d{1,3})\s*(?:s|seg|["”'’]{1,2})?\s*(?:off|descanso|rest)\b/i;
const aberto = (t) => /^(ladder|escada)\b|(\.{2,}|…)$/i.test(t); // escada sem fim: até o tempo acabar
const numerado = (t) => /^(\d+\s*(ro?u?nds?|rodadas?|voltas?)|tabata\s*\d+)[\s\-–:.]*$/i.test(t);

// A quantidade vem antes do nome: "12 REMADA", "250 M CORRIDA", "MIN 1 - 8 SALTOS", "CORDA (x5)".
export function exercicio(t) {
  const [, minuto = "", resto] = t.match(/^((?:min(?:uto)?\.?)\s*\d+\s*[-–:]\s*)?(.*)$/i);
  const antes = resto.match(/^(\d[\d.,/]*(?:\s*(?:m\.?|km|mts?\.?|metros|miles?|milhas?|cal\.?|kg|reps?|seg|s|min|['’"”]))?)\s+(\p{L}.*)$/iu) ?? resto.match(/^(\d+\s*['’"”])\s*(\p{L}.*)$/u);
  if (antes) return [minuto + antes[2], antes[1]];
  const fim = resto.match(/^(.*\p{L}.*?)\s*\(\s*([x×]\s*\d+)\s*\)$/iu);
  return fim ? [minuto + fim[1], fim[2]] : [t, ""];
}

function montar(titulo, linhas) {
  const [, nome = titulo, min = ""] = titulo.match(MIN) ?? [];
  // "X" sozinho liga a linha de cima à de baixo.
  const l = [];
  for (const t of linhas) if (/^[x×]$/i.test(l.at(-1)?.slice(-1) ?? "") && / [x×]$/i.test(l.at(-1))) l[l.length - 1] += ` ${t}`; else if (/^[x×]$/i.test(t) && l.length) l[l.length - 1] += ` ${t}`; else l.push(t);
  // Rótulo antes do primeiro exercício diz o formato do bloco. Se ele se repete no meio, separa partes e vira linha.
  const primeiro = l.findIndex((t) => !ehRotulo(t)), alto = primeiro < 0 ? l : l.slice(0, primeiro), resto = primeiro < 0 ? [] : l.slice(primeiro);
  const partes = resto.some(numerado);
  const rotulos = alto.filter((t) => !(partes && numerado(t))), itens = [...alto.filter((t) => partes && numerado(t)), ...resto];
  const limpo = nome.replace(/[\s:–—(-]+$/, "").trim();
  const formato = rotulos.map(formatoDe).find(Boolean) ?? (rotulos.some(aberto) ? "AMRAP" : rotulos.some((t) => ESQUEMA.test(t)) ? "For time" : /^(strength|skill|for[cç]a|t[eé]cnica|gymnastic)/i.test(limpo) ? "Séries" : "Tempo livre");
  // No EMOM, só quando fecha o minuto. Sem formato escrito, é um Tabata com esses tempos.
  const [, on, off] = rotulos.join(" ").match(LIGA) ?? [], tempos = on && (formato === "EMOM" ? Number(on) + Number(off) === 60 : ["Tabata", "Tempo livre"].includes(formato)) ? `${on}/${off}` : "";
  const extra = rotulos.map((t) => semFormato(tempos ? t.replace(LIGA, "") : t).replace(/(\d)\s*[-–]\s*(?=[\d.…])/g, "$1-")).filter(Boolean);
  return [
    [[limpo, ...extra].join(" · "), tempos && formato === "Tempo livre" ? "Tabata" : formato, min, ...(tempos ? [tempos] : [])].join(BLOCO).trim(),
    // Bloco só com título e tempo fica, com o título de exercício: o relógio da aula precisa dele.
    ...(itens.length ? itens : [limpo]).map((t) => (ehRotulo(t) ? [t, ""] : exercicio(t)).join(ITEM).trim()),
  ];
}

const soMin = /^[-–(\s]*(\d{1,3}\s*)?min(utos?)?\.?\)?$/i;

// O tamanho da letra dos títulos, ou null se as colunas não são um quadro desses.
export function letraDoTitulo(colunas) {
  const linhas = colunas.flat();
  const maior = Math.max(0, ...linhas.map((l) => l.h)), topo = linhas.filter((l) => l.h > maior - 0.4);
  const bons = topo.filter((l) => MIN.test(l.str) || COMECO.test(l.str) || soMin.test(l.str));
  return topo.length >= 3 && topo.length < linhas.length && bons.length >= topo.length * 0.6 && topo.some((l) => MIN.test(l.str)) ? maior - 0.4 : null;
}

// linhas: { str, h, segue } de uma coluna, de cima para baixo. `segue`: o texto continua na linha de baixo.
export function lerColuna(linhas, letra) {
  const l = [];
  for (const { str, h, segue } of linhas) {
    const t = colarPalavras(str), titulo = h > letra, antes = l.at(-1);
    const quebrou = antes && (titulo ? antes.titulo && !MIN.test(antes.t) && (soMin.test(t) || antes.segue) : !antes.titulo && (antes.segue || (antes.t.match(/\(/g) ?? []).length > (antes.t.match(/\)/g) ?? []).length));
    if (quebrou) { antes.t += ` ${t}`; antes.segue = segue; } else l.push({ t, titulo, segue });
  }
  const saida = [];
  let atual = null;
  const fecha = () => { if (atual) saida.push(...montar(atual.t, atual.linhas)); };
  for (const x of l) {
    if (x.titulo) { fecha(); atual = { t: x.t, linhas: [] }; } else if (atual) atual.linhas.push(x.t); else saida.push(x.t);
  }
  fecha();
  return saida;
}

// As linhas marcadas de um dia viram blocos.
export function blocosDoQuadro(linhas) {
  const blocos = [];
  for (const l of linhas) {
    const p = l.split(/\s*⇥+\s*/);
    if (l.includes(BLOCO.trim())) blocos.push({ nome: p[0], formato: p[1], minutos: Number(p[2]) || 0, tempos: p[3]?.split("/").map(Number), itens: [] });
    else if (l.includes(ITEM.trim())) blocos.at(-1)?.itens.push({ nome: p[0], prescricao: p[1] ?? "" });
  }
  return blocos;
}
