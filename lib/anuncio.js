export const LIMITE_ANUNCIO = { titulo: 60, texto: 140, min: 3, max: 120, padrao: 8, quantos: 30, imagem: 650_000, link: 300, anunciante: 40 };
export const LIMITE_VIDEO = { segundos: 30, bytes: 8_000_000, pedaco: 2_500_000, quantos: 5 }; // ADS-20
export const venceu = (a, hoje) => !!a.validade && a.validade < hoje; // ADS-09: vale até o fim do dia da validade
// ADS-24 e INI-13: vence em até 7 dias, ou venceu nos últimos 7. Dias que faltam, ou null.
export function pertoDoFim(a, hoje) {
  const n = a.validade ? Math.round((Date.parse(a.validade) - Date.parse(hoje)) / 86_400_000) : null;
  return n !== null && Math.abs(n) <= 7 ? n : null;
}
export const noCiclo = (lista, hoje, tvId) => lista.filter((a) => a.ativo && !venceu(a, hoje) && !(tvId && a.menosTvs.includes(tvId)));
export const duracao = (seg) => (seg < 60 ? `${seg} segundos` : `${Math.floor(seg / 60)} min${seg % 60 ? ` e ${seg % 60} s` : ""}`);

// ADS-15: um link, ou um número com DDD, que vira conversa no WhatsApp. Vazio fica vazio; null é inválido.
export function lerLink(v) {
  const t = String(v ?? "").trim();
  if (!t) return "";
  const n = t.replace(/[\s().+-]/g, "");
  if (/^\d+$/.test(n)) return /^(55)?[1-9]{2}\d{8,9}$/.test(n) ? `https://wa.me/${n.length > 11 ? n : `55${n}`}` : null;
  let u;
  try { u = new URL(/^[a-z][a-z\d+.-]*:/i.test(t) ? t : `https://${t}`); } catch { return null; }
  return /^https?:$/.test(u.protocol) && /\.[a-z\d-]{2,}$/i.test(u.hostname) && !u.username && u.href.length <= LIMITE_ANUNCIO.link ? u.href : null;
}

// ADS-16: o que cada TV passa, por escolha da gestão.
export const USOS = [["tudo", "Treino e propaganda"], ["treino", "Só treino"], ["propaganda", "Só propaganda"]];
export const soAds = (tv) => tv.uso === "propaganda";

// ADS-13 e PRO-20. A escolha de conteúdo, como as telas mandam: vazio, "propaganda" ou o id do treino.
// "ads:" antes alterna com a propaganda, e "+id" depois são os treinos que revezam com ele.
export const TREINO_NA_TELA = { min: 10, max: 600 }; // segundos, entre um anúncio e outro
export const RODIZIO = { min: 10, max: 600, treinos: 6 }; // segundos de cada treino, e quantos no máximo
const COM_ADS = "ads:";
export const PROPAGANDA = "propaganda";
export const escolha = (treino, ads, mais = []) => (treino && treino !== PROPAGANDA ? (ads ? COM_ADS : "") + [treino, ...mais].join("+") : treino);
export function lerEscolha(v) {
  const ads = v.startsWith(COM_ADS), [treino, ...mais] = (ads ? v.slice(COM_ADS.length) : v).split("+");
  return { treino, ads, mais };
}
