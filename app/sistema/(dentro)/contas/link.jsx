"use client";

import { useEffect, useRef, useState } from "react";
import e from "../../sistema.module.css";

// ACE-25 e 26: o link aparece uma vez só, porque o servidor guarda apenas a impressão dele.
export default function MostrarLink({ link, titulo, texto, mensagem }) {
  const dlg = useRef(null), campo = useRef(null);
  const [copiado, setCopiado] = useState(false);
  useEffect(() => { if (link) { setCopiado(false); dlg.current.showModal(); } }, [link]);
  const copiar = async () => {
    campo.current.select();
    try { await navigator.clipboard.writeText(link); } catch { document.execCommand("copy"); }
    setCopiado(true);
  };
  if (!link) return null;
  return (
    <dialog ref={dlg} className={e.dlg} aria-labelledby="link-t">
      <form method="dialog">
        <h2 id="link-t">{titulo}</h2>
        <p className={e.mut}>{texto}</p>
        <label className={e.campo}>Link<input ref={campo} className={e.fld} readOnly value={link} onFocus={(ev) => ev.target.select()} /></label>
        <p role="status" className={e.peq}>{copiado ? "Link copiado." : "Feche só depois de mandar: ele não aparece de novo."}</p>
        <div className={e.lin}>
          <button className={e.btn}>Fechar</button>
          <a className={e.btn} href={`https://wa.me/?text=${encodeURIComponent(`${mensagem} ${link}`)}`} target="_blank" rel="noreferrer">Mandar no WhatsApp</a>
          <button type="button" className={e.pri} onClick={copiar}>Copiar link</button>
        </div>
      </form>
    </dialog>
  );
}
