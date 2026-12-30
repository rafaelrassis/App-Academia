"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { salvarDaTV } from "./acoes";
import e from "../../sistema.module.css";

// APA-18
export default function Seguir({ tv, nome, visual, volta }) {
  const [erro, setErro] = useState("");
  const [indo, setIndo] = useState(false);
  const router = useRouter();
  const vai = async () => {
    setIndo(true); setErro("");
    let r;
    try { r = await salvarDaTV({ tv, ...(!volta && { visual }) }); } catch { r = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    setIndo(false);
    if (r.erro) setErro(r.erro); else router.refresh();
  };
  const botao = <button type="button" className={volta ? e.btn : e.pri} disabled={indo} onClick={vai}>{indo ? "Aguarde…" : volta ? "Voltar a seguir a academia" : "Dar aparência própria"}</button>;
  if (volta) return <div>{botao}<p className={e.erro} role="alert">{erro}</p></div>;
  return <section className={`${e.cx} ${e.pilha}`} style={{ gap: 12, justifyItems: "start" }}><h2>A TV {nome} segue a aparência da academia</h2><p className={e.mut}>Com aparência própria, ela ganha cores, fundo e posições só dela. Começa igual à da academia.</p>{botao}<p className={e.erro} role="alert">{erro}</p></section>;
}
