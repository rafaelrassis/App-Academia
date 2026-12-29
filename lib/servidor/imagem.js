// Arquivo que a tela mandou em base64: confere o conteúdo, não só o nome. Devolve null se não serve.
export function lerImagem(v, { foto, gif = 0 }) {
  if (typeof v !== "string" || v.length > Math.max(foto, gif) * 1.4) return null;
  const dados = Buffer.from(v, "base64");
  if (dados.length < 100) return null;
  if (dados[0] === 0xff && dados[1] === 0xd8 && dados[2] === 0xff) return dados.length <= foto ? { dados, tipo: "image/jpeg" } : null;
  if (/^GIF8[79]a$/.test(dados.toString("latin1", 0, 6))) return dados.length <= gif ? { dados, tipo: "image/gif" } : null;
  return null;
}
