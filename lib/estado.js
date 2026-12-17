// Estado do que está rodando agora. No protótipo, o painel e a TV conversam
// pelo próprio navegador (localStorage + BroadcastChannel).
// Na versão real isso vira um canal do servidor (SSE ou WebSocket) por TV.
const CHAVE = "treino-na-tv:ativo";
const CANAL = "treino-na-tv";

export function lerAtivo() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    return bruto ? JSON.parse(bruto) : null;
  } catch (e) {
    return null;
  }
}

export function gravarAtivo(valor) {
  try {
    if (valor) localStorage.setItem(CHAVE, JSON.stringify(valor));
    else localStorage.removeItem(CHAVE);
  } catch (e) {
    // sem armazenamento: segue só pelo canal
  }
  try {
    const ch = new BroadcastChannel(CANAL);
    ch.postMessage(valor || null);
    ch.close();
  } catch (e) {
    // navegador antigo de TV: o evento storage dá conta
  }
}

export function assinar(aoMudar) {
  const noStorage = (e) => {
    if (e.key === CHAVE) aoMudar(lerAtivo());
  };
  window.addEventListener("storage", noStorage);

  let ch = null;
  try {
    ch = new BroadcastChannel(CANAL);
    ch.onmessage = (e) => aoMudar(e.data || null);
  } catch (e) {
    ch = null;
  }

  return () => {
    window.removeEventListener("storage", noStorage);
    if (ch) ch.close();
  };
}
