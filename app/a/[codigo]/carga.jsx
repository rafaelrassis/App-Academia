"use client";

import { useRef, useState } from "react";
import { mostraPeso } from "../../../lib/aluno.js";
import { anotar } from "./acoes";
import a from "../../t/[codigo]/aluno.module.css";

const dia = (d) => `${d.slice(8)}/${d.slice(5, 7)}`;

// ALN-09. Salva ao sair do campo. O mesmo exercício em dois blocos divide o valor, por isso ele vem de fora.
export default function Carga({ publico, chave, nome, valor, mudar, ultima }) {
  const [diz, setDiz] = useState(null); // { ok } ou { erro }
  const salvo = useRef(valor);
  const mandar = async () => {
    if (valor.trim() === salvo.current.trim()) return;
    const foi = valor;
    setDiz({ ok: "Salvando…" });
    let r;
    try { r = await anotar({ publico, chave, peso: foi }); } catch { r = { erro: "Sem internet. Toque fora do campo para tentar de novo." }; }
    if (r.ok) salvo.current = foi;
    setDiz(r.ok ? { ok: foi.trim() ? "Anotado" : "Apagado" } : r);
  };
  return (
    <div className={a.carga}>
      <label>Carga hoje<input value={valor} inputMode="decimal" maxLength={6} autoComplete="off" placeholder={ultima ? mostraPeso(ultima.peso) : ""} aria-label={`Carga de hoje em ${nome}, em quilos`} onChange={(ev) => { setDiz(null); mudar(ev.target.value); }} onBlur={mandar} onKeyDown={(ev) => { if (ev.key === "Enter") ev.currentTarget.blur(); }} />kg</label>
      <span role={diz?.erro ? "alert" : "status"} className={diz?.erro ? a.falha : a.mut}>{diz?.erro ?? diz?.ok ?? (ultima ? `Última: ${mostraPeso(ultima.peso)} kg em ${dia(ultima.dia)}` : "")}</span>
    </div>
  );
}
