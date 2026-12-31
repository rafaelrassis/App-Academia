import { redirect } from "next/navigation";
import { temEmail } from "../../../lib/servidor/correio.js";
import { alunoAtual } from "../../../lib/servidor/sessaodoaluno.js";
import Recuperar from "./recuperar";
import a from "../../t/[codigo]/aluno.module.css";

export const metadata = { title: "Recuperar senha", robots: { index: false } };

// ARE-11
export default async function Pagina() {
  if (await alunoAtual()) redirect("/aluno");
  return (
    <main className={a.pg} style={{ "--acc": "#ff5c1a" }}>
      <h1>Recuperar senha</h1>
      {temEmail() ? <Recuperar /> : <p className={a.mut}>O envio de e-mail ainda não está ligado. Peça um link novo para o seu professor.</p>}
      <a href="/aluno/entrar" style={{ color: "#f5f6f7" }}>Voltar para entrar</a>
    </main>
  );
}
