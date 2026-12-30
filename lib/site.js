export const LIMITE_SITE = { frase: 100, sobre: 1200, onde: 160, mensagem: 300, porDia: 50 }; // SIT-01
// SIT-02
export const sugerirEndereco = (nome) => nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
export const enderecoVale = (v) => typeof v === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v) && v.length >= 3 && v.length <= 40;
// Aceita @nome ou o endereço inteiro.
export function lerInstagram(v) {
  const n = String(v ?? "").trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?#].*$/, "");
  return !n || /^[\w.]{1,30}$/.test(n) ? n : null;
}
const DIAS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
const hora = (m) => `${Math.floor(m / 60) % 24}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}`;
// Junta dias seguidos com o mesmo horário: "Segunda a sexta, 6h às 22h".
export function horarioEmLinhas(semana) {
  if (!Array.isArray(semana)) return [];
  const t = semana.map((d) => (d ? `${hora(d.ini)} às ${d.fim === 1440 ? "24h" : hora(d.fim)}` : "Fechada")), r = [];
  for (let i = 0; i < 7;) {
    let f = i;
    while (f < 6 && t[f + 1] === t[i]) f++;
    r.push([i === f ? DIAS[i] : `${DIAS[i]} ${f === i + 1 ? "e" : "a"} ${DIAS[f].toLowerCase()}`, t[i]]);
    i = f + 1;
  }
  return r;
}
// SIT-09. Aceita o endereço inteiro. O www é ignorado: os dois abrem o mesmo site. null é inválido.
export function lerDominio(v) {
  const d = String(v ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/[/?#:].*$/, "").replace(/^www\./, "").replace(/\.$/, "");
  return !d || (d.length <= 100 && /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(d) && !d.endsWith(".vercel.app")) ? d : null;
}
