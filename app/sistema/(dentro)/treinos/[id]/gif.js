import { applyPalette, GIFEncoder, quantize } from "gifenc";
import { LIMITE_FOTO as L, TRECHO } from "../../../../../lib/foto.js";

// IMG-04 e 09. Tudo no aparelho: o arquivo original nunca sai dele.
const LADO = 400, MAX_QUADROS = 40;
const respira = () => new Promise((r) => setTimeout(r));
const copiar = (fonte, l, a) => {
  const k = Math.min(1, LADO / Math.max(l, a)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(l * k)); c.height = Math.max(1, Math.round(a * k));
  const p = c.getContext("2d");
  p.fillStyle = "#fff"; // GIF transparente
  p.fillRect(0, 0, c.width, c.height);
  p.drawImage(fonte, 0, 0, c.width, c.height);
  return c;
};

// quadros: [{ c: canvas, ms }]. Diminui até caber; devolve base64 ou null.
async function montar(quadros, anda) {
  const lidos = document.createElement("canvas"), p = lidos.getContext("2d", { willReadFrequently: true });
  let feito = 0;
  for (const [lado, tolera] of [[400, 10], [320, 14], [260, 18], [200, 22]]) {
    const { width, height } = quadros[0].c, k = Math.min(1, lado / Math.max(width, height));
    const w = lidos.width = Math.max(1, Math.round(width * k)), h = lidos.height = Math.max(1, Math.round(height * k));
    const ler = (q) => { p.drawImage(q.c, 0, 0, w, h); return p.getImageData(0, 0, w, h).data; };
    // Uma paleta só, tirada de 5 quadros, para a cor não piscar. O índice 0 é "igual ao quadro anterior".
    const amostra = new Uint8ClampedArray(w * h * 4 * 5);
    for (let i = 0; i < 5; i++) amostra.set(ler(quadros[Math.floor((i * quadros.length) / 5)]), i * w * h * 4);
    const cores = quantize(amostra, 255), gif = GIFEncoder();
    let antes = null, cabe = true;
    for (const [n, q] of quadros.entries()) {
      await respira();
      const px = ler(q), indice = applyPalette(px, cores);
      if (!antes) antes = new Uint8ClampedArray(px.length).fill(0);
      for (let i = 0; i < indice.length; i++) {
        const j = i * 4;
        if (n && Math.abs(px[j] - antes[j]) < tolera && Math.abs(px[j + 1] - antes[j + 1]) < tolera && Math.abs(px[j + 2] - antes[j + 2]) < tolera) indice[i] = 0;
        else { indice[i]++; antes[j] = px[j]; antes[j + 1] = px[j + 1]; antes[j + 2] = px[j + 2]; }
      }
      gif.writeFrame(indice, w, h, { ...(n ? { transparent: true, transparentIndex: 0 } : { palette: [[0, 0, 0], ...cores] }), delay: q.ms, dispose: 1 });
      if (gif.bytesView().length > L.gif) { cabe = false; break; }
      anda(Math.max(feito, (n + 1) / quadros.length));
      feito = Math.max(feito, (n + 1) / quadros.length);
    }
    if (!cabe) continue;
    gif.finish();
    const bytes = gif.bytes();
    if (bytes.length > L.gif) continue;
    let s = "";
    for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(s);
  }
  return null;
}

// GIF pesado. Devolve null quando o navegador não sabe abrir os quadros.
export async function reduzirGif(arquivo, anda) {
  if (!("ImageDecoder" in window)) return null;
  const d = new ImageDecoder({ data: await arquivo.arrayBuffer(), type: "image/gif" });
  try {
    await d.tracks.ready;
    await d.completed;
    const total = d.tracks.selectedTrack.frameCount, passo = Math.ceil(total / MAX_QUADROS), quadros = [];
    for (let i = 0; i < total; i++) {
      const { image } = await d.decode({ frameIndex: i }), ms = (image.duration ?? 100_000) / 1000;
      if (i % passo === 0) quadros.push({ c: copiar(image, image.displayWidth, image.displayHeight), ms });
      else quadros.at(-1).ms += ms; // quadro pulado: o anterior fica mais tempo
      image.close();
    }
    return await montar(quadros, anda);
  } finally { d.close(); }
}

const irPara = (v, t) => new Promise((ok, falha) => {
  const fim = setTimeout(falha, 5000);
  v.addEventListener("seeked", () => { clearTimeout(fim); ok(); }, { once: true });
  v.currentTime = t;
});

// `v` é um <video> já aberto na tela.
export async function videoEmGif(v, inicio, anda) {
  v.pause();
  const dura = Math.min(TRECHO.segundos, v.duration - inicio), n = Math.max(1, Math.round(dura * TRECHO.porSegundo)), quadros = [];
  for (let i = 0; i < n; i++) {
    await irPara(v, inicio + (i + 0.5) / TRECHO.porSegundo > v.duration ? v.duration - 0.05 : inicio + (i + 0.5) / TRECHO.porSegundo);
    quadros.push({ c: copiar(v, v.videoWidth, v.videoHeight), ms: 1000 / TRECHO.porSegundo });
    anda(((i + 1) / n) * 0.5);
  }
  return montar(quadros, (x) => anda(0.5 + x / 2));
}
