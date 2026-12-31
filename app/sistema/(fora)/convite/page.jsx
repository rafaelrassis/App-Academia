import Link from "next/link";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { legalNoAr } from "../../../../lib/servidor/legal.js";
import { lerConvite } from "../../../../lib/servidor/contas.js";
import { contaAtual } from "../../../../lib/servidor/sessao.js";
import { aceitarConvite, usarConvite } from "../../acoes";
import Formulario from "../formulario";
import e from "../../sistema.module.css";

export const metadata = { referrer: "no-referrer" }; // o endereço carrega o convite

// ACE-25
export default async function Convite({ searchParams }) {
  const codigo = String((await searchParams).codigo ?? "");
  const c = await lerConvite(obterBanco(), codigo);
  const entrar = <Link className={e.lk} href={`/sistema/entrar?convite=${encodeURIComponent(codigo)}`}>Já tenho conta</Link>;
  if (!c) return <div className={e.cartao} style={{ padding: 0 }}><h1>Convite sem validade</h1><p className={e.mut}>Ele venceu ou já foi usado. Peça outro para a gestão da academia.</p>{entrar}</div>;
  const eu = await contaAtual(), gestao = c.papel === "GESTAO", como = gestao ? "gestão" : c.soEdita ? "professor que só edita: monta treinos, mas não envia para a TV" : "professor";
  if (eu) { // UNI-06
    return (
      <Formulario acao={usarConvite} codigo={codigo} titulo={`Entrar na ${c.academia}`} texto={`Você está com a conta de ${eu.nome} (${eu.email}). Com este convite, ela também entra na ${c.academia}, como ${como}. O que você já tem não muda.`} botao="Aceitar convite" campos={[]}>
        <Link className={e.lk} href="/sistema">Agora não</Link>
      </Formulario>
    );
  }
  return (
    <Formulario
      acao={aceitarConvite}
      aceite={!!(await legalNoAr(obterBanco()))}
      codigo={codigo}
      titulo={gestao ? "Criar conta de gestão" : "Criar conta de professor"}
      texto={`Convite da academia ${c.academia}. Seu acesso já está aprovado${c.soEdita ? ", como quem só edita: monta treinos, mas não envia para a TV" : ""}.`}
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
