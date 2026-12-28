import Link from "next/link";
import { redirect } from "next/navigation";
import { contaAtual } from "../../../../lib/servidor/sessao.js";
import { entrar } from "../../acoes";
import Formulario from "../formulario";
import e from "../../sistema.module.css";

export default async function Entrar() {
  if (await contaAtual()) redirect("/sistema");
  return (
    <Formulario
      acao={entrar}
      titulo="Entrar"
      texto="Acesse com a conta da sua academia."
      botao="Entrar"
      campos={[
        { name: "email", rotulo: "E-mail", type: "email", autoComplete: "username", placeholder: "voce@academia.com.br" },
        { name: "senha", rotulo: "Senha", type: "password", autoComplete: "current-password" },
      ]}
    >
      <Link className={e.btn} href="/sistema/criar-conta">Criar conta</Link>
      <Link className={e.lk} href="/sistema/recuperar">Esqueci minha senha</Link>
      <Link className={e.lk} href="/sistema/conectar">Esta tela é uma TV</Link>
    </Formulario>
  );
}
