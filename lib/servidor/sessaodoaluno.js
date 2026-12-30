import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DURACAO_SESSAO } from "./acesso.js";
import { lerSessaoDeAluno } from "./area.js";
import { obterBanco } from "./banco.js";

// ARE-04: nome e caminho próprios. O cookie do aluno nem chega às telas da equipe.
const NOME = "aluno", LUGAR = { path: "/aluno" };
export const lerCodigoDoAluno = async () => (await cookies()).get(NOME)?.value;
export const guardarCodigoDoAluno = async (codigo) => (await cookies()).set(NOME, codigo, { ...LUGAR, httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: DURACAO_SESSAO / 1000 });
export const apagarCodigoDoAluno = async () => (await cookies()).delete({ name: NOME, ...LUGAR });
export const alunoAtual = cache(async () => { const codigo = await lerCodigoDoAluno(); return codigo ? lerSessaoDeAluno(obterBanco(), codigo) : null; });
export async function exigirAluno() { return (await alunoAtual()) ?? redirect("/aluno/entrar"); }
