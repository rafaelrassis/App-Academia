// Planilha Excel ou CSV (spec 10, PDF-25 a 27). Vira as mesmas linhas que um PDF daria; quem lê o treino é lib/pdf.js.
import { interpreta } from "./lepdf.js";
import { cabecalho, lerTabela, MARCA, semana } from "./meses.js";
import { chaveBusca } from "./treino.js";

const LIMITE = 100 * 1024 * 1024; // aberto: um arquivo pequeno pode esconder um enorme

const SINAIS = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const solta = (t) => t.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (tudo, h, d, n) => (n ? SINAIS[n] ?? tudo : String.fromCodePoint(Math.min(0x10ffff, h ? parseInt(h, 16) : Number(d)))));
const atributo = (tag, nome) => { const m = tag.match(new RegExp(`(?:^|\\s)${nome}\\s*=\\s*"([^"]*)"`)); return m ? solta(m[1]) : ""; };
const tags = (xml, nome) => [...xml.matchAll(new RegExp(`<(?:\\w+:)?${nome}\\b((?:[^>"]|"[^"]*")*?)(?:/>|>([\\s\\S]*?)</(?:\\w+:)?${nome}>)`, "g"))].map((m) => ({ tag: m[1], dentro: m[2] ?? "" }));
const escrito = (xml) => tags(xml.replace(/<(?:\w+:)?rPh\b[\s\S]*?<\/(?:\w+:)?rPh>/g, ""), "t").map((t) => solta(t.dentro)).join("");
const limpa = (v) => String(v ?? "").replace(/\s+/g, " ").trim();

