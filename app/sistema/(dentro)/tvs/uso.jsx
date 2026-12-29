"use client";

import { useOptimistic, useState, useTransition } from "react";
import { USOS } from "../../../../lib/anuncio.js";
import { escolherUso } from "./acoes";
import e from "../../sistema.module.css";

const AJUDA = {
  tudo: "Segue a programação.",
  treino: "Segue a programação, sem anúncios.",
  propaganda: "Passa os anúncios. Se alguém enviar um treino ou iniciar uma aula, ela mostra e depois volta aos anúncios.",
};

// ADS-16
export default function Uso({ id, nome, uso, rotulo = "Esta TV passa" }) {
  const [vale, mostrar] = useOptimistic(uso);
  const [erro, setErro] = useState("");
  const [indo, comecar] = useTransition();
  const mudar = (novo) => comecar(async () => {
    setErro("");
    mostrar(novo);
    let r;
    try { r = await escolherUso(id, novo); } catch { r = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    if (r.erro) setErro(r.erro);
  });
  return (
    <label className={e.campo}>{rotulo}
      <select className={e.fld} value={vale} disabled={indo} aria-label={`A TV ${nome} passa`} onChange={(ev) => mudar(ev.target.value)}>{USOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
      <span className={e.peq}>{AJUDA[vale]}</span>
      {erro && <span className={e.erro} role="alert">{erro}</span>}
    </label>
  );
}
