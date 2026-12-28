"use client";

import e from "./sistema.module.css";

export default function Erro({ reset }) {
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
