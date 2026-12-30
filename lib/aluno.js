export const LIMITE_ALUNO = { nome: 80, nota: 200, treinos: 10, ativos: 2000, cargas: 60 }; // ALN-01 e 03
// Só números, com DDD. O +55 é do Brasil; com + na frente vale o país digitado.
export function lerTelefone(v) {
  const bruto = String(v ?? "").trim(), n = bruto.replace(/\D/g, "");
  if (!n) return "";
  if (bruto.startsWith("+")) return n.length >= 8 && n.length <= 15 ? n : null;
  if (n.length === 10 || n.length === 11) return `55${n}`;
  return /^55\d{10,11}$/.test(n) ? n : null;
}
export const mostraTelefone = (n) => { const m = /^55(\d{2})(\d{4,5})(\d{4})$/.exec(n); return m ? `(${m[1]}) ${m[2]}-${m[3]}` : n && `+${n}`; };

// ALN-09. O peso é guardado em décimos de quilo. null é inválido; vazio apaga.
export function lerPeso(v) {
  const t = String(v ?? "").trim().replace(/\s*kg$/i, "").replace(",", ".");
  if (!t) return 0;
  const n = /^\d{1,3}(\.\d{1,2})?$/.test(t) ? Math.round(Number(t) * 10) : 0;
  return n > 0 ? n : null;
}
export const mostraPeso = (n) => String(n / 10).replace(".", ",");
// Corrida de 5 min e prancha de 30 s não têm carga. Sem prescrição, pode ter.
export const temCarga = (prescricao) => /\d\s*[x×]\s*\d+(?!\d|\s*(?:s|seg|segundos|min|minutos|m|metros|km)\b)|reps?\b|repeti|kg\b|s[ée]ries/i.test(prescricao) || !/\d\s*(?:s|seg|segundos|min|minutos|m|metros|km|cal)\b|\d\s*['"’”]/i.test(prescricao);

// ARE-09. Tudo em décimos, para um campo só valer quilo, centímetro e porcentagem.
export const MEDIDAS = {
  peso: { nome: "Peso", un: "kg", min: 20, max: 400 }, altura: { nome: "Altura", un: "cm", min: 80, max: 250 }, gordura: { nome: "Gordura", un: "%", min: 2, max: 70 },
  peito: { nome: "Peito", un: "cm", min: 30, max: 250 }, cintura: { nome: "Cintura", un: "cm", min: 30, max: 250 }, quadril: { nome: "Quadril", un: "cm", min: 30, max: 250 }, braco: { nome: "Braço", un: "cm", min: 10, max: 100 }, coxa: { nome: "Coxa", un: "cm", min: 20, max: 150 },
};
// Vazio é null; fora do limite é undefined. Altura em metros vira centímetros.
export function lerMedida(k, v) {
  const t = String(v ?? "").trim().replace(",", ".");
  if (!t) return null;
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(t)) return undefined;
  const { min, max } = MEDIDAS[k], n = k === "altura" && Number(t) < 3 ? Number(t) * 100 : Number(t);
  return n >= min && n <= max ? Math.round(n * 10) : undefined;
}
