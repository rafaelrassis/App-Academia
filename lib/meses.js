// Um PDF com o treino de vários dias (spec 10, PDF-11 a 19). Só separa e põe data; quem lê cada treino é lib/pdf.js.
import { diaDaData, ehData } from "./horario.js";
import { letraDoTitulo, lerColuna, semEspacejo } from "./quadro.js";
import { chaveBusca } from "./treino.js";

// Separa o nome do exercício da prescrição, quando a planilha já diz qual é qual (PDF-26).
export const MARCA = " ⇥ ";

const MESES = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const NOMES = "janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro";
const SEMANA = ["seg", "ter", "qua", "qui", "sex", "sab", "dom"];
const SEP = "(?=\\s*(?:$|[-–—:·•|,.;/()\\d]))"; // depois de "Segunda" sozinho vem separador, número ou nada
const RE_DIA = new RegExp(`^(?:(segunda|terca|quarta|quinta|sexta|sabado|domingo)(?:[- ]?feira\\b|${SEP})|(seg|ter|qua|qui|sex|sab|dom)\\b\\.?${SEP})`);
const RE_NUM = /^(\d{1,2})([/.-])(\d{1,2})(?:\2(20\d\d|\d\d))?(?![\d/])/;
const RE_NOME = new RegExp(`^(\\d{1,2})[ºo°]?\\s*(?:de\\s+|/|-)?\\s*(${NOMES})\\b(?:\\s*(?:de|/)?\\s*(20\\d\\d))?`);
const RE_ORDEM = /^(?:dia|treino|sessao|aula|ficha)\s*(?:n[ºo°.]\s*)?0*(\d{1,3}|[a-h])\b(?=\s*(?:$|[-–—:·•|,.;/(]))/;
const RE_MES = new RegExp(`^(?:.{0,30}\\b)?(${NOMES})\\b\\s*(?:de|/|-)?\\s*(20\\d\\d)?$`);
const RE_PRESC = /(\d+\s*[x×]\s*\d+)|(\d+\s*(reps?|repeticoes))|(\d+\s*(km|m|min|s|seg|segundos|minutos)\b)|(\d+\s*kg)/i;
const limpar = (t) => t.replace(/^[\s\-–—:·•|,.;/()]+/, "").replace(/[\s\-–—:·•|,;/(]+$/, "").trim();

const somar = (data, n) => new Date(Date.parse(`${data}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
export const segundaDe = (data) => somar(data, -diaDaData(data));
const montar = (a, m, d) => { const s = `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`; return ehData(s) ? s : null; };

// Sem ano escrito, vale o ano que deixa a data mais perto: de 60 dias atrás a 10 meses à frente.
function comAno(d, m, a, hoje) {
  if (a) return montar(a < 100 ? 2000 + a : a, m, d);
  const ano = Number(hoje.slice(0, 4)), minimo = somar(hoje, -60);
  return [ano - 1, ano, ano + 1].map((x) => montar(x, m, d)).find((x) => x && x >= minimo) ?? null;
}

// O cabeçalho de um dia, ou null. `resto` é o que sobra da linha: o título do treino ou já um exercício.
export function cabecalho(linha, hoje) {
  const original = linha.normalize("NFC").trim();
  let s = chaveBusca(original), i = s.length === original.length ? 0 : null;
  if (i === null || s.length > 120) return null;
  const come = (n) => { i += n; s = s.slice(n); const v = s.match(/^[\s\-–—:·•|,()]+/)?.[0].length ?? 0; i += v; s = s.slice(v); };
  let dia = null, data = null;
  const prefixo = s.match(/^(?:treino(?: d[aeo])?(?: dia)?|dia|data|aula(?: d[aeo])?)[\s:]+/);
  if (prefixo && (RE_DIA.test(s.slice(prefixo[0].length)) || RE_NUM.test(s.slice(prefixo[0].length)) || RE_NOME.test(s.slice(prefixo[0].length)))) come(prefixo[0].length);
  for (let n = 0; n < 2; n++) {
    let m;
    if (dia === null && (m = s.match(RE_DIA))) { dia = SEMANA.indexOf((m[1] ?? m[2]).slice(0, 3)); come(m[0].length); continue; }
    if (data !== null) break;
    if ((m = s.match(RE_NUM))) {
      // "1/2 agachamento" não é data: sem o dia da semana, precisa de dois algarismos e de um separador.
      const solta = dia === null && !m[4] && (m[1].length < 2 || m[3].length < 2 || /^\s*[\p{L}\d]/u.test(s.slice(m[0].length)));
      if (solta && m[0].length !== s.length) break;
      data = comAno(Number(m[1]), Number(m[3]), m[4] ? Number(m[4]) : null, hoje);
      if (!data) break;
      come(m[0].length);
    } else if ((m = s.match(RE_NOME))) {
      data = comAno(Number(m[1]), MESES.indexOf(m[2]) + 1, m[3] ? Number(m[3]) : null, hoje);
      if (!data) break;
      come(m[0].length);
    } else break;
  }
  if (dia !== null || data) return { tipo: data ? "data" : "semana", dia, data, resto: limpar(original.slice(i)) };
  const o = s.match(RE_ORDEM);
  return o ? { tipo: "ordem", rotulo: limpar(original.slice(0, o[0].length)), numero: /^\d+$/.test(o[1]) ? Number(o[1]) : null, ehDia: s.startsWith("dia"), resto: limpar(original.slice(o[0].length)) } : null;
}

// "Semana 3", "3ª semana" ou "Semana de 04/01 a 10/01".
export function semana(linha, hoje) {
  const s = chaveBusca(linha.normalize("NFC").trim());
  if (s.length > 80 || !/^(semana|sem\.?\s*\d|microciclo|\d{1,2}\s*[ªºa]?\s*semana)\b/.test(s)) return null;
  const data = s.match(/(\d{1,2})[/.-](\d{1,2})(?:[/.-](20\d\d|\d\d))?/);
  const inicio = data ? comAno(Number(data[1]), Number(data[2]), data[3] ? Number(data[3]) : null, hoje) : null;
  const numero = s.match(/^(\d{1,2})\s*[ªºa]?\s*semana/) ?? s.match(/^(?:semana|sem\.?|microciclo)\s*(?:n[ºo°.]\s*)?0*(\d{1,2})(?![\d/.-]*\/)/);
  return inicio || numero ? { inicio: inicio && segundaDe(inicio), numero: numero ? Number(numero[1]) : null } : null;
}
function mes(linha, hoje) {
  const m = linha.length < 60 && chaveBusca(linha.normalize("NFC").trim()).match(RE_MES);
  return m ? comAno(1, MESES.indexOf(m[1]) + 1, m[2] ? Number(m[2]) : null, hoje) : null;
}

// Coluna estreita quebra "Agachamento" e "4 x 10" em duas linhas: junta de novo.
const RE_SO_PRESC = /^\d[\d\s.,x×a-]*(?:(?:reps?|repetições|kg|min|seg|km|s|m)\b)?[\s·|,;+@%()\d."'’”x×-]*(?:(?:kg|min|seg|s|m)\b)?$/i;
export function juntarQuebradas(linhas) {
  const l = [];
  for (const x of linhas) {
    const antes = l.at(-1);
    if (antes && RE_SO_PRESC.test(x) && !RE_PRESC.test(antes) && /\p{L}/u.test(antes)) l[l.length - 1] = `${antes} ${x}`;
    else l.push(x);
  }
  return l;
}

// Separa as linhas em dias. `tipo`: "datas" (cada um tem a sua), "semana" (dia da semana) ou "ordem" (Treino A, Dia 1).
export function separarDias(linhas, hoje) {
  const cabs = linhas.map((l) => cabecalho(l, hoje));
  const datados = cabs.some((c) => c && c.tipo !== "ordem");
  let mesAtual = null, semanaAtual = null, conta = 0, mesInicio = null;
  const dias = [];
  let atual = null, anterior = null;
  linhas.forEach((linha, i) => {
    let c = cabs[i];
    const s = semana(linha, hoje);
    if (s && !(c?.data)) {
      if (s.numero === null || s.numero !== conta || s.inicio) { conta = s.numero ?? conta + 1; semanaAtual = s.inicio; anterior = null; }
      atual = null;
      return;
    }
    const m = !c && mes(linha, hoje);
    if (m) { mesAtual = m; mesInicio ??= m; return; }
    // "Dia 12" debaixo de "Janeiro" é a data.
    if (c?.tipo === "ordem" && c.ehDia && mesAtual && c.numero <= 31) {
      const data = montar(Number(mesAtual.slice(0, 4)), Number(mesAtual.slice(5, 7)), c.numero);
      if (data) c = { ...c, tipo: "data", data, dia: null };
    } else if (c?.tipo === "ordem" && datados) c = null; // "Treino A" dentro do dia é título
    if (!c) { atual?.linhas.push(linha); return; }
    // "Segunda" em uma linha e "04/01" na seguinte são o mesmo dia.
    if (atual && !atual.linhas.length && !atual.titulo && c.tipo !== "ordem" && ((c.data && !atual.data) || (!c.data && atual.data && atual.dia === null))) {
      atual.data ??= c.data; atual.dia ??= c.dia; atual.titulo = c.resto;
      return;
    }
    // Cabeçalho repetido no alto da página seguinte.
    if (atual && c.data && atual.data === c.data) { if (c.resto && c.resto !== atual.titulo) atual.linhas.push(c.resto); return; }
    let data = c.data;
    if (!data && c.tipo === "semana") {
      if (!conta || (anterior !== null && c.dia <= anterior)) { conta++; if (semanaAtual) semanaAtual = somar(semanaAtual, 7); }
      anterior = c.dia;
      if (semanaAtual) data = somar(semanaAtual, c.dia);
    }
    const exercicio = RE_PRESC.test(c.resto);
    atual = { titulo: exercicio ? "" : c.resto, rotulo: c.rotulo ?? "", data, dia: c.dia ?? null, semana: conta || 1, linhas: exercicio ? [c.resto] : [] };
    dias.push(atual);
  });
  const tipo = dias.some((d) => d.data) ? "datas" : dias.some((d) => d.dia !== null) ? "semana" : "ordem";
  return { tipo, dias, mes: mesInicio };
}

// Põe data em cada dia. `inicio`: AAAA-MM-DD. `ate` repete a sequência até lá. `treinaEm`: dias da semana, 0 é segunda.
export function datar({ tipo, dias }, { inicio, ate = "", treinaEm = [0, 1, 2, 3, 4] }) {
  if (tipo === "datas") return dias.map((d) => (d.data ? [d.data] : []));
  const datas = dias.map(() => []);
  if (!ehData(inicio) || !dias.length) return datas;
  const repete = ehData(ate) && ate >= inicio;
  const fim = repete ? ate : null;
  if (tipo === "semana") {
    const primeira = Math.min(...dias.map((d) => d.semana)), total = Math.max(...dias.map((d) => d.semana)) - primeira + 1, base = segundaDe(inicio);
    for (let volta = 0; volta < (repete ? 60 : 1); volta++) {
      dias.forEach((d, i) => {
        const data = somar(base, (volta * total + d.semana - primeira) * 7 + d.dia);
        if (data >= inicio && (!fim || data <= fim)) datas[i].push(data);
      });
    }
    return datas;
  }
  if (!treinaEm.length) return datas;
  for (let data = inicio, n = 0, k = 0; k < 400 && (fim ? data <= fim : n < dias.length); k++, data = somar(data, 1)) {
    if (treinaEm.includes(diaDaData(data))) { datas[n % dias.length].push(data); n++; }
  }
  return datas;
}

// PDF-33: o mesmo período a partir de outra semana, cada treino no seu dia da semana. Antes de `inicio` não entra.
export function repetirEm(treinos, inicio) {
  const primeira = treinos.flatMap((t) => t.datas).sort()[0];
  if (!primeira || !ehData(inicio)) return treinos.map(() => []);
  const n = (Date.parse(segundaDe(inicio)) - Date.parse(segundaDe(primeira))) / 86_400_000;
  return treinos.map((t) => t.datas.map((d) => somar(d, n)).filter((d) => d >= inicio));
}

// PDF-36: o treino que cai em um dia de `livres` vai para o próximo dia de treino, e os seguintes andam junto até haver um dia vazio, como em CAL-09.
export function pularDias(datas, livres) {
  const usadas = [...new Set(datas.flat())].sort(), treina = new Set(usadas.map(diaDaData)), para = new Map();
  if (!livres.size) return datas;
  let ultima = "";
  for (const d of usadas) {
    let nova = d > ultima ? d : somar(ultima, 1);
    while (livres.has(nova) || (nova !== d && !treina.has(diaDaData(nova)))) nova = somar(nova, 1);
    para.set(d, nova);
    ultima = nova;
  }
  return datas.map((l) => l.map((d) => para.get(d)));
}

// ---- Tabela com um dia por coluna ----
const linhaDe = (itens) => itens.sort((a, b) => a.x - b.x).map((i) => i.str).join(" ").replace(/\s+/g, " ").trim();
const comLetra = (itens) => { const str = linhaDe(itens), u = itens.at(-1); return { str, h: Math.max(0, ...itens.map((i) => i.h)), segue: !!u?.segue }; };

// Pedaços de texto separados por um vão, da esquerda para a direita.
function pedacos(itens) {
  const l = [];
  for (const i of [...itens].sort((a, b) => a.x - b.x)) {
    const u = l.at(-1);
    if (u && i.x - u.fim < Math.max(3, i.h * 0.6)) { u.str = `${u.str}${i.x - u.fim > 0.5 ? " " : ""}${i.str}`; u.fim = Math.max(u.fim, i.x + i.w); } else l.push({ x: i.x, fim: i.x + i.w, str: i.str });
  }
  return l;
}

// itens: { str, x, y, w, h, segue } de uma página. Devolve as linhas na ordem de leitura, uma coluna por vez, ou null se não há tabela.
export function lerTabela(itens, hoje) {
  const fileiras = [];
  for (const i of itens.filter((x) => x.str.trim()).map((x) => ({ ...x, str: semEspacejo(x.str) })).sort((a, b) => b.y - a.y || a.x - b.x)) {
    const f = fileiras.at(-1);
    if (f && Math.abs(f.y - i.y) <= 3) f.itens.push(i); else fileiras.push({ y: i.y, itens: [i] });
  }
  // Alto de tabela: dois ou mais cabeçalhos do mesmo tipo lado a lado; à esquerda pode ter uma coluna de semanas.
  const alto = (f) => {
    const p = pedacos(f.itens), c = p.map((x) => cabecalho(x.str, hoje)), n = c.findIndex(Boolean);
    const so = c.slice(n);
    if (n < 0 || n > 1 || so.length < 2 || so.some((x) => !x || x.tipo !== so[0].tipo)) return null;
    const meios = p.slice(n).map((x) => (x.x + x.fim) / 2);
    const cortes = meios.slice(1).map((m, k) => (m + meios[k]) / 2);
    const vao = meios[1] - meios[0];
    return { cortes, esquerda: n ? (p[0].fim + p[1].x) / 2 : meios[0] - vao / 2 };
  };
  const linhas = [];
  let achou = false, tabela = null;
  const fecha = () => {
    if (!tabela) return;
    // A coluna da esquerda diz a semana: corta a tabela no maior vão entre um nome e o outro.
    const lado = (i) => i.x + i.w / 2 < tabela.esquerda;
    const nomes = tabela.fileiras.map((f, n) => ({ n, texto: linhaDe(f.itens.filter(lado)) })).filter((x) => semana(x.texto, hoje));
    const quebras = [0];
    for (let k = 1; k < nomes.length; k++) {
      let maior = nomes[k].n, vao = 0;
      for (let n = nomes[k - 1].n + 1; n <= nomes[k].n; n++) { const v = tabela.fileiras[n - 1].y - tabela.fileiras[n].y; if (v > vao + 0.5) { vao = v; maior = n; } }
      quebras.push(maior);
    }
    quebras.forEach((de, k) => {
      const parte = tabela.fileiras.slice(de, quebras[k + 1]);
      if (nomes[k]) linhas.push(nomes[k].texto);
      const colunas = tabela.cortes.concat(0).map((_, c) => {
        const nesta = (i) => { const m = i.x + i.w / 2; return !lado(i) && m >= (tabela.cortes[c - 1] ?? -Infinity) && m < (tabela.cortes[c] ?? Infinity); };
        return { titulo: linhaDe(tabela.topo.itens.filter(nesta)), corpo: parte.map((f) => comLetra(f.itens.filter(nesta))).filter((l) => l.str) };
      });
      const letra = letraDoTitulo(colunas.map((c) => c.corpo));
      for (const { titulo, corpo } of colunas) linhas.push(titulo, ...(letra ? lerColuna(corpo, letra) : corpo.map((l) => l.str)));
    });
    tabela = null;
  };
  for (const f of fileiras) {
    const a = alto(f);
    // "Seg | Ter" e logo abaixo "04/01 | 05/01" são o mesmo alto.
    if (a && !(tabela && !tabela.fileiras.length && tabela.cortes.length === a.cortes.length)) { fecha(); achou = true; tabela = { ...a, topo: f, fileiras: [] }; } else if (tabela) tabela.fileiras.push(f); else linhas.push(linhaDe(f.itens));
  }
  fecha();
  return achou ? linhas : null;
}

export const LIMITE_MESES = { treinos: 200, datas: 400 };
