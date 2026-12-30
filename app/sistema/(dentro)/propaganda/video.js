import { LIMITE_VIDEO as L } from "../../../../lib/anuncio.js";
import { comecarVideo, mandarPedaco } from "./acoes";

const NAO_ABRIU = { erro: "Este vídeo não abriu aqui. Tente pelo aparelho que gravou, ou use um MP4." };
const FORMATOS = ["video/mp4;codecs=avc1.42E01F", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp8", "video/webm"];
const espera = (alvo, evento, ms = 15_000) => new Promise((ok, falha) => {
  const t = setTimeout(() => falha(new Error(evento)), ms);
  alvo.addEventListener(evento, () => { clearTimeout(t); ok(); }, { once: true });
  alvo.addEventListener("error", () => { clearTimeout(t); falha(new Error("video")); }, { once: true });
});

// MP4 com H.264 toca em qualquer TV. O do iPhone costuma ser HEVC, que muita TV não abre.
async function serveAssim(arquivo) {
  if (arquivo.size > L.bytes) return false;
  const s = new TextDecoder("latin1").decode(await arquivo.arrayBuffer());
  return s.slice(4, 8) === "ftyp" && s.includes("avc1") && !/hvc1|hev1|av01|vp09/.test(s);
}

// ADS-20 e 21: devolve { blob, url, capa, segundos } ou { erro }. Refaz o vídeo no aparelho quando ele é grande, longo ou de um formato que a TV pode não abrir.
export async function prepararVideo(arquivo, aviso) {
  const v = document.createElement("video"), origem = URL.createObjectURL(arquivo);
  v.muted = true; v.playsInline = true; v.preload = "auto";
  try {
    v.src = origem;
    await espera(v, "loadeddata");
    if (!v.videoWidth) return NAO_ABRIU;
    if (v.duration === Infinity) { v.currentTime = 1e7; await espera(v, "durationchange"); }
    const dura = v.duration;
    if (!(dura >= 1)) return { erro: "O vídeo precisa ter pelo menos 1 segundo." };
    const vai = Math.min(dura, L.segundos), escala = Math.min(1, 1280 / v.videoWidth, 720 / v.videoHeight), par = (x) => Math.max(2, Math.round((x * escala) / 2) * 2);
    const tela = document.createElement("canvas"), p = tela.getContext("2d");
    tela.width = par(v.videoWidth); tela.height = par(v.videoHeight);
    const quadro = () => p.drawImage(v, 0, 0, tela.width, tela.height);
    const irPara = async (t) => { if (Math.abs(v.currentTime - t) < 0.01) return; const foi = espera(v, "seeked"); v.currentTime = t; await foi; };
    await irPara(Math.min(1, vai / 2));
    quadro();
    const url = tela.toDataURL("image/jpeg", 0.8), capa = { url, dados: url.slice(url.indexOf(",") + 1) };
    if (capa.dados.length < 200) return NAO_ABRIU;
    const pronto = (blob) => ({ blob, url: URL.createObjectURL(blob), capa, segundos: Math.max(3, Math.min(120, Math.round(vai))), cortou: dura > L.segundos + 0.5 });
    if (dura <= L.segundos + 0.5 && await serveAssim(arquivo)) return pronto(arquivo);
    const mimeType = window.MediaRecorder && tela.captureStream && FORMATOS.find((f) => MediaRecorder.isTypeSupported(f));
    if (!mimeType) return { erro: `Este aparelho não consegue preparar o vídeo. Use um MP4 de até ${L.segundos} segundos e ${L.bytes / 1e6} MB.` };
    await irPara(0);
    quadro();
    const g = new MediaRecorder(tela.captureStream(30), { mimeType, videoBitsPerSecond: Math.min(2_500_000, Math.floor((L.bytes * 8 * 0.8) / vai)) }), partes = [];
    g.ondataavailable = (ev) => { if (ev.data.size) partes.push(ev.data); };
    const fim = new Promise((ok, falha) => { g.onstop = ok; g.onerror = falha; });
    g.start(1000);
    await v.play();
    const comeco = Date.now();
    await new Promise((ok) => {
      const t = setInterval(() => {
        quadro();
        aviso(Math.min(1, v.currentTime / vai));
        if (v.ended || v.currentTime >= vai || Date.now() - comeco > vai * 4000 + 10_000) { clearInterval(t); ok(); }
      }, 33);
    });
    v.pause();
    g.stop();
    await fim;
    const blob = new Blob(partes, { type: mimeType.split(";")[0] });
    if (blob.size > L.bytes) return { erro: "Este vídeo ficou pesado demais. Escolha um mais curto." };
    return pronto(blob);
  } catch { return NAO_ABRIU; } finally { v.removeAttribute("src"); v.load(); URL.revokeObjectURL(origem); }
}

const base64 = (blob) => new Promise((ok, falha) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(",") + 1)); r.onerror = falha; r.readAsDataURL(blob); });

// Manda em pedaços, tentando cada um até três vezes. Devolve { id } ou { erro }.
export async function mandarVideo(blob, aviso) {
  const r = await comecarVideo({ bytes: blob.size });
  if (r.erro) return r;
  const n = Math.ceil(blob.size / L.pedaco);
  for (let i = 0; i < n; i++) {
    aviso(i / n);
    const dados = await base64(blob.slice(i * L.pedaco, (i + 1) * L.pedaco));
    for (let vez = 1; ; vez++) {
      try { const x = await mandarPedaco({ id: r.id, n: i, dados }); if (x.erro) return x; break; } catch (e) { if (vez === 3) throw e; await new Promise((ok) => setTimeout(ok, vez * 1000)); }
    }
  }
  return { id: r.id };
}
