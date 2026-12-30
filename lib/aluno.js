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
