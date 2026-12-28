import Link from "next/link";
import { criarConta } from "../../acoes";
import Formulario from "../formulario";
import e from "../../sistema.module.css";

export default function CriarConta() {
  const voltar = <Link className={e.lk} href="/sistema/entrar">Voltar para entrar</Link>;
  return (
    <Formulario
      acao={criarConta}
      titulo="Criar conta"
      texto="Depois de confirmar o e-mail, a gestão da academia aprova o seu acesso."
      botao="Criar conta"
      campos={[
        { name: "nome", rotulo: "Nome", autoComplete: "name", maxLength: 80 },
        { name: "email", rotulo: "E-mail", type: "email", autoComplete: "username" },
        { name: "senha", rotulo: "Senha, com pelo menos 8 caracteres", type: "password", autoComplete: "new-password", minLength: 8 },
      ]}
      pronto={<><h1>Veja seu e-mail</h1><p className={e.mut}>Enviamos uma mensagem com o próximo passo. Se não chegar em alguns minutos, olhe o spam.</p>{voltar}</>}
    >
      {voltar}
    </Formulario>
  );
}
