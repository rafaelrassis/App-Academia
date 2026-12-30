"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { usePedido } from "../../sistema/(dentro)/pedido";
import { conferir, pagar } from "./acoes";
import a from "../../t/[codigo]/aluno.module.css";

export function Online({ id, segundo }) {
  const { pede, erro, indo } = usePedido(), [foi, setFoi] = useState(false);
  return <><button type="button" className={segundo ? a.zerar : a.pri} disabled={indo || foi} onClick={() => pede(() => pagar(id), (r) => { setFoi(true); location.assign(r.url); })}>{indo || foi ? "Abrindo…" : "Pagar com Pix ou cartão"}</button><p className={a.mut}>Abre a página do Mercado Pago. A confirmação é sozinha.</p>{erro && <p role="alert" className={a.falha}>{erro}</p>}</>;
}
export function Copiar({ pix }) {
  const campo = useRef(null), [foi, setFoi] = useState(false);
  const copiar = async () => { campo.current.select(); try { await navigator.clipboard.writeText(pix); } catch { document.execCommand("copy"); } setFoi(true); };
  return <><label className={a.campo}>Pix copia e cola<input ref={campo} readOnly value={pix} onFocus={(ev) => ev.target.select()} /></label><button type="button" className={a.pri} onClick={copiar}>Copiar código</button><p role="status" className={a.mut}>{foi ? "Código copiado. Cole no app do seu banco." : "Aponte o app do banco para o código, ou copie e cole. A academia confere e marca como paga."}</p></>;
}
// PAG-05: a volta da página de pagamento.
export function Volta({ id, pagamento }) {
  const { pede, erro, indo } = usePedido(), router = useRouter(), uma = useRef(false);
  useEffect(() => { if (uma.current) return; uma.current = true; pede(() => conferir(id, pagamento), () => router.refresh()); });
  return <p role={erro ? "alert" : "status"} className={erro ? a.falha : a.mut}>{erro || (indo ? "Conferindo o pagamento…" : "Se você acabou de pagar, a confirmação pode levar alguns minutos. Não pague de novo.")}</p>;
}
