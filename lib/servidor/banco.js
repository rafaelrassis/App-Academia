import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

export function criarBanco(url) {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
}

// Criado só no primeiro uso: publicar o protótipo não exige banco.
export function obterBanco() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não configurada.");
  globalThis.__banco ??= criarBanco(process.env.DATABASE_URL);
  return globalThis.__banco;
}
