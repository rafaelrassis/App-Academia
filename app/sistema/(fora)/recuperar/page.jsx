import Link from "next/link";
import { temEmail } from "../../../../lib/servidor/correio.js";
import { recuperar } from "../../acoes";
import Formulario from "../formulario";
import e from "../../sistema.module.css";

export default function Recuperar() {
  const voltar = <Link className={e.lk} href="/sistema/entrar">Voltar para entrar</Link>;
  if (!temEmail()) {
    return <div className={e.cartao} style={{ padding: 0 }}><h1>Recuperar senha</h1><p className={e.mut}>O envio de e-mail ainda não está ligado. Fale com a gestão da academia.</p>{voltar}</div>;
  }
  return (
    <Formulario
      acao={recuperar}
      titulo="Recuperar senha"
      texto="Informe seu e-mail e enviaremos um link para criar outra senha."
      botao="Enviar link"
      campos={[{ name: "email", rotulo: "E-mail", type: "email", autoComplete: "username" }]}
      pronto={<><h1>Veja seu e-mail</h1><p className={e.mut}>Se este e-mail tiver conta, o link chega em alguns minutos e vale 1 hora.</p>{voltar}</>}
    >
      {voltar}
    </Formulario>
  );
}
