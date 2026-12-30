"use client";

import { useRef, useState } from "react";
import e from "../../sistema.module.css";

export default function Pagar({ mes, valor, pix, qr }) {
  const dlg = useRef(null), campo = useRef(null);
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    campo.current.select();
    try { await navigator.clipboard.writeText(pix); } catch { document.execCommand("copy"); }
    setCopiado(true);
  };
  return (
    <>
      <button type="button" className={e.pri} aria-label={`Pagar com Pix: ${mes}`} onClick={() => { setCopiado(false); dlg.current.showModal(); }}>Pagar com Pix</button>
      <dialog ref={dlg} className={e.dlg} aria-label={`Pagar ${mes}`}>
        <form method="dialog">
          <h2>{mes}, {valor}</h2>
          <svg className={e.pixQr} viewBox={`-3 -3 ${qr.n + 6} ${qr.n + 6}`} shapeRendering="crispEdges" role="img" aria-label="QR code do Pix"><path fill="#fff" d={`M-3-3h${qr.n + 6}v${qr.n + 6}H-3z`} /><path d={qr.d} /></svg>
          <label className={e.campo}>Pix copia e cola<input ref={campo} className={e.fld} readOnly value={pix} onFocus={(ev) => ev.target.select()} /></label>
          <p className={`${e.mut} ${e.peq}`} role="status">{copiado ? "Código copiado. Cole no app do seu banco." : "Aponte o app do banco para o código, ou copie e cole."}</p>
          <div className={e.lin}><button className={e.btn}>Fechar</button><button type="button" className={e.pri} onClick={copiar}>Copiar código</button></div>
        </form>
      </dialog>
    </>
  );
}
