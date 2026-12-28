import Link from "next/link";
import { recuperar } from "../../acoes";
import Formulario from "../formulario";
import e from "../../sistema.module.css";

export default function Recuperar() {
  const voltar = <Link className={e.lk} href="/sistema/entrar">Voltar para entrar</Link>;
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
