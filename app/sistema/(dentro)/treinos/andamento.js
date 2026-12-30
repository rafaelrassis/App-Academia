// O que dizer enquanto a foto é lida (PDF-38).
export const andamento = (pagina, total, parte) => (!pagina ? "Preparando o leitor…" : `Lendo a imagem${total > 1 ? ` ${pagina} de ${total}` : ""}, ${Math.round(parte * 100)}%`);
