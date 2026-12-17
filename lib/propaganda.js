// Playlist de propaganda: peças, ordem e intervalo entre elas.
const CHAVE = "treino-na-tv:propaganda";
const CANAL = "treino-na-tv-propaganda";

export const PADRAO = {
  intervalo: 10,
  pecas: [
    {
      id: "pub-1",
      nome: "Plano anual com desconto",
      anunciante: "[A PRÓPRIA ACADEMIA]",
      tipo: "cartaz",
      titulo: "Plano anual",
      texto: "12x sem juros · fale na recepção",
      cor: "#ff5c1a",
      duracao: 12,
      ativo: true,
    },
    {
      id: "pub-2",
      nome: "Suplementos da loja",
      anunciante: "[NOME DO ANUNCIANTE]",
      tipo: "cartaz",
      titulo: "Whey e creatina",
      texto: "15% para alunos · loja do térreo",
      cor: "#3b82f6",
      duracao: 10,
      ativo: true,
    },
    {
      id: "pub-3",
      nome: "Avaliação física",
      anunciante: "[A PRÓPRIA ACADEMIA]",
      tipo: "cartaz",
      titulo: "Avaliação física",
      texto: "Agende na recepção · gratuita para novos alunos",
      cor: "#22c55e",
      duracao: 10,
      ativo: false,
    },
  ],
};

export function lerPropaganda() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    return bruto ? { ...PADRAO, ...JSON.parse(bruto) } : PADRAO;
  } catch (e) {
    return PADRAO;
  }
}

export function gravarPropaganda(valor) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(valor));
  } catch (e) {
    return false;
  }
  try {
    const ch = new BroadcastChannel(CANAL);
    ch.postMessage(valor);
    ch.close();
  } catch (e) {
    // navegador antigo: o evento storage resolve
  }
  return true;
}

export function assinarPropaganda(aoMudar) {
  const noStorage = (e) => {
    if (e.key === CHAVE) aoMudar(lerPropaganda());
  };
  window.addEventListener("storage", noStorage);
  let ch = null;
  try {
    ch = new BroadcastChannel(CANAL);
    ch.onmessage = (e) => e.data && aoMudar(e.data);
  } catch (e) {
    ch = null;
  }
  return () => {
    window.removeEventListener("storage", noStorage);
    if (ch) ch.close();
  };
}
