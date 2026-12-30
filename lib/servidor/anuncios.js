import { lerLink, LIMITE_ANUNCIO as L } from "../anuncio.js";
import { ehData, noFuso } from "../horario.js";
import { travarGestao } from "./contas.js";
import { fusoDa } from "./noar.js";
import { acessoNa } from "./unidades.js";
import { randomUUID } from "node:crypto";
import { copiarVideo, prenderVideo } from "./videos.js";
import { lerImagem } from "./imagem.js";
import { limparNome } from "./validacao.js";

const NAO_ACHOU = "Esse anúncio não existe mais. Atualize a página.";
const texto = (v) => (typeof v === "string" ? v : "");
const daCasa = (ator, id) => ({ id: texto(id), academiaId: ator.academiaId });
const EM_ORDEM = [{ ordem: "asc" }, { id: "asc" }];

export const listarAnuncios = (banco, ator) => banco.anuncio.findMany({ where: { academiaId: ator.academiaId }, orderBy: EM_ORDEM, include: { imagem: { select: { id: true } }, video: { select: { id: true } } } });

export const imagemDoAnuncio = (banco, id) => banco.imagemAnuncio.findUnique({ where: { id: texto(id) }, select: { dados: true } });

class SemVideo extends Error {} // desfaz o anúncio inteiro, em todas as unidades
const cuida = (a) => a?.papel === "GESTAO" && a.situacao === "ATIVA";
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
  const { video } = dados, unidades = Array.isArray(dados.unidades) ? [...new Set(dados.unidades.map(texto))].filter((id) => id && id !== ator.academiaId) : null;
  const midia = imagem !== undefined || video !== undefined;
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
      await porVideo(tx, ator, video, atual.id);
      return espalhar(tx, ator, atual.id, unidades, midia, agora);
    }
    const todos = await tx.anuncio.findMany({ where: { academiaId: ator.academiaId }, orderBy: EM_ORDEM });
    if (todos.length >= L.quantos) return { erro: `A academia pode ter até ${L.quantos} anúncios. Remova algum para criar outro.` };
    const { id } = await tx.anuncio.create({ data: { ...novo, academiaId: ator.academiaId, ordem: (todos.at(-1)?.ordem ?? 0) + 1, ...(imagem && { imagem: { create: { dados: imagem } } }) } });
    await porVideo(tx, ator, video, id);
    return espalhar(tx, ator, id, unidades, midia, agora);
  }).catch((e) => {
    if (e instanceof SemVideo) return { erro: e.message };
    // Duas gestões mudando unidades cruzadas ao mesmo tempo: o banco solta uma delas.
    if (e.code === "P2034" || /40P01|deadlock/i.test(e.message)) return { erro: "Outra pessoa está mudando os anúncios. Tente de novo." };
    throw e;
  });
}

// ADS-25 e 26. Com `unidades`, o anúncio fica igual nelas e sai das outras que a pessoa cuida. `outras`: onde as TVs precisam ser avisadas.
async function espalhar(tx, ator, id, unidades, midia, agora) {
  if (!unidades) return { ok: true };
  const base = await tx.anuncio.findUnique({ where: { id }, include: { imagem: true, video: true } });
  if (!base.grupo && !unidades.length) return { ok: true };
  const grupo = base.grupo ?? randomUUID(), outras = [];
  if (!base.grupo) await tx.anuncio.update({ where: { id }, data: { grupo } });
  const tem = new Map((await tx.anuncio.findMany({ where: { grupo, NOT: { id } } })).map((a) => [a.academiaId, a]));
  for (const academiaId of [...new Set([...unidades, ...tem.keys()])].sort()) {
    const [casa] = await tx.$queryRaw`SELECT nome FROM "Academia" WHERE id = ${academiaId} FOR UPDATE`;
    if (!cuida(await acessoNa(tx, ator.id, academiaId))) { if (unidades.includes(academiaId)) throw new SemVideo("Você não é da gestão em uma das unidades marcadas. Atualize a página."); continue; }
    outras.push(academiaId);
    let copia = tem.get(academiaId);
    if (!unidades.includes(academiaId)) { await tx.anuncio.delete({ where: { id: copia.id } }); continue; }
    const { titulo, texto: corpo, anunciante, link, segundos, validade } = base, dados = { titulo, texto: corpo, anunciante, link, segundos, validade };
    const nova = !copia;
    if (copia) await tx.anuncio.update({ where: { id: copia.id }, data: dados });
    else {
      const l = await tx.anuncio.findMany({ where: { academiaId }, select: { ordem: true } });
      if (l.length >= L.quantos) throw new SemVideo(`${casa.nome} já tem ${L.quantos} anúncios. Remova algum lá, ou desmarque essa unidade.`);
      copia = await tx.anuncio.create({ data: { ...dados, grupo, academiaId, ordem: Math.max(0, ...l.map((a) => a.ordem)) + 1 } });
    }
    if (!nova && !midia) continue;
    await tx.imagemAnuncio.deleteMany({ where: { anuncioId: copia.id } });
    if (base.imagem) await tx.imagemAnuncio.create({ data: { anuncioId: copia.id, dados: base.imagem.dados } });
    const erro = await copiarVideo(tx, base.video, academiaId, copia.id, agora);
    if (erro) throw new SemVideo(`${casa.nome}: ${erro}`);
  }
  return { ok: true, outras };
}
// Em quais outras unidades cada anúncio está, entre as que a pessoa cuida.
export async function ondeMais(banco, lista, academias) {
  const grupos = lista.map((a) => a.grupo).filter(Boolean), m = new Map();
  if (grupos.length && academias.length) for (const a of await banco.anuncio.findMany({ where: { grupo: { in: grupos }, academiaId: { in: academias } }, select: { grupo: true, academiaId: true } })) m.set(a.grupo, [...(m.get(a.grupo) ?? []), a.academiaId]);
  return m;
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

// Com `todas`, sai também das outras unidades que a pessoa cuida (ADS-26).
export const removerAnuncio = (banco, ator, { id, todas }) => travarGestao(banco, ator, async (tx) => {
  const a = await tx.anuncio.findFirst({ where: daCasa(ator, id) }), outras = [];
  if (!a) return { erro: NAO_ACHOU };
  if (todas === true && a.grupo) for (const x of await tx.anuncio.findMany({ where: { grupo: a.grupo, NOT: { id: a.id } }, orderBy: { academiaId: "asc" } })) {
    if (cuida(await acessoNa(tx, ator.id, x.academiaId))) { await tx.anuncio.delete({ where: { id: x.id } }); outras.push(x.academiaId); }
  }
  await tx.anuncio.delete({ where: { id: a.id } });
  return { ok: true, outras };
});
