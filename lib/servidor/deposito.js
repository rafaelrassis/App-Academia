// Onde os backups ficam (BKP-02): o Vercel Blob privado. No computador, uma pasta em BACKUP_PASTA.
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const naVercel = {
  // Em partes, para não segurar o arquivo inteiro na memória.
  async guardar(caminho, fluxo) { const { put } = await import("@vercel/blob"); await put(caminho, fluxo, { access: "private", multipart: true, contentType: "application/gzip" }); },
  async abrir(caminho) { const { get } = await import("@vercel/blob"), r = await get(caminho, { access: "private", useCache: false }); return r?.stream ?? null; },
  async apagar(caminho) { const { del } = await import("@vercel/blob"); await del(caminho); },
};
export const naPasta = (pasta) => ({
  async guardar(caminho, fluxo) { const a = join(pasta, caminho); await mkdir(dirname(a), { recursive: true }); await pipeline(fluxo, createWriteStream(a)); },
  async abrir(caminho) { return Readable.toWeb(createReadStream(join(pasta, caminho))); },
  async apagar(caminho) { await rm(join(pasta, caminho), { force: true }); },
});

export function obterDeposito() {
  if (process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN) return naVercel;
  return process.env.BACKUP_PASTA ? naPasta(process.env.BACKUP_PASTA) : null;
}
