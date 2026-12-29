const abrir = (arquivo) => new Promise((ok, falha) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = falha;
  i.src = URL.createObjectURL(arquivo);
});

// ADS-11, IMG-04 e APA-11: até largura × altura, em base64, diminuindo até caber em `bytes`. JPEG, ou PNG para manter a transparência.
export async function reduzir(arquivo, { largura, altura, bytes, png = false }) {
  let i;
  try { i = await abrir(arquivo); } catch { return { erro: "Este arquivo não abriu como imagem. Use uma foto JPG ou PNG." }; }
  try {
    for (const [lado, qualidade] of [[1, 0.88], [1, 0.75], [1, 0.6], [0.7, 0.6], [0.5, 0.5]]) {
      const escala = Math.min(1, largura / i.naturalWidth, altura / i.naturalHeight) * lado;
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(i.naturalWidth * escala));
      c.height = Math.max(1, Math.round(i.naturalHeight * escala));
      const p = c.getContext("2d");
      if (!png) { p.fillStyle = "#fff"; p.fillRect(0, 0, c.width, c.height); } // PNG transparente vira fundo branco
      p.drawImage(i, 0, 0, c.width, c.height);
      const url = c.toDataURL(png ? "image/png" : "image/jpeg", qualidade);
      const dados = url.slice(url.indexOf(",") + 1);
      if (dados.length * 0.75 <= bytes) return { url, dados };
    }
    return { erro: "Esta imagem é pesada demais. Escolha outra." };
  } finally { URL.revokeObjectURL(i.src); }
}
