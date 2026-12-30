const abrir = (arquivo) => new Promise((ok, falha) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = falha;
  i.src = URL.createObjectURL(arquivo);
});

// ADS-11, IMG-04 e APA-11: até largura × altura, em base64, diminuindo até caber em `bytes`. JPEG, ou PNG para manter a transparência.
export async function reduzir(arquivo, { largura, altura, bytes, png = false, quadrado = false }) {
  let i;
  try { i = await abrir(arquivo); } catch { return { erro: "Este arquivo não abriu como imagem. Use uma foto JPG ou PNG." }; }
  // Quadrado: corta as sobras, um pouco mais perto do alto, onde fica o rosto.
  const [lg, al] = quadrado ? Array(2).fill(Math.min(i.naturalWidth, i.naturalHeight)) : [i.naturalWidth, i.naturalHeight];
  try {
    for (const [lado, qualidade] of [[1, 0.88], [1, 0.75], [1, 0.6], [0.7, 0.6], [0.5, 0.5]]) {
      const escala = Math.min(1, largura / lg, altura / al) * lado;
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(lg * escala));
      c.height = Math.max(1, Math.round(al * escala));
      const p = c.getContext("2d");
      if (!png) { p.fillStyle = "#fff"; p.fillRect(0, 0, c.width, c.height); } // PNG transparente vira fundo branco
      p.drawImage(i, (i.naturalWidth - lg) / 2, (i.naturalHeight - al) / 3, lg, al, 0, 0, c.width, c.height);
      const url = c.toDataURL(png ? "image/png" : "image/jpeg", qualidade);
      const dados = url.slice(url.indexOf(",") + 1);
      if (dados.length * 0.75 <= bytes) return { url, dados };
    }
    return { erro: "Esta imagem é pesada demais. Escolha outra." };
  } finally { URL.revokeObjectURL(i.src); }
}
