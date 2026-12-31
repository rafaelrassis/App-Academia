"use client";

import { useActionState } from "react";
import Aceite from "../../termos/aceite";
import e from "../sistema.module.css";

export function Campo({ rotulo, ...resto }) {
  return <label className={e.campo}>{rotulo}<input className={e.fld} required {...resto} /></label>;
}

// Formulário com título, erro e a tela de "pronto" que aparece no lugar dele.
export default function Formulario({ acao, titulo, texto, botao, campos = [], codigo, pronto, aceite = false, children }) {
  const [r, enviar, enviando] = useActionState(acao, null);
  if (r?.ok) return <div className={e.cartao} role="status" style={{ padding: 0 }}>{pronto}</div>;
  return (
    <form action={enviar} className={e.cartao} style={{ padding: 0 }}>
      <div><h1>{titulo}</h1>{texto && <p className={e.mut}>{texto}</p>}</div>
      {codigo !== undefined && <input type="hidden" name="codigo" value={codigo} />}
      {campos.map((c) => <Campo key={c.name} defaultValue={r?.[c.name] ?? ""} {...c} />)}
      {aceite && <Aceite classe={e.op} />}
      <p className={e.erro} role="alert">{r?.erro}</p>
      <button className={e.pri} disabled={enviando}>{enviando ? "Aguarde…" : botao}</button>
      {children}
    </form>
  );
}
