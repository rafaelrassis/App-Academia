"use client";

import { useState } from "react";
import { pedir } from "./acoes";
import p from "./planos.module.css";

export default function Pedir({ de, noAr, politica }) {
  const [indo, setIndo] = useState(false), [erro, setErro] = useState(""), [foi, setFoi] = useState(false);
  const mandar = async (ev) => {
    ev.preventDefault();
    if (!noAr) return setErro("Esta é a prévia. O formulário funciona quando a página estiver no ar.");
    const d = { ...Object.fromEntries(new FormData(ev.currentTarget)), de };
    setIndo(true); setErro("");
    let r;
    try { r = await pedir(d); } catch { r = { erro: "Não enviou. Confira a internet e tente de novo." }; }
    setIndo(false);
    if (r.erro) setErro(r.erro); else setFoi(true);
  };
  if (foi) return <p role="status" className={p.pronto}>Pedido enviado. Vamos chamar você no WhatsApp com o link da sua academia.</p>;
  return (
    <form className={p.form} onSubmit={mandar}>
      <label>Nome da academia<input name="academia" required maxLength={60} autoComplete="organization" /></label>
      <label>Seu nome<input name="nome" required maxLength={80} autoComplete="name" /></label>
      <label>WhatsApp<input name="telefone" type="tel" required maxLength={25} autoComplete="tel" placeholder="(11) 99999-8888" /></label>
      <label className={p.nao} aria-hidden="true">Apelido<input name="apelido" tabIndex={-1} autoComplete="off" /></label>
      <p className={p.mut}>Usamos estes dados só para falar com você sobre o teste.{politica && <> <a href="/privacidade" target="_blank">Política de privacidade</a></>}</p>
      {erro && <p className={p.falha} role="alert">{erro}</p>}
      <button className={p.pri} disabled={indo}>{indo ? "Enviando…" : "Pedir teste grátis"}</button>
    </form>
  );
}
