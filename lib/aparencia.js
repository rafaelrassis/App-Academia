// APA-02: todas boas em tela escura, com texto escuro por cima.
export const CORES = [["laranja", "Laranja", "#ff5c1a"], ["limao", "Limão", "#e8ff3a"], ["azul", "Azul", "#38bdf8"], ["rosa", "Rosa", "#ff5a7a"], ["verde", "Verde", "#3ddc97"]];
export const LIMITE_CASA = { nome: 60, recado: 80 }; // APA-07
export const hexDa = (cor) => (CORES.find(([v]) => v === cor) ?? CORES[0])[2];
