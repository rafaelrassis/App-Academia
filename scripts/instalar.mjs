// Cria a academia e a primeira conta de gestão (ACE-21). Uso:
//   ACADEMIA="Minha Academia" GESTAO_NOME="Nome" GESTAO_EMAIL="email" GESTAO_SENHA="senha" npm run instalar
import { existsSync } from "node:fs";
import { obterBanco } from "../lib/servidor/banco.js";
import { instalar } from "../lib/servidor/contas.js";

if (existsSync(".env")) process.loadEnvFile(".env");
const e = process.env;
try {
  const c = await instalar(obterBanco(), { academia: e.ACADEMIA, nome: e.GESTAO_NOME, email: e.GESTAO_EMAIL, senha: e.GESTAO_SENHA });
  console.log(`Pronto. Entre em /sistema com ${c.email}.`);
} catch (erro) {
  console.error(erro.message);
  process.exitCode = 1;
} finally {
  await globalThis.__banco?.$disconnect();
}
