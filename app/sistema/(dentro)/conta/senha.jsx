"use client";

import { useActionState } from "react";
import { mudarMinhaSenha } from "../../acoes";
import e from "../../sistema.module.css";

// ACE-24
export default function Senha({ email }) {
  const [r, enviar, enviando] = useActionState(mudarMinhaSenha, null);
  return (
    <section className={`${e.cx} ${e.estreita}`} style={{ marginTop: 20 }}>
      <form action={enviar} className={e.pilha}>
        <h2>Trocar minha senha</h2>
        <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
        <label className={e.campo}>Senha atual<input className={e.fld} type="password" name="atual" autoComplete="current-password" required maxLength={200} /></label>
        <label className={e.campo}>Senha nova<input className={e.fld} type="password" name="nova" autoComplete="new-password" required minLength={8} maxLength={200} /><span className={e.peq}>Pelo menos 8 caracteres.</span></label>
        <label className={e.campo}>Repita a senha nova<input className={e.fld} type="password" name="repete" autoComplete="new-password" required minLength={8} maxLength={200} /></label>
        <p className={e.erro} role="alert">{r?.erro}</p>
        <div role="status">{r?.ok && <p className={e.aviso} style={{ margin: 0 }}>Senha trocada. Os outros aparelhos saíram da sua conta.</p>}</div>
        <button className={e.pri} disabled={enviando}>{enviando ? "Aguarde…" : "Trocar senha"}</button>
      </form>
    </section>
  );
}