const DATAS = new Set([14, 15, 16, 17, 22, 27, 28, 29, 30, 31, 34, 35, 36, 50, 51, 52, 53, 54, 55, 56, 57, 58]), HORAS = new Set([18, 19, 20, 21, 32, 33, 45, 46, 47]);
const dois = (n) => String(n).padStart(2, "0");
function comoData(n, base1904) {
  if (n < 1) { const s = Math.round(n * 86400); return `${Math.floor(s / 60)}:${dois(s % 60)}`; }
  const d = new Date(Date.UTC(1899, 11, 30) + (Math.floor(n) + (base1904 ? 1462 : 0)) * 86_400_000);
  return Number.isNaN(d.getTime()) ? String(n) : `${dois(d.getUTCDate())}/${dois(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}
const coluna = (ref) => { let n = 0; for (const c of ref.match(/^[A-Z]+/i)?.[0].toUpperCase() ?? "") n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };

// [{ nome, linhas: [[texto]] }]. Folha, linha e coluna escondidas ficam de fora.
async function abrirXlsx(dados) {
  const { unzipSync, strFromU8 } = await import("fflate");
  let total = 0;
  const zip = unzipSync(dados, { filter: (f) => { if (!/\.(xml|rels)$/i.test(f.name)) return false; total += f.originalSize; if (total > LIMITE) throw new Error("grande demais"); return true; } });
  const ler = (nome) => (zip[nome] ? strFromU8(zip[nome]) : "");
  const livro = ler("xl/workbook.xml");
  if (!livro) throw new Error("não é xlsx");
  const alvos = new Map(tags(ler("xl/_rels/workbook.xml.rels"), "Relationship").map((r) => [atributo(r.tag, "Id"), atributo(r.tag, "Target").replace(/^\/?(xl\/)?/, "xl/")]));
  const textos = tags(ler("xl/sharedStrings.xml"), "si").map((s) => escrito(s.dentro));
  const estilos = ler("xl/styles.xml"), proprios = new Map(tags(estilos, "numFmt").map((f) => [Number(atributo(f.tag, "numFmtId")), atributo(f.tag, "formatCode").replace(/"[^"]*"|\[[^\]]*\]|\\./g, "")]));
  const ehData = tags(tags(estilos, "cellXfs")[0]?.dentro ?? "", "xf").map((x) => { const id = Number(atributo(x.tag, "numFmtId")), f = proprios.get(id); return f === undefined ? DATAS.has(id) || HORAS.has(id) : /[dy]|h|m.*s/i.test(f) && !/^general$/i.test(f); });
  const base1904 = /date1904\s*=\s*"(1|true)"/.test(livro);
  return tags(livro, "sheet").filter((s) => !/hidden/i.test(atributo(s.tag, "state"))).map((s) => {
    const xml = ler(alvos.get(s.tag.match(/\s\w+:id\s*=\s*"([^"]*)"/)?.[1]) ?? ""), linhas = [];
    const some = tags(xml, "col").filter((c) => /1|true/.test(atributo(c.tag, "hidden"))).map((c) => [Number(atributo(c.tag, "min")) - 1, Number(atributo(c.tag, "max")) - 1]);
    for (const r of tags(xml, "row")) {
      if (/1|true/.test(atributo(r.tag, "hidden"))) continue;
      const l = [];
      for (const c of tags(r.dentro, "c")) {
        const ref = atributo(c.tag, "r"), n = ref ? coluna(ref) : l.length, tipo = atributo(c.tag, "t"), v = solta(tags(c.dentro, "v")[0]?.dentro ?? "");
        if (n < 0 || n > 200 || some.some(([a, b]) => n >= a && n <= b)) continue;
        l[n] = limpa(tipo === "s" ? textos[Number(v)] : tipo === "inlineStr" ? escrito(c.dentro) : tipo === "e" || tipo === "b" ? "" : tipo === "str" || tipo === "d" ? v : v === "" ? "" : ehData[Number(atributo(c.tag, "s") || 0)] ? comoData(Number(v), base1904) : String(Number(Number(v).toFixed(4))).replace(".", ","));
      }
      linhas.push(Array.from(l, (x) => x ?? ""));
    }
    return { nome: limpa(atributo(s.tag, "name")), linhas };
  });
}

// O Excel em português salva CSV com ponto e vírgula e acentos do Windows.
export function abrirCsv(dados) {
  let t;
  try { t = new TextDecoder("utf-8", { fatal: true }).decode(dados); } catch { t = new TextDecoder("windows-1252").decode(dados); }
  const amostra = t.split("\n").slice(0, 20).join("\n"), sep = [";", "\t", ","].map((s) => [s, amostra.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
  const linhas = [];
  let l = [], c = "", aspas = false;
  for (let i = 0; i < t.length; i++) {
    const x = t[i];
    if (aspas) { if (x !== '"') c += x; else if (t[i + 1] === '"') { c += x; i++; } else aspas = false; } else if (x === '"' && !c) aspas = true;
    else if (x === sep) { l.push(limpa(c)); c = ""; } else if (x === "\n") { l.push(limpa(c)); linhas.push(l); l = []; c = ""; } else c += x;
  }
  if (c || l.length) { l.push(limpa(c)); linhas.push(l); }
  return [{ nome: "", linhas }];
}

const N = "(?:n[ºo°.]*\\s*)?(?:de\\s+)?", FIM = "(?:\\s*\\(.*\\))?$";
const CAMPOS = [
  ["exercicio", /^(exercicios?|movimentos?|nome do exercicio)$/], ["prescricao", new RegExp(`^(prescricao|series?\\s*(x|e|/)\\s*(reps?|repeticoes)|volume)${FIM}`)],
  ["series", new RegExp(`^${N}(series?|sets?)${FIM}`)], ["reps", new RegExp(`^${N}(repeticoes|repeticao|reps?\\.?|tempo|reps?\\s*/\\s*tempo|repeticoes ou tempo)${FIM}`)], ["carga", new RegExp(`^(cargas?|pesos?|kg)${FIM}`)], ["descanso", new RegExp(`^(descanso|intervalo|pausa)${FIM}`)],
  ["dia", /^(data|dias?|dia da semana)$/], ["treino", /^(treino|ficha|divisao|nome do treino)$/], ["bloco", /^(blocos?|partes?|etapa|fase)$/], ["semana", /^semanas?$/],
];
const campo = (v) => CAMPOS.find(([, re]) => re.test(chaveBusca(v)))?.[0];
const numero = (v) => /^\d+([.,]\d+)?$/.test(v);
const ehBloco = (v) => interpreta(["Treino", v, "Teste 1 x 1"]).blocos[0]?.nome !== "Bloco 1";
// "8-12" digitado no Excel vira 8 de dezembro.
const semData = (v) => v.replace(/^(\d\d)\/(\d\d)\/\d{4}$/, (_, d, m) => `${Number(d)}-${Number(m)}`);

// O alto da tabela: a coluna do exercício e pelo menos uma de prescrição. Pode ter um grupo por dia, lado a lado.
function lerAlto(l) {
  const c = l.map((v) => (v ? campo(v) : undefined)), inicios = c.flatMap((x, i) => (x === "exercicio" ? [i] : []));
  if (!inicios.length || !c.some((x) => ["series", "reps", "prescricao", "carga"].includes(x))) return null;
  const comum = {}, grupos = inicios.map((de, k) => {
    const ate = inicios[k + 1] ?? l.length, g = { de, ate, exercicio: de };
    for (let i = de + 1; i < ate; i++) if (c[i] && g[c[i]] === undefined) g[c[i]] = i;
    return g;
  });
  for (let i = 0; i < inicios[0]; i++) if (c[i] && comum[c[i]] === undefined) comum[c[i]] = i;
  return { comum, grupos };
}

function linhasDaFolha(linhas, hoje) {
  const cheias = linhas.filter((l) => l.some(Boolean)), altos = cheias.map(lerAlto);
  const junta = (l) => l.filter(Boolean).join(" ");
  if (!altos.some(Boolean)) {
    // Um dia por coluna, sem o alto de exercício: a mesma leitura das tabelas do PDF (PDF-16).
    const itens = cheias.flatMap((l, y) => l.flatMap((str, x) => (str ? [{ str, x: x * 1000, y: -y * 20, w: 500, h: 10 }] : [])));
    return lerTabela(itens, hoje) ?? cheias.map(junta);
  }
  const saida = [];
  for (let i = 0; i < cheias.length; i++) {
    const alto = altos[i];
    if (!alto) { if (!(altos[i + 1]?.grupos.length > 1)) saida.push(junta(cheias[i])); continue; }
    let fim = i + 1;
    while (fim < cheias.length && !altos[fim] && !(altos[fim + 1]?.grupos.length > 1)) fim++;
    const { comum, grupos } = alto, acima = grupos.length > 1 && i ? cheias[i - 1] : null;
    for (const g of grupos) {
      const titulo = acima?.slice(g.de, g.ate).find(Boolean);
      if (titulo) saida.push(titulo);
      const v = (l, k) => l[g[k] ?? comum[k]] ?? "", antes = {};
      for (const l of cheias.slice(i + 1, fim)) {
        // Uma célula só, fora das colunas conhecidas: um título no meio da tabela.
        if (grupos.length === 1 && l.filter(Boolean).length === 1 && !["exercicio", "dia", "semana", "treino", "bloco"].some((k) => v(l, k))) { saida.push(junta(l)); continue; }
        const mudou = (k) => { const x = v(l, k); if (!x || x === antes[k]) return ""; antes[k] = x; return x; };
        const s = mudou("semana"), novoDia = mudou("dia"), novoTreino = mudou("treino");
        if (s) saida.push(numero(s) ? `Semana ${s}` : s);
        if (s && !novoDia && antes.dia) saida.push(antes.dia);
        if (novoDia) { saida.push(`${numero(novoDia) ? `Dia ${novoDia}` : novoDia}${antes.treino ? ` - ${antes.treino}` : ""}`); antes.bloco = ""; }
        else if (novoTreino && !antes.dia) { antes.conta = (antes.conta ?? 0) + 1; antes.bloco = ""; saida.push(cabecalho(novoTreino, hoje) ? novoTreino : /^[a-h]$|^\d{1,3}$/i.test(novoTreino) ? `Treino ${novoTreino}` : `Dia ${antes.conta}: ${novoTreino}`); }
        const bloco = mudou("bloco"), nome = v(l, "exercicio");
        if (bloco) saida.push(ehBloco(bloco) ? bloco : `Bloco ${bloco}`);
        if (!nome) continue;
        const [series, reps, carga, descanso] = ["series", "reps", "carga", "descanso"].map((k) => v(l, k)), r = semData(reps), se = semData(series);
        const presc = [v(l, "prescricao"), se && r ? `${se} x ${r}` : se ? (numero(se) ? `${se} séries` : se) : r && (numero(r) ? `${r} reps` : r), numero(carga) ? `${carga} kg` : carga, numero(descanso) ? `${descanso}s` : descanso].filter(Boolean).join(" · ");
        // Sem prescrição, pode ser o nome de um bloco ou de um dia na coluna do exercício.
        saida.push(!presc && (cabecalho(nome, hoje) || semana(nome, hoje) || ehBloco(nome)) ? nome : `${nome}${MARCA}${presc}`);
      }
    }
    i = fim - 1;
  }
  return saida;
}

const MES = /^(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/;
export async function lerPlanilha(dados, { csv = false, hoje }) {
  const folhas = (csv ? abrirCsv(dados) : await abrirXlsx(dados)).map((f) => ({ ...f, l: linhasDaFolha(f.linhas, hoje).filter(Boolean) })).filter((f) => f.l.length);
  const temDia = (l) => l.some((x) => cabecalho(x, hoje)), nomes = folhas.map((f) => !!(cabecalho(f.nome, hoje) || semana(f.nome, hoje) || MES.test(chaveBusca(f.nome))));
  // Uma folha por treino, como Peito e Costas: cada nome vira um dia em ordem.
  const umaPorTreino = folhas.length > 1 && !nomes.some(Boolean) && !folhas.some((f) => temDia(f.l));
  return folhas.flatMap((f, i) => (umaPorTreino ? [`Dia ${i + 1}: ${f.nome}`, ...f.l] : nomes[i] && !(cabecalho(f.nome, hoje) && cabecalho(f.l[0], hoje)) ? [f.nome, ...f.l] : f.l));
}
