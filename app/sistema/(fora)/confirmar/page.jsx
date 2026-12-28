import Link from "next/link";
import { confirmarEmail } from "../../acoes";
import Formulario from "../formulario";
import e from "../../sistema.module.css";

// Pede um toque: antivírus de e-mail abre links sozinho e gastaria o uso único.
export default async function Confirmar({ searchParams }) {
  const { codigo } = await searchParams;
  const entrar = <Link className={e.btn} href="/sistema/entrar">Ir para entrar</Link>;
  return (
    <Formulario
      acao={confirmarEmail}
      codigo={String(codigo ?? "")}
      titulo="Confirme seu e-mail"
      texto="Com isso, seu pedido de acesso vai para a gestão da academia."
      botao="Confirmar e-mail"
      pronto={<><h1>E-mail confirmado</h1><p className={e.mut}>Seu pedido está com a gestão. Avisaremos a resposta por e-mail.</p>{entrar}</>}
    />
  );
}
