"use client";

import { useActionState } from "react";
import { recuperar } from "../acoes";
import a from "../../t/[codigo]/aluno.module.css";

export default function Recuperar() {
  const [r, manda, indo] = useActionState(recuperar, null);
  if (r?.ok) return <p role="status">Se este e-mail tiver login, o link chega em alguns minutos e vale 1 hora. Olhe também o spam.</p>;
  return (
    <form className={a.form} action={manda}>
      <label className={a.campo}>E-mail<input key={r?.email} name="email" type="email" required maxLength={254} autoComplete="username" defaultValue={r?.email} /></label>
      {r?.erro && <p role="alert" className={a.falha}>{r.erro}</p>}
      <button className={a.pri} disabled={indo}>{indo ? "Aguarde…" : "Enviar link"}</button>
    </form>
  );
}
