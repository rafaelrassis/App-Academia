// Treino que veio de um PDF da franquia. Fica no aparelho e é espelhado
// para as outras telas pelo mesmo canal do bloco em execução.
const CHAVE = "treino-na-tv:importado";
const CANAL = "treino-na-tv-importado";

export function lerImportado() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    return bruto ? JSON.parse(bruto) : null;
  } catch (e) {
    return null;
  }
}

export function gravarImportado(valor) {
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
    // navegador antigo: o evento storage resolve
  }
}

export function assinarImportado(aoMudar) {
  const noStorage = (e) => {
    if (e.key === CHAVE) aoMudar(lerImportado());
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
