import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

if (existsSync(".env")) process.loadEnvFile(".env");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Sem banco configurado, gerar o cliente e publicar o protótipo continuam funcionando.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
