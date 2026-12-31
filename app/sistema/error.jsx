"use client";

import { useEffect } from "react";
import { telaQuebrou } from "./acoes";
import e from "./sistema.module.css";

export default function Erro({ error, reset }) {
  // ERR-01: com `digest`, a falha foi no servidor e já está registrada.
  useEffect(() => { if (error && !error.digest) telaQuebrou({ onde: location.pathname, mensagem: error.message }).catch(() => {}); }, [error]);
  return (
    <main className={e.main}>
      <div className={e.pilha}>
        <h1>O sistema não respondeu</h1>
        <p className={e.mut}>Tente de novo em instantes. Se continuar, avise a gestão.</p>
        <div><button type="button" className={e.pri} onClick={reset}>Tentar de novo</button></div>
      </div>
    </main>
  );
}
