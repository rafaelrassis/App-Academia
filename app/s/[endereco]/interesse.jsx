"use client";

import { useState } from "react";
import { LIMITE_ALUNO } from "../../../lib/aluno.js";
import { LIMITE_SITE } from "../../../lib/site.js";
import { pedir } from "./acoes";
import p from "./site.module.css";

// SIT-07
export default function Interesse({ endereco, academia, noAr, politica }) {
  const [indo, setIndo] = useState(false);
  const [erro, setErro] = useState("");
  const [foi, setFoi] = useState(false);
  const mandar = async (ev) => {
    ev.preventDefault();
    if (!noAr) return setErro("Esta é a prévia. O formulário funciona quando o site estiver no ar.");
    const f = new FormData(ev.currentTarget);
    setIndo(true); setErro("");
    let r;
    try { r = await pedir({ endereco, ...Object.fromEntries(["nome", "telefone", "mensagem", "apelido"].map((k) => [k, f.get(k)])) }); } catch { r = { erro: "Não enviou. Confira a internet e tente de novo." }; }
    setIndo(false);
    if (r.erro) setErro(r.erro); else setFoi(true);
  };
  return (
    <section className={p.larga} id="quero">
      <h2>Quero treinar aqui</h2>
      {foi ? <p role="status">Pedido enviado. A academia vai chamar você no WhatsApp.</p> : (
        <form className={p.form} onSubmit={mandar}>
          <label>Nome<input name="nome" required maxLength={LIMITE_ALUNO.nome} autoComplete="name" /></label>
          <label>WhatsApp<input name="telefone" type="tel" required maxLength={25} autoComplete="tel" placeholder="(11) 99999-8888" /></label>
          <label className={p.toda}>Mensagem (opcional)<textarea name="mensagem" maxLength={LIMITE_SITE.mensagem} rows={3} placeholder="Horário que prefere, o que procura" /></label>
          <label className={p.nao} aria-hidden="true">Apelido<input name="apelido" tabIndex={-1} autoComplete="off" /></label>
          <p className={`${p.mut} ${p.toda}`}>A {academia} usa estes dados só para falar com você. Não escreva informações de saúde.{politica && <> <a href="/privacidade" target="_blank">Política de privacidade</a></>}</p>
          {erro && <p className={`${p.falha} ${p.toda}`} role="alert">{erro}</p>}
          <button disabled={indo}>{indo ? "Enviando…" : "Quero que me chamem"}</button>
        </form>
      )}
    </section>
  );
}
