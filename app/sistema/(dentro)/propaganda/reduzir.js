import { LIMITE_ANUNCIO as L } from "../../../../lib/anuncio.js";

const abrir = (arquivo) => new Promise((ok, falha) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = falha;
  i.src = URL.createObjectURL(arquivo);
});

// ADS-11: JPEG de até 1920 × 1080, em base64. Abaixa a qualidade até caber no limite.
export async function reduzir(arquivo) {
  let i;
  try { i = await abrir(arquivo); } catch { return { erro: "Este arquivo não abriu como imagem. Use uma foto JPG ou PNG." }; }
  try {
    for (const [lado, qualidade] of [[1, 0.88], [1, 0.75], [1, 0.6], [0.7, 0.6], [0.5, 0.5]]) {
      const escala = Math.min(1, 1920 / i.naturalWidth, 1080 / i.naturalHeight) * lado;
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(i.naturalWidth * escala));
      c.height = Math.max(1, Math.round(i.naturalHeight * escala));
      const p = c.getContext("2d");
      p.fillStyle = "#fff"; // PNG transparente
      p.fillRect(0, 0, c.width, c.height);
      p.drawImage(i, 0, 0, c.width, c.height);
      const url = c.toDataURL("image/jpeg", qualidade);
      const dados = url.slice(url.indexOf(",") + 1);
      if (dados.length * 0.75 <= L.imagem) return { url, dados };
    }
    return { erro: "Esta imagem é pesada demais. Escolha outra." };
  } finally { URL.revokeObjectURL(i.src); }
}
