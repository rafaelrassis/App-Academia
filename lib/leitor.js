// Lê o texto de uma foto ou de uma página sem texto (PDF-37), no próprio aparelho. Só é carregado quando alguém precisa.
import { lerTabela } from "./meses.js";

const PASTA = "/sistema/leitor", MAIOR = 2400;
export const PAGINAS_FOTO = 10;

function tela(largura, altura) {
  const c = document.createElement("canvas");
  c.width = Math.round(largura); c.height = Math.round(altura);
  return c;
}
// Tira a cor e a sombra: cada ponto é comparado com a luz em volta dele. Quadro escuro com letra clara é invertido.
export function clarear(origem) {
  const { width: w, height: h } = origem, ctx = origem.getContext("2d", { willReadFrequently: true }), img = ctx.getImageData(0, 0, w, h), p = img.data;
  const passo = Math.max(8, Math.round(Math.max(w, h) / 40)), lw = Math.ceil(w / passo), lh = Math.ceil(h / passo), cinza = new Uint8ClampedArray(w * h);
  let soma = 0;
  for (let i = 0, k = 0; i < p.length; i += 4, k++) soma += cinza[k] = 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2];
  if (soma / cinza.length < 110) for (let k = 0; k < cinza.length; k++) cinza[k] = 255 - cinza[k];
  // A luz do papel em cada quadradinho: o tom mais claro que ainda é comum nele, e não um reflexo.
  const luz = new Float32Array(lw * lh);
  for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) {
    const conta = new Uint16Array(256); let n = 0;
    for (let b = y * passo; b < Math.min(h, (y + 1) * passo); b += 2) for (let a = x * passo; a < Math.min(w, (x + 1) * passo); a += 2) { conta[cinza[b * w + a]]++; n++; }
    let v = 255; for (let q = 0; v > 40 && (q += conta[v]) < n * 0.2; v--);
    luz[y * lw + x] = v;
  }
  const em = (x, y) => luz[Math.min(lh - 1, Math.max(0, y)) * lw + Math.min(lw - 1, Math.max(0, x))];
  for (let y = 0, k = 0; y < h; y++) {
    const fy = y / passo - 0.5, y0 = Math.floor(fy), ty = fy - y0;
    for (let x = 0; x < w; x++, k++) {
      const fx = x / passo - 0.5, x0 = Math.floor(fx), tx = fx - x0;
      const l = (em(x0, y0) * (1 - tx) + em(x0 + 1, y0) * tx) * (1 - ty) + (em(x0, y0 + 1) * (1 - tx) + em(x0 + 1, y0 + 1) * tx) * ty;
      p[k * 4] = p[k * 4 + 1] = p[k * 4 + 2] = (cinza[k] / l) * 245;
    }
  }
  ctx.putImageData(img, 0, 0);
  return origem;
}

export async function telaDaFoto(arquivo) {
  const b = await createImageBitmap(arquivo), k = Math.min(1, MAIOR / Math.max(b.width, b.height)), c = tela(b.width * k, b.height * k);
  c.getContext("2d").drawImage(b, 0, 0, c.width, c.height);
  b.close();
  return c;
}
export async function telaDaPagina(pagina) {
  const v = pagina.getViewport({ scale: 1 }), viewport = pagina.getViewport({ scale: MAIOR / Math.max(v.width, v.height) }), c = tela(viewport.width, viewport.height), ctx = c.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
  await pagina.render({ canvasContext: ctx, canvas: c, viewport }).promise;
  return c;
}

// Do que o leitor devolve para as linhas de sempre. Tabela com um dia por coluna usa a mesma leitura do PDF (PDF-16).
export function linhasLidas(blocos, hoje) {
  const linhas = (blocos ?? []).flatMap((b) => b.paragraphs).flatMap((p) => p.lines).map((l) => ({ ...l, words: l.words.filter((w) => w.confidence >= 35 && /[\p{L}\d]|^[-–—:]$/u.test(w.text)) })).filter((l) => l.words.map((w) => w.text).join("").replace(/[^\p{L}\d]/gu, "").length > 2 || l.words.some((w) => /\d/.test(w.text)));
  if (!linhas.length) return [];
  const alturas = linhas.map((l) => l.bbox.y1 - l.bbox.y0).sort((a, b) => a - b), k = 10 / (alturas[alturas.length >> 1] || 10);
  // Palavras perto uma da outra formam a célula, como o PDF entrega.
  const itens = linhas.flatMap((l) => {
    const celulas = [], y = -((l.bbox.y0 + l.bbox.y1) / 2) * k;
    for (const w of l.words) {
      const u = celulas.at(-1), x = w.bbox.x0 * k, fim = w.bbox.x1 * k;
      if (u && x - u.x - u.w < 9) { u.str += ` ${w.text}`; u.w = fim - u.x; } else celulas.push({ str: w.text, x, y, w: fim - x, h: 10 });
    }
    return celulas;
  });
  return (hoje && lerTabela(itens, hoje)) || linhas.map((l) => l.words.map((w) => w.text).join(" "));
}

// `telas`: funções que desenham uma página por vez, para não encher a memória do celular. `aviso(página, total, 0 a 1)`.
export async function lerTelas(telas, { parou = () => false, hoje, aviso = () => {} } = {}) {
  const { createWorker } = (await import("tesseract.js")).default;
  let n = 0, leitor;
  aviso(0, telas.length, 0);
  try {
    leitor = await createWorker("por", 1, { workerPath: `${PASTA}/worker.min.js`, corePath: PASTA, langPath: PASTA, workerBlobURL: false, logger: (m) => m.status === "recognizing text" && aviso(n + 1, telas.length, m.progress) });
    await leitor.setParameters({ tessedit_pageseg_mode: "3" });
    const linhas = [];
    for (; n < telas.length && !parou(); n++) {
      const c = clarear(await telas[n]());
      if (parou()) break;
      const { data } = await leitor.recognize(c, { rotateAuto: true }, { blocks: true, text: false });
      c.width = c.height = 0;
      linhas.push(...linhasLidas(data.blocks, hoje));
    }
    return linhas;
  } finally {
    await leitor?.terminate();
  }
}
