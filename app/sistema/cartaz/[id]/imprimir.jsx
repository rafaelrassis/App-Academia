"use client";

import e from "../../sistema.module.css";

export default function Imprimir() {
  return <button type="button" className={e.pri} onClick={() => window.print()}>Imprimir</button>;
}
