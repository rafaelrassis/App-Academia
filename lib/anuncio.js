export const LIMITE_ANUNCIO = { titulo: 60, texto: 140, min: 3, max: 120, padrao: 8, quantos: 30, imagem: 650_000 };
export const venceu = (a, hoje) => !!a.validade && a.validade < hoje; // ADS-09: vale até o fim do dia da validade
export const noCiclo = (lista, hoje) => lista.filter((a) => a.ativo && !venceu(a, hoje));
export const duracao = (seg) => (seg < 60 ? `${seg} segundos` : `${Math.floor(seg / 60)} min${seg % 60 ? ` e ${seg % 60} s` : ""}`);
