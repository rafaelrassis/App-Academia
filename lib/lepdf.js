// Lê o texto de um PDF e tenta reconhecer blocos, exercícios e tempos.
// É heurístico de propósito: o professor confere antes de publicar.

const CHAVES_BLOCO = [
  "aquecimento", "mobilidade", "força", "forca", "metcon", "wod", "acessório", "acessorio",
  "acessórios", "acessorios", "circuito", "finalizador", "core", "técnica", "tecnica",
  "bloco", "parte", "warm", "cash out", "cashout", "alongamento", "desaquecimento",
];

const RE_PRESCRICAO = /(\d+\s*[x×]\s*\d+)|(\d+\s*(reps?|repetições|repeticoes))|(\d+\s*(km|m|min|s|seg|segundos|minutos)\b)|(\d+\s*kg)/i;
// Séries, repetições ou carga indicam exercício mesmo numa linha com palavra de bloco.
const RE_SERIES = /(\d+\s*[x×]\s*\d+)|(\d+\s*(reps?|repetições|repeticoes))|(\d+\s*kg)/i;
const RE_FORMATO = /(amrap|emom|tabata|for time|por tempo|rounds?|séries|series|estações|estacoes)/i;
const RE_MINUTOS = /(\d+)\s*(min|minutos)\b/i;
const RE_MIN_FORMATO = /(amrap|emom|tabata)\s*(?:de\s*)?(\d+)/i;

const NOMES_FORMATO = {
  amrap: "AMRAP", emom: "EMOM", tabata: "Tabata", "for time": "For time",
  "por tempo": "For time", round: "Rounds", rounds: "Rounds",
  "séries": "Séries", series: "Séries", "estações": "Estações", estacoes: "Estações",
};

const limpa = (t) =>
  t.replace(/\s+/g, " ").replace(/^[•\-–·*\u2022\s]+/, "").trim();

export async function lePdf(arquivo) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const dados = new Uint8Array(await arquivo.arrayBuffer());
  const doc = await pdfjs.getDocument({ data: dados }).promise;

  const linhas = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const pag = await doc.getPage(n);
    const conteudo = await pag.getTextContent();
    let atual = "";
    let ultimoY = null;
    conteudo.items.forEach((it) => {
      if (!it.str) return;
      const y = it.transform[5];
      if (ultimoY !== null && Math.abs(y - ultimoY) > 3) {
        if (limpa(atual)) linhas.push(limpa(atual));
        atual = "";
      }
      atual += it.str + " ";
      ultimoY = y;
    });
    if (limpa(atual)) linhas.push(limpa(atual));
  }
  return linhas;
}

export function interpreta(linhas) {
  const uteis = linhas.filter((l) => l.length > 1 && !/^(página|pagina|page)\s*\d+/i.test(l));
  const titulo = uteis.find((l) => l.length > 3 && !RE_PRESCRICAO.test(l)) || "Treino importado";

  const blocos = [];
  let bloco = null;
  let seq = 0;

  const abre = (nome, linha) => {
    const fmt = (linha.match(RE_FORMATO) || [])[0];
    const min = (linha.match(RE_MINUTOS) || [])[1] || (linha.match(RE_MIN_FORMATO) || [])[2];
    bloco = {
      id: `pdf-b${seq++}`,
      nome: nome.replace(/[:–-]\s*$/, "").trim(),
      formato: (fmt && NOMES_FORMATO[fmt.toLowerCase()]) || "Séries",
      minutos: min ? Number(min) : 0,
      itens: [],
    };
    blocos.push(bloco);
  };

  uteis.forEach((linha, i) => {
    if (i === uteis.indexOf(titulo)) return;
    const baixa = linha.toLowerCase();
    const pareceBloco =
      !RE_SERIES.test(linha) &&
      ((CHAVES_BLOCO.some((k) => baixa.startsWith(k) || baixa.includes(` ${k}`)) && linha.length < 70) ||
        (RE_FORMATO.test(linha) && linha.length < 50));

    if (pareceBloco) {
      abre(linha.split(/[:–-]/)[0] || linha, linha);
      return;
    }

    const achou = linha.match(RE_PRESCRICAO);
    if (achou) {
      if (!bloco) abre("Bloco 1", "");
      const corte = achou.index;
      const nome = limpa(linha.slice(0, corte)) || limpa(linha);
      const presc = limpa(linha.slice(corte));
      bloco.itens.push({ id: `pdf-i${seq++}`, nome: nome.replace(/[–-]\s*$/, "").trim(), prescricao: presc });
    }
  });

  return {
    nome: titulo.slice(0, 80),
    duracao: "—",
    obs: "",
    blocos: blocos.filter((b) => b.itens.length > 0),
  };
}
