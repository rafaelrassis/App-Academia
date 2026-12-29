"use client";

import { useActionState } from "react";
import { mudarConta } from "../../acoes";
import MostrarLink from "./link";
import e from "../../sistema.module.css";

export default function Convidar() {
  const [r, enviar, enviando] = useActionState(mudarConta, null);
  return (
    <>
      <form action={enviar}><button name="acao" value="convidar" className={e.pri} disabled={enviando}>{enviando ? "Aguarde…" : "Convidar professor"}</button></form>
      <p className={e.erro} role="alert">{r?.erro}</p>
      <MostrarLink link={r?.link} titulo="Convite pronto" mensagem="Crie sua conta de professor:" texto="Mande para uma pessoa só. Quem abrir cria a conta já aprovada, como professor. Vale 7 dias e uma única vez." />
    </>
  );
}
