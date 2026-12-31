import { redirect } from "next/navigation";
import { alunoAtual } from "../../../lib/servidor/sessaodoaluno.js";
import Formulario from "../formulario";
import { temEmail } from "../../../lib/servidor/correio.js";
import Rodape from "../../termos/rodape";
import a from "../../t/[codigo]/aluno.module.css";

export const metadata = { title: "Área do aluno", robots: { index: false } };

export default async function Entrar() {
  if (await alunoAtual()) redirect("/aluno");
  return (
    <main className={a.pg} style={{ "--acc": "#ff5c1a" }}>
      <h1>Área do aluno</h1>
      <p className={a.mut}>Entre para ver sua ficha, seu histórico e suas mensalidades.</p>
      <Formulario />
      {temEmail() && <a href="/aluno/recuperar" style={{ color: "#f5f6f7" }}>Esqueci minha senha</a>}
      <p className={a.mut}>{temEmail() ? "Primeira vez?" : "Primeira vez ou esqueceu a senha?"} Peça o link de login para o seu professor. É da equipe da academia? <a href="/sistema/entrar" style={{ color: "#f5f6f7" }}>Entre por aqui</a>.</p>
      <Rodape />
    </main>
  );
}
