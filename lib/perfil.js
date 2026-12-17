// Perfil de quem está usando. No protótipo fica no aparelho: serve para
// separar o que cada um vê, não para proteger de verdade. A liberação real
// é login no servidor, com papel por usuário.
const CHAVE = "treino-na-tv:perfil";
const CHAVE_PIN = "treino-na-tv:pin";
const CANAL = "treino-na-tv-perfil";

export const PIN_PADRAO = "2468";

// Contas de demonstração do protótipo. Não é autenticação de verdade:
// a conferência acontece no navegador e serve só para separar as telas.
export const CONTAS = [
  { email: "professor@demo", senha: "1234", nome: "Prof. Demonstração", papel: "professor" },
  { email: "gestao@demo", senha: "1234", nome: "Gestão Demonstração", papel: "gestao" },
];

export function autentica(email, senha) {
  const e = String(email || "").trim().toLowerCase();
  const c = CONTAS.find((x) => x.email === e && x.senha === String(senha || ""));
  return c || null;
}

export const PAPEIS = {
  professor: {
    id: "professor",
    nome: "Professor",
    desc: "Monta o treino, dispara os blocos e acompanha as telas",
    inicio: "/professor",
  },
  gestao: {
    id: "gestao",
    nome: "Gerenciamento",
    desc: "Programação, propaganda, importação e aparência das telas",
    inicio: "/gerenciamento",
  },
};

export function lerPerfil() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    return bruto ? JSON.parse(bruto) : null;
  } catch (e) {
    return null;
  }
}

export function gravarPerfil(papel, nome, extra) {
  const v = papel
    ? { papel, nome: nome || null, em: new Date().toISOString(), ...(extra || {}) }
    : null;
  try {
    if (v) localStorage.setItem(CHAVE, JSON.stringify(v));
    else localStorage.removeItem(CHAVE);
  } catch (e) {
    // segue em memória
  }
  try {
    const ch = new BroadcastChannel(CANAL);
    ch.postMessage(v);
    ch.close();
  } catch (e) {
    // navegador antigo
  }
  return v;
}

export function assinarPerfil(aoMudar) {
  const noStorage = (e) => {
    if (e.key === CHAVE) aoMudar(lerPerfil());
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

export function lerPin() {
  try {
    return localStorage.getItem(CHAVE_PIN) || PIN_PADRAO;
  } catch (e) {
    return PIN_PADRAO;
  }
}

export function gravarPin(pin) {
  try {
    localStorage.setItem(CHAVE_PIN, pin);
  } catch (e) {
    // segue com o padrão
  }
}

// Quem entrou com conta de gestão não precisa de PIN para trocar de modo.
export function contaLiberaGestao(perfil) {
  return !!perfil && perfil.autenticado && perfil.papelConta === "gestao";
}

export function podeGerenciar(perfil) {
  return !!perfil && perfil.papel === "gestao";
}
