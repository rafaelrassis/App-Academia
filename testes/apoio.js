import { execFileSync } from "node:child_process";
import { basename } from "node:path";
import { criarBanco } from "../lib/servidor/banco.js";
import { instalar } from "../lib/servidor/contas.js";

// Um banco por arquivo de teste, para rodarem ao mesmo tempo. O migrate cria o banco se faltar.
const arquivo = basename(process.argv[1]).replace(/\W.*$/, "");
const servidor = process.env.SERVIDOR_TESTE ?? "postgresql://academia:academia@localhost:5432";
// Os testes apagam tudo: o nome fixo com final _teste protege os outros bancos.
const URL_TESTE = `${servidor}/academia_${arquivo}_teste`;

export const banco = criarBanco(URL_TESTE);
export const SENHA = "senha-boa-1";
export const MIN = 60_000;

export function migrar() {
  execFileSync("npx", ["prisma", "migrate", "deploy"], { env: { ...process.env, DATABASE_URL: URL_TESTE }, stdio: "pipe" });
}

export async function limpar() {
  await banco.tentativaLogin.deleteMany();
  await banco.codigoTV.deleteMany();
  await banco.tV.deleteMany();
  await banco.aula.deleteMany();
  await banco.treino.deleteMany();
  await banco.importacao.deleteMany();
  await banco.blocoSalvo.deleteMany();
  await banco.anuncio.deleteMany();
  await banco.fotoExercicio.deleteMany();
  await banco.conta.deleteMany();
  await banco.academia.updateMany({ data: { planoId: null } });
  await banco.academia.deleteMany();
}

export async function comGestao() {
  await limpar();
  return instalar(banco, { academia: "Academia Um", nome: "Helena Dias", email: "helena@um.com", senha: SENHA });
}

export function caixa() {
  const cartas = [];
  const enviar = async (c) => { cartas.push(c); };
  const codigo = (n = -1) => new URL(cartas.at(n).texto.match(/https?:\S+/)[0]).searchParams.get("codigo");
  return { cartas, enviar, codigo };
}
