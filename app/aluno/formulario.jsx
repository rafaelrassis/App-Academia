"use client";

import { useActionState } from "react";
import { criar, entrar } from "./acoes";
import Aceite from "../termos/aceite";
import a from "../t/[codigo]/aluno.module.css";

// ARE-01, 02 e 05
export default function Formulario({ codigo, email = "", aceite = false }) {
  const [r, manda, indo] = useActionState(codigo ? criar : entrar, null);
  return (
    <form className={a.form} action={manda}>
      {codigo && <input type="hidden" name="codigo" value={codigo} />}
      <label className={a.campo}>E-mail<input key={r?.email} name="email" type="email" required maxLength={254} autoComplete="username" defaultValue={r?.email ?? email} /></label>
      <label className={a.campo}>{codigo ? "Crie uma senha, com 8 letras ou mais" : "Senha"}<input name="senha" type="password" required minLength={codigo ? 8 : undefined} maxLength={200} autoComplete={codigo ? "new-password" : "current-password"} /></label>
      {r?.escolha && <label className={a.campo}>Você treina em mais de uma. Escolha e digite a senha de novo<select name="aluno">{r.escolha.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></label>}
      {aceite && <Aceite classe={a.aceite} aluno />}
      {r?.erro && <p role="alert" className={a.falha}>{r.erro}</p>}
      <button className={a.pri} disabled={indo}>{indo ? "Aguarde…" : codigo ? "Criar e entrar" : "Entrar"}</button>
    </form>
  );
}
