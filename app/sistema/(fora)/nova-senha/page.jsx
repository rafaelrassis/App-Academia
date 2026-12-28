import Link from "next/link";
import { trocarSenha } from "../../acoes";
import Formulario from "../formulario";
import e from "../../sistema.module.css";

export default async function NovaSenha({ searchParams }) {
  const { codigo } = await searchParams;
  return (
    <Formulario
      acao={trocarSenha}
      codigo={String(codigo ?? "")}
      titulo="Nova senha"
      texto="Ao salvar, sua conta sai dos outros aparelhos."
      botao="Salvar senha"
      campos={[{ name: "senha", rotulo: "Senha, com pelo menos 8 caracteres", type: "password", autoComplete: "new-password", minLength: 8 }]}
      pronto={<><h1>Senha salva</h1><p className={e.mut}>Entre com a senha nova.</p><Link className={e.btn} href="/sistema/entrar">Ir para entrar</Link></>}
    >
      <Link className={e.lk} href="/sistema/recuperar">Pedir outro link</Link>
    </Formulario>
  );
}
