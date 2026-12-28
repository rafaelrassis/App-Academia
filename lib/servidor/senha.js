import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derivar = promisify(scrypt);
const CUSTO = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

export async function gerarHash(senha) {
  const sal = randomBytes(16);
  const chave = await derivar(senha, sal, 32, CUSTO);
  return `${sal.toString("base64url")}.${chave.toString("base64url")}`;
}

// Sem hash para comparar, gasta o mesmo tempo: a demora não revela se a conta existe.
export async function conferirSenha(senha, hash) {
  const [sal, chave] = (hash ?? "").split(".").map((p) => Buffer.from(p, "base64url"));
  const feita = await derivar(senha, hash ? sal : Buffer.alloc(16), 32, CUSTO);
  return !!hash && timingSafeEqual(feita, chave);
}

export const hashCodigo = (codigo) => createHash("sha256").update(codigo).digest("hex");

// O código vai para a pessoa; o banco guarda só o hash.
export function novoCodigo() {
  const codigo = randomBytes(32).toString("base64url");
  return { codigo, hash: hashCodigo(codigo) };
}
