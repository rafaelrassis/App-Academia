// Vídeo do anúncio (ADS-20 a 22). Vem do aparelho em pedaços, porque uma chamada não leva mais de 4 MB, e a TV também busca em pedaços.
import { LIMITE_VIDEO as L } from "../anuncio.js";
import { travarGestao } from "./contas.js";

const texto = (v) => (typeof v === "string" ? v : "");
const SUMIU = "O envio do vídeo se perdeu. Escolha o vídeo de novo.";
const tamanho = (v, n) => (n < v.partes - 1 ? L.pedaco : v.bytes - (v.partes - 1) * L.pedaco);

export const comecarVideo = (banco, ator, { bytes }, { agora = new Date() } = {}) => travarGestao(banco, ator, async (tx) => {
  if (!Number.isInteger(bytes) || bytes < 1000 || bytes > L.bytes) return { erro: "Este vídeo ficou pesado demais. Escolha um mais curto." };
  // O que começou e ninguém salvou.
  await tx.videoAnuncio.deleteMany({ where: { academiaId: ator.academiaId, anuncioId: null, criadoEm: { lt: new Date(agora.getTime() - 60 * 60_000) } } });
  if (await tx.videoAnuncio.count({ where: { academiaId: ator.academiaId, anuncioId: null } }) >= 5) return { erro: "Há vídeos demais esperando. Tente de novo daqui a uma hora." };
  const { id } = await tx.videoAnuncio.create({ data: { academiaId: ator.academiaId, bytes, partes: Math.ceil(bytes / L.pedaco), criadoEm: agora } });
  return { ok: true, id };
});

// Repetir um pedaço que já chegou não estraga nada.
export async function mandarPedaco(banco, ator, { id, n, dados }) {
  if (ator.papel !== "GESTAO") return { erro: "Só a gestão muda os anúncios." };
  const v = await banco.videoAnuncio.findFirst({ where: { id: texto(id), academiaId: ator.academiaId, anuncioId: null } });
  if (!v) return { erro: SUMIU };
  if (!Number.isInteger(n) || n < 0 || n >= v.partes || typeof dados !== "string" || dados.length > L.pedaco * 1.4) return { erro: SUMIU };
  const b = Buffer.from(dados, "base64");
  if (b.length !== tamanho(v, n)) return { erro: SUMIU };
  if (n === 0) {
    const tipo = b.toString("latin1", 4, 8) === "ftyp" ? "video/mp4" : b.readUInt32BE(0) === 0x1a45dfa3 ? "video/webm" : null;
    if (!tipo) return { erro: "Este arquivo não é um vídeo que a TV abre. Use um MP4." };
    await banco.videoAnuncio.update({ where: { id: v.id }, data: { tipo } });
  }
  await banco.pedacoDeVideo.upsert({ where: { videoId_n: { videoId: v.id, n } }, create: { videoId: v.id, n, dados: b }, update: { dados: b } });
  return { ok: true };
}

// Dentro da transação de salvarAnuncio. Devolve `erro`, ou nada.
export async function prenderVideo(tx, ator, id, anuncioId) {
  const v = await tx.videoAnuncio.findFirst({ where: { id: texto(id), academiaId: ator.academiaId, anuncioId: null }, include: { _count: { select: { pedacos: true } } } });
  if (!v?.tipo || v._count.pedacos !== v.partes) return SUMIU;
  await tx.videoAnuncio.deleteMany({ where: { anuncioId } });
  if (await tx.videoAnuncio.count({ where: { academiaId: ator.academiaId, NOT: { anuncioId: null } } }) >= L.quantos) return `A academia pode ter até ${L.quantos} anúncios com vídeo. Tire o vídeo de algum.`;
  await tx.videoAnuncio.update({ where: { id: v.id }, data: { anuncioId } });
}

// ADS-25: o vídeo do anúncio em outra unidade, copiado dentro do banco. Sem `video`, só tira o que havia.
export async function copiarVideo(tx, video, academiaId, anuncioId, agora) {
  await tx.videoAnuncio.deleteMany({ where: { anuncioId } });
  if (!video) return;
  if (await tx.videoAnuncio.count({ where: { academiaId, NOT: { anuncioId: null } } }) >= L.quantos) return `já tem ${L.quantos} anúncios com vídeo. Tire o vídeo de algum, ou desmarque essa unidade.`;
  const { id } = await tx.videoAnuncio.create({ data: { academiaId, anuncioId, tipo: video.tipo, bytes: video.bytes, partes: video.partes, criadoEm: agora } });
  await tx.$executeRaw`INSERT INTO "PedacoDeVideo" ("videoId", n, dados) SELECT ${id}, n, dados FROM "PedacoDeVideo" WHERE "videoId" = ${video.id}`;
}

export async function lerPedaco(banco, id, n) {
  const p = Number.isInteger(n) && n >= 0 && n < 100 ? await banco.pedacoDeVideo.findFirst({ where: { videoId: texto(id), n, video: { NOT: { anuncioId: null } } }, include: { video: { select: { tipo: true } } } }) : null;
  return p && { dados: p.dados, tipo: p.video.tipo };
}
