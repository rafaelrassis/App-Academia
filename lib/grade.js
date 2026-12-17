// Grade semanal: o que cada TV exibe em cada faixa de horário.
const CHAVE = "treino-na-tv:grade";
const CANAL = "treino-na-tv-grade";

// alvo liga o bloco da grade ao que vai ao ar.
export const TIPOS = {
  T: { nome: "CrossFit", classe: "cel-treino", alvo: "crossfit" },
  P: { nome: "Hyrox", classe: "cel-prop", alvo: "hyrox" },
  M: { nome: "Propaganda", classe: "cel-misto", alvo: "propaganda" },
  "-": { nome: "Vazio", classe: "cel-off", alvo: null },
};
export const ORDEM = ["T", "P", "M", "-"];
export const DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

export const PADRAO_GRADE = {
  fallback: "treino",
  faixas: [
    { id: "f1", ini: "06:00", fim: "09:00", cel: ["T", "T", "T", "T", "T", "T", "-"] },
    { id: "f2", ini: "09:00", fim: "12:00", cel: ["P", "P", "P", "P", "P", "M", "-"] },
    { id: "f3", ini: "12:00", fim: "15:00", cel: ["M", "M", "M", "M", "M", "P", "-"] },
    { id: "f4", ini: "15:00", fim: "18:00", cel: ["P", "P", "P", "P", "P", "-", "-"] },
    { id: "f5", ini: "18:00", fim: "22:00", cel: ["T", "T", "T", "T", "T", "P", "-"] },
  ],
};

export const emMin = (h) => {
  const [a, b] = String(h).split(":").map(Number);
  return (a || 0) * 60 + (b || 0);
};
export const emHora = (m) => {
  const v = Math.max(0, Math.min(1439, Math.round(m)));
  return `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`;
};

// O que deve estar na tela agora, segundo a grade.
export function noAr(agora, grade) {
  const g = grade || PADRAO_GRADE;
  const dia = (agora.getDay() + 6) % 7; // 0 = segunda
  const minuto = agora.getHours() * 60 + agora.getMinutes();
  const faixa = (g.faixas || []).find(
    (f) => minuto >= emMin(f.ini) && minuto < emMin(f.fim)
  );
  if (faixa) {
    const c = faixa.cel[dia];
    if (c && c !== "-") return { tipo: c, alvo: TIPOS[c].alvo, faixa };
  }
  const f = g.fallback || "treino";
  return { tipo: null, alvo: f === "treino" ? "padrao" : f, faixa: null };
}

export function lerGrade() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    return bruto ? { ...PADRAO_GRADE, ...JSON.parse(bruto) } : PADRAO_GRADE;
  } catch (e) {
    return PADRAO_GRADE;
  }
}

export function gravarGrade(valor) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(valor));
  } catch (e) {
    // segue só em memória
  }
  try {
    const ch = new BroadcastChannel(CANAL);
    ch.postMessage(valor);
    ch.close();
  } catch (e) {
    // navegador antigo: o evento storage resolve
  }
}

export function assinarGrade(aoMudar) {
  const noStorage = (e) => {
    if (e.key === CHAVE) aoMudar(lerGrade());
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
