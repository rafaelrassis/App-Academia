"use client";

import { useRef, useState } from "react";
import e from "../../sistema.module.css";

// UNI-07
export default function Cadastro({ link }) {
  const campo = useRef(null);
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    campo.current.select();
    try { await navigator.clipboard.writeText(link); } catch { document.execCommand("copy"); }
    setCopiado(true);
  };
  return (
    <section className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }}>
      <div><h2>Link de cadastro</h2><p className={`${e.mut} ${e.peq}`}>Pode ficar no grupo dos professores. Quem abrir pede acesso a esta unidade, e você aprova aqui. Para já entrar aprovado, use Convidar professor.</p></div>
      <div className={e.duplo} style={{ alignItems: "end" }}>
        <label className={e.campo}>Link<input ref={campo} className={e.fld} readOnly value={link} onFocus={(ev) => ev.target.select()} /></label>
        <button type="button" className={e.btn} onClick={copiar}>{copiado ? "Copiado" : "Copiar link"}</button>
      </div>
    </section>
  );
}
