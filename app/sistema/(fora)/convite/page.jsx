import Link from "next/link";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { lerConvite } from "../../../../lib/servidor/contas.js";
import { aceitarConvite } from "../../acoes";
import Formulario from "../formulario";
import e from "../../sistema.module.css";

export const metadata = { referrer: "no-referrer" }; // o endereço carrega o convite

// ACE-25
export default async function Convite({ searchParams }) {
  const codigo = String((await searchParams).codigo ?? "");
  const c = await lerConvite(obterBanco(), codigo);
  const entrar = <Link className={e.lk} href="/sistema/entrar">Já tenho conta</Link>;
  if (!c) return <div className={e.cartao} style={{ padding: 0 }}><h1>Convite sem validade</h1><p className={e.mut}>Ele venceu ou já foi usado. Peça outro para a gestão da academia.</p>{entrar}</div>;
  return (
    <Formulario
      acao={aceitarConvite}
      codigo={codigo}
      titulo="Criar conta de professor"
      texto={`Convite da academia ${c.academia}. Seu acesso já está aprovado.`}
      botao="Criar conta"
      campos={[
        { name: "nome", rotulo: "Nome", autoComplete: "name", maxLength: 80 },
        { name: "email", rotulo: "E-mail", type: "email", autoComplete: "username" },
        { name: "senha", rotulo: "Senha, com pelo menos 8 caracteres", type: "password", autoComplete: "new-password", minLength: 8 },
      ]}
      pronto={<><h1>Conta criada</h1><p className={e.mut}>Entre com o seu e-mail e a sua senha.</p><Link className={e.btn} href="/sistema/entrar">Ir para entrar</Link></>}
    >
      {entrar}
    </Formulario>
  );
}
