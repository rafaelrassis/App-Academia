import Link from "next/link";
import { temEmail } from "../../../../lib/servidor/correio.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { legalNoAr } from "../../../../lib/servidor/legal.js";
import { academiaDoCadastro } from "../../../../lib/servidor/unidades.js";
import { SEM_UNIDADE } from "../../../../lib/servidor/acesso.js";
import { criarConta } from "../../acoes";
import Formulario from "../formulario";
import e from "../../sistema.module.css";

export default async function CriarConta({ searchParams }) {
  const { a: unidade } = await searchParams, academia = await academiaDoCadastro(obterBanco(), unidade); // UNI-07
  const comEmail = temEmail(); // ACE-23
  const voltar = <Link className={e.lk} href="/sistema/entrar">Voltar para entrar</Link>;
  if (!academia) return <div className={e.cartao} style={{ padding: 0 }}><h1>{unidade ? "Link sem validade" : "Criar conta"}</h1><p className={e.mut}>{SEM_UNIDADE}</p>{voltar}</div>;
  return (
    <Formulario
      acao={criarConta}
      aceite={!comEmail && !!(await legalNoAr(obterBanco()))}
      codigo={unidade ? String(unidade) : undefined}
      titulo="Criar conta"
      texto={`${academia.nome}. ${comEmail ? "Depois de confirmar o e-mail, a gestão aprova o seu acesso." : "A gestão aprova o seu acesso."}`}
      botao="Criar conta"
      campos={[
        { name: "nome", rotulo: "Nome", autoComplete: "name", maxLength: 80 },
        { name: "email", rotulo: "E-mail", type: "email", autoComplete: "username" },
        { name: "senha", rotulo: "Senha, com pelo menos 8 caracteres", type: "password", autoComplete: "new-password", minLength: 8 },
      ]}
      pronto={!comEmail ? <><h1>Pedido enviado</h1><p className={e.mut}>Avise a gestão da academia. Depois da aprovação, entre com o seu e-mail e a sua senha.</p>{voltar}</> : <><h1>Veja seu e-mail</h1><p className={e.mut}>Enviamos uma mensagem com o próximo passo. Se não chegar em alguns minutos, olhe o spam.</p>{voltar}</>}
    >
      {voltar}
    </Formulario>
  );
}
