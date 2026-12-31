import Link from "next/link";
import { redirect } from "next/navigation";
import { contaAtual } from "../../../../lib/servidor/sessao.js";
import { entrar } from "../../acoes";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { lerPagina } from "../../../../lib/servidor/vendas.js";
import Formulario from "../formulario";
import e from "../../sistema.module.css";

export const metadata = { referrer: "no-referrer" }; // pode carregar um convite

export default async function Entrar({ searchParams }) {
  if (await contaAtual()) redirect("/sistema");
  const { convite } = await searchParams;
  return (
    <Formulario
      acao={entrar}
      codigo={convite ? String(convite) : undefined}
      titulo="Entrar"
      texto={convite ? "Entre com a conta que você já tem para usar o convite." : "Acesse com a conta da sua academia."}
      botao="Entrar"
      campos={[
        { name: "email", rotulo: "E-mail", type: "email", autoComplete: "username", placeholder: "voce@academia.com.br" },
        { name: "senha", rotulo: "Senha", type: "password", autoComplete: "current-password" },
      ]}
    >
      <Link className={e.btn} href="/sistema/criar-conta">Criar conta</Link>
      <Link className={e.lk} href="/sistema/recuperar">Esqueci minha senha</Link>
      {(await lerPagina(obterBanco())).noAr && <a className={e.lk} href="/planos">Conhecer o Treino na TV e os planos</a>}
      <a className={e.lk} href="/sistema/tv">Esta tela é uma TV</a>
    </Formulario>
  );
}
