"use client";

import { useOptimistic, useState, useTransition } from "react";
import { escolherJuntos } from "./acoes";
import e from "../../sistema.module.css";

// PRO-22
export default function Juntos({ id, nome, juntos }) {
  const [vale, mostrar] = useOptimistic(juntos);
  const [erro, setErro] = useState("");
  const [indo, comecar] = useTransition();
  const mudar = (novo) => comecar(async () => {
    setErro("");
    mostrar(novo);
    let r;
    try { r = await escolherJuntos(id, novo); } catch { r = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    if (r.erro) setErro(r.erro);
  });
  return (
    <fieldset className={e.quando} style={{ gridTemplateColumns: "1fr" }}>
      <legend>Na TV {nome}</legend>
      {[[false, "Um de cada vez", "Letra maior. O aluno espera a vez do treino dele"], [true, "Lado a lado", "Até 3 treinos na mesma tela. Se não couber com letra boa, volta a um de cada vez"]].map(([v, t, ajuda]) => (
        <label key={t} className={e.op}><input type="radio" name={`juntos-${id}`} checked={vale === v} disabled={indo} onChange={() => mudar(v)} /><span className={e.quem} style={{ flexBasis: 0 }}><b>{t}</b><span className={`${e.mut} ${e.peq}`}>{ajuda}</span></span></label>
      ))}
      <p className={e.erro} role="alert">{erro}</p>
    </fieldset>
  );
}
