import { lerLink, LIMITE_ANUNCIO as L } from "../anuncio.js";
import { ehData, noFuso } from "../horario.js";
import { travarGestao } from "./contas.js";
import { fusoDa } from "./noar.js";
import { prenderVideo } from "./videos.js";
import { lerImagem } from "./imagem.js";
import { limparNome } from "./validacao.js";

const NAO_ACHOU = "Esse anúncio não existe mais. Atualize a página.";
const texto = (v) => (typeof v === "string" ? v : "");
const daCasa = (ator, id) => ({ id: texto(id), academiaId: ator.academiaId });
const EM_ORDEM = [{ ordem: "asc" }, { id: "asc" }];

export const listarAnuncios = (banco, ator) => banco.anuncio.findMany({ where: { academiaId: ator.academiaId }, orderBy: EM_ORDEM, include: { imagem: { select: { id: true } }, video: { select: { id: true } } } });

export const imagemDoAnuncio = (banco, id) => banco.imagemAnuncio.findUnique({ where: { id: texto(id) }, select: { dados: true } });

class SemVideo extends Error {} // desfaz o anúncio inteiro
async function porVideo(tx, ator, video, anuncioId) {
  if (video === null) await tx.videoAnuncio.deleteMany({ where: { anuncioId } });
  const erro = video && await prenderVideo(tx, ator, video, anuncioId);
  if (erro) throw new SemVideo(erro);
  return { ok: true };
}

// ADS-01, 03, 09, 10, 15 e 20. `video` é o id que veio do envio; null tira, e sem ele nada muda. Com `id`, edita. `imagem` em base64 troca, null tira, e sem ela nada muda.
export async function salvarAnuncio(banco, ator, dados, { agora = new Date() } = {}) {
  const titulo = limparNome(dados.titulo), corpo = limparNome(dados.texto), anunciante = limparNome(dados.anunciante), validade = texto(dados.validade) || null;
  const segundos = Number(dados.segundos === "" ? L.padrao : dados.segundos ?? L.padrao);
  if (!titulo || titulo.length > L.titulo) return { erro: `Dê um título ao anúncio, com até ${L.titulo} letras.` };
  if (anunciante.length > L.anunciante) return { erro: `O anunciante pode ter até ${L.anunciante} letras.` };
  if (corpo.length > L.texto) return { erro: `O texto pode ter até ${L.texto} letras.` };
  if (!Number.isInteger(segundos) || segundos < L.min || segundos > L.max) return { erro: `A duração vai de ${L.min} a ${L.max} segundos.` };
  if (validade && !ehData(validade)) return { erro: "Confira a data de validade." };
  const link = lerLink(dados.link);
  if (link === null) return { erro: "Confira o QR code: use um link, como academia.com.br, ou um WhatsApp com DDD." };
  const imagem = dados.imagem ? lerImagem(dados.imagem, { foto: L.imagem })?.dados : dados.imagem;
  if (dados.imagem && !imagem) return { erro: "Não deu para usar essa imagem. Escolha outra." };
  const { video } = dados;
  return travarGestao(banco, ator, async (tx) => {
    // ADS-19
    let menosTvs;
    if (dados.menosTvs !== undefined) {
      const tvs = (await tx.tV.findMany({ where: { academiaId: ator.academiaId }, select: { id: true } })).map((tv) => tv.id);
      menosTvs = tvs.filter((id) => Array.isArray(dados.menosTvs) && dados.menosTvs.includes(id));
      if (tvs.length && menosTvs.length === tvs.length) return { erro: "Escolha pelo menos uma TV para o anúncio." };
    }
    const novo = { titulo, texto: corpo, ...(dados.anunciante !== undefined && { anunciante }), segundos, validade, link, menosTvs };
    const atual = dados.id ? await tx.anuncio.findFirst({ where: daCasa(ator, dados.id) }) : null;
    if (dados.id && !atual) return { erro: NAO_ACHOU };
    if (validade && validade !== atual?.validade && validade < noFuso(agora, await fusoDa(tx, ator.academiaId)).data) return { erro: "Essa validade já passou." };
    if (atual) {
      if (imagem !== undefined) await tx.imagemAnuncio.deleteMany({ where: { anuncioId: atual.id } });
      await tx.anuncio.update({ where: { id: atual.id }, data: { ...novo, ...(imagem && { imagem: { create: { dados: imagem } } }) } });
      return porVideo(tx, ator, video, atual.id);
    }
    const todos = await tx.anuncio.findMany({ where: { academiaId: ator.academiaId }, orderBy: EM_ORDEM });
    if (todos.length >= L.quantos) return { erro: `A academia pode ter até ${L.quantos} anúncios. Remova algum para criar outro.` };
    const { id } = await tx.anuncio.create({ data: { ...novo, academiaId: ator.academiaId, ordem: (todos.at(-1)?.ordem ?? 0) + 1, ...(imagem && { imagem: { create: { dados: imagem } } }) } });
    return porVideo(tx, ator, video, id);
  }).catch((e) => { if (e instanceof SemVideo) return { erro: e.message }; throw e; });
}

// ADS-02
export const ativarAnuncio = (banco, ator, { id, ativo }) => travarGestao(banco, ator, async (tx) => {
  const { count } = await tx.anuncio.updateMany({ where: daCasa(ator, id), data: { ativo: ativo === true } });
  return count ? { ok: true } : { erro: NAO_ACHOU };
});

export const moverAnuncio = (banco, ator, { id, para }) => travarGestao(banco, ator, async (tx) => {
  const l = await tx.anuncio.findMany({ where: { academiaId: ator.academiaId }, orderBy: EM_ORDEM });
  const n = l.findIndex((a) => a.id === id), m = n + (para === -1 ? -1 : 1);
  if (n < 0) return { erro: NAO_ACHOU };
  if (!l[m]) return { ok: true };
  [l[n], l[m]] = [l[m], l[n]];
  for (const [i, a] of l.entries()) if (a.ordem !== i + 1) await tx.anuncio.update({ where: { id: a.id }, data: { ordem: i + 1 } });
  return { ok: true };
});

export const removerAnuncio = (banco, ator, { id }) => travarGestao(banco, ator, async (tx) => {
  const { count } = await tx.anuncio.deleteMany({ where: daCasa(ator, id) });
  return count ? { ok: true } : { erro: NAO_ACHOU };
});
