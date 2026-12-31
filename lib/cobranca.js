// Contas da cobrança (spec 21). Sem banco: serve às telas e aos testes.
export const reais = (centavos) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const venceEm = (mes, dia) => `${mes}-${String(dia).padStart(2, "0")}`;
export const nomeDoMes = (mes) => { const t = new Date(`${mes}-15T12:00:00Z`).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }); return t[0].toUpperCase() + t.slice(1); };
export const dataBR = (d) => d.split("-").reverse().join("/");

// Os meses a cobrar, do primeiro até o atual. Parada há mais de um ano, não cobra o passado inteiro.
export function mesesDevidos(desde, atual) {
  const umAno = `${Number(atual.slice(0, 4)) - 1}${atual.slice(4)}`, r = [];
  for (let [ano, mes] = (desde > umAno ? desde : umAno).split("-").map(Number); ;) {
    const m = `${ano}-${String(mes).padStart(2, "0")}`;
    if (m > atual) return r;
    r.push(m);
    if (++mes > 12) { mes = 1; ano++; }
  }
}
// O mês do próximo vencimento, contado de hoje.
export function primeiroMes(hoje, dia) {
  const mes = hoje.slice(0, 7);
  return venceEm(mes, dia) > hoje ? mes : new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5)), 1)).toISOString().slice(0, 7);
}

// Teste e isenção (COB-09 a 14). Sem plano e sem data de teste, a academia é isenta.
export const REGRA_DE_TESTE = { dias: 14, tolerancia: 7, diasIndicada: 30 };
export const somaDias = (data, n) => new Date(Date.parse(`${data}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
export const ESPERA_DA_TV = 30; // COB-15: sem TV em 30 dias, o teste começa sozinho
export function situacaoDe({ planoId, testeAte, testeDias }, hoje, { tolerancia }) {
  if (planoId) return { tipo: "plano" };
  if (!testeAte) return { tipo: "isenta" };
  const pausaEm = tolerancia == null ? null : somaDias(testeAte, tolerancia + 1), faltam = Math.round((Date.parse(testeAte) - Date.parse(hoje)) / 86_400_000);
  return { tipo: faltam >= 0 ? "teste" : pausaEm && pausaEm <= hoje ? "pausada" : "acabou", ate: testeAte, faltam, pausaEm, espera: testeDias ?? null };
}
export const fimDoTeste = (faltam) => (faltam === 0 ? "O teste grátis acaba hoje" : faltam === 1 ? "O teste grátis acaba amanhã" : `O teste grátis acaba em ${faltam} dias`);
export const zap = (numero, texto) => `https://wa.me/${numero ?? ""}?text=${encodeURIComponent(texto)}`;
// CPF ou CNPJ, também o CNPJ com letras. Só o que vale, sem pontos; null é inválido.
export function limparDocumento(v) {
  const d = String(v ?? "").replace(/[\s./-]/g, "").toUpperCase();
  if (!d) return "";
  if (/^\d{11}$/.test(d)) return !/^(\d)\1+$/.test(d) && digitosDoCpf(d) ? d : null;
  if (!/^[0-9A-Z]{12}\d{2}$/.test(d) || /^(\d)\1+$/.test(d)) return null;
  const digito = (n) => { let s = 0; for (let i = 0; i < n; i++) s += (d.charCodeAt(i) - 48) * (((n - 1 - i) % 8) + 2); return s % 11 < 2 ? 0 : 11 - (s % 11); };
  return digito(12) === Number(d[12]) && digito(13) === Number(d[13]) ? d : null;
}
export const FORMAS = { pix: "Pix", dinheiro: "dinheiro", cartao: "cartão", online: "Mercado Pago" }; // MEN-05
export function lerReais(v) {
  const s = String(v ?? "").trim().replace(/^R\$\s*/, "");
  if (!/^(\d{1,3}(\.\d{3})+|\d{1,6})(,\d{1,2})?$/.test(s) && !/^\d{1,6}\.\d{1,2}$/.test(s)) return null;
  const n = /^\d{1,6}\.\d{1,2}$/.test(s) ? Number(s) : Number(s.replace(/\./g, "").replace(",", "."));
  return n <= 100_000 ? Math.round(n * 100) : null;
}

const semAcento = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7e]/g, "").trim();
function digitosDoCpf(n) { return [9, 10].every((t) => { let s = 0; for (let i = 0; i < t; i++) s += Number(n[i]) * (t + 1 - i); return ((s * 10) % 11) % 10 === Number(n[t]); }); }

// COB-06. Celular vira +55…; CPF e CNPJ ficam só com o que vale na chave.
export function limparPix({ chave, nome, cidade }) {
  const n = semAcento(String(nome ?? "")), c = semAcento(String(cidade ?? "")), bruta = String(chave ?? "").trim();
  if (!n || n.length > 25) return { erro: "Informe o nome de quem recebe, com até 25 letras." };
  if (!c || c.length > 15) return { erro: "Informe a cidade, com até 15 letras." };
  const so = bruta.replace(/[^\dA-Za-z]/g, "").toUpperCase(), numeros = /^\d+$/.test(so);
  let k = null;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(bruta) && bruta.length <= 77) k = bruta.toLowerCase();
  else if (/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(bruta)) k = bruta.toLowerCase();
  else if (/^\+/.test(bruta) && numeros && so.length >= 12 && so.length <= 13) k = `+${so}`;
  else if (numeros && so.length === 11 && !/^\(/.test(bruta) && digitosDoCpf(so)) k = so;
  else if (/^[0-9A-Z]{12}\d{2}$/.test(so)) k = so; // CNPJ
  else if (numeros && (so.length === 11 || so.length === 10) && /^\(?[1-9]{2}/.test(bruta)) k = `+55${so}`;
  return k ? { dados: { chave: k, nome: n, cidade: c } } : { erro: "Confira a chave Pix: e-mail, celular com DDD, CPF, CNPJ ou chave aleatória." };
}

const campo = (id, v) => `${id}${String(v.length).padStart(2, "0")}${v}`;
export function crc(t) {
  let r = 0xffff;
  for (let i = 0; i < t.length; i++) { r ^= t.charCodeAt(i) << 8; for (let k = 0; k < 8; k++) r = r & 0x8000 ? ((r << 1) ^ 0x1021) & 0xffff : (r << 1) & 0xffff; }
  return r.toString(16).toUpperCase().padStart(4, "0");
}
// COB-05: o texto do "copia e cola", no formato BR Code do Banco Central (Pix estático com valor).
export function cartaPix({ chave, nome, cidade, centavos, codigo = "***" }) {
  const t = campo("00", "01") + campo("26", campo("00", "br.gov.bcb.pix") + campo("01", chave)) + campo("52", "0000") + campo("53", "986") + (centavos ? campo("54", (centavos / 100).toFixed(2)) : "") + campo("58", "BR") + campo("59", nome) + campo("60", cidade) + campo("62", campo("05", codigo)) + "6304";
  return t + crc(t);
}
