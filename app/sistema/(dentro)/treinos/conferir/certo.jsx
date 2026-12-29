"use client";

import { useFormStatus } from "react-dom";
import e from "../../../sistema.module.css";

// Travado enquanto vai: um toque duplo aprovaria o treino seguinte sem ninguém ver.
export default function Certo() {
  const { pending } = useFormStatus();
  return <button className={e.pri} disabled={pending}>{pending ? "Aguarde…" : "Está certo"}</button>;
}
