export const LIMITE_ANUNCIO = { titulo: 60, texto: 140, min: 3, max: 120, padrao: 8, quantos: 30, imagem: 650_000 };
export const venceu = (a, hoje) => !!a.validade && a.validade < hoje; // ADS-09: vale até o fim do dia da validade
export const noCiclo = (lista, hoje) => lista.filter((a) => a.ativo && !venceu(a, hoje));
export const duracao = (seg) => (seg < 60 ? `${seg} segundos` : `${Math.floor(seg / 60)} min${seg % 60 ? ` e ${seg % 60} s` : ""}`);

// ADS-13. A escolha de conteúdo, como as telas mandam: vazio, "propaganda", o id do treino, ou "ads:" e o id para alternar.
export const TREINO_NA_TELA = { min: 10, max: 600 }; // segundos, entre um anúncio e outro
const COM_ADS = "ads:";
export const PROPAGANDA = "propaganda";
export const escolha = (treino, ads) => (ads && treino && treino !== PROPAGANDA ? COM_ADS + treino : treino);
export const lerEscolha = (v) => (v.startsWith(COM_ADS) ? { treino: v.slice(COM_ADS.length), ads: true } : { treino: v, ads: false });
