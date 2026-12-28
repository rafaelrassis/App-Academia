// Roda na publicação, antes do build. Só em produção e com banco: prévias e o protótipo não tocam nele.
// Se a migração falhar, a publicação para e a versão anterior continua no ar.
import { execFileSync } from "node:child_process";
import { obterBanco } from "../lib/servidor/banco.js";
import { instalar } from "../lib/servidor/contas.js";

const e = process.env;
if (e.VERCEL_ENV === "production" && e.DATABASE_URL) {
  execFileSync("npx", ["prisma", "migrate", "deploy"], { stdio: "inherit" });
  const banco = obterBanco();
  try {
    if (await banco.academia.count()) console.log("Banco pronto.");
    else if (!e.GESTAO_SENHA) console.log("Banco pronto, mas sem academia: faltam ACADEMIA, GESTAO_NOME, GESTAO_EMAIL e GESTAO_SENHA.");
    else {
      await instalar(banco, { academia: e.ACADEMIA, nome: e.GESTAO_NOME, email: e.GESTAO_EMAIL, senha: e.GESTAO_SENHA });
      console.log("Academia e primeira conta de gestão criadas. Apague GESTAO_SENHA da Vercel.");
    }
  } finally {
    await banco.$disconnect();
  }
} else {
  console.log("Sem banco nesta publicação.");
}
