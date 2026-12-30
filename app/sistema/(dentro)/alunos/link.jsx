"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { usePedido } from "../pedido";
import { darAcesso, trocarLink } from "./acoes";
import e from "../../sistema.module.css";

// ALN-05
export default function Link({ aluno, academia }) {
  const dlg = useRef(null), campo = useRef(null), router = useRouter();
  const [aviso, setAviso] = useState(""), [login, setLogin] = useState(null);
  const { pede, erro, indo } = usePedido();
  const copiar = async () => {
    campo.current.select();
    try { await navigator.clipboard.writeText(aluno.link); } catch { document.execCommand("copy"); }
    setAviso("Link copiado.");
  };
  const texto = encodeURIComponent(`Oi, ${aluno.nome.split(" ")[0]}! Sua ficha de treino da ${academia}: ${aluno.link}`);
  return (
    <>
      <button type="button" className={e.btn} aria-label={`Mandar ficha: ${aluno.nome}`} onClick={() => { setAviso(""); setLogin(null); dlg.current.showModal(); }}>Mandar ficha</button>
      <dialog ref={dlg} className={e.dlg} aria-labelledby={`l-${aluno.id}`}>
        <form method="dialog">
          <h2 id={`l-${aluno.id}`}>Ficha de {aluno.nome}</h2>
          <p className={e.mut}>Quem tiver o link vê os treinos, sem conta. Se você mudar um treino, a ficha muda junto.</p>
          <label className={e.campo}>Link<input ref={campo} className={e.fld} readOnly value={aluno.link} onFocus={(ev) => ev.target.select()} /></label>
          <p className={`${e.mut} ${e.peq}`} role="status">{aviso}</p>
          <p className={e.erro} role="alert">{erro}</p>
          <div className={e.lin}>
            <button type="button" className={e.btn} disabled={indo} onClick={() => pede(() => trocarLink({ id: aluno.id }), () => { setAviso("Link trocado. O antigo não abre mais."); router.refresh(); })}>Trocar link</button>
            <a className={e.btn} href={aluno.link} target="_blank" rel="noreferrer">Ver ficha</a>
            <button type="button" className={e.btn} onClick={copiar}>Copiar link</button>
            <a className={e.pri} href={`https://wa.me/${aluno.telefone}?text=${texto}`} target="_blank" rel="noreferrer">Mandar no WhatsApp</a>
          </div>
          <h3>Login do aluno</h3>
          {login
            ? <><p className={`${e.mut} ${e.peq}`}>Vale 7 dias e uma vez. {login.email && `Ele já entra com ${login.email}; por este link, troca o e-mail e a senha. `}Mande só para o próprio aluno.</p>
              <label className={e.campo}>Link para criar a senha<input className={e.fld} readOnly value={login.link} onFocus={(ev) => ev.target.select()} /></label>
              <a className={e.pri} href={`https://wa.me/${aluno.telefone}?text=${encodeURIComponent(`Oi, ${aluno.nome.split(" ")[0]}! Crie sua senha da ${academia} por este link: ${login.link}`)}`} target="_blank" rel="noreferrer">Mandar login no WhatsApp</a></>
            : <><p className={`${e.mut} ${e.peq}`}>Opcional. Com e-mail e senha, ele vê também histórico, medidas e mensalidades.</p><button type="button" className={e.btn} disabled={indo} onClick={() => pede(() => darAcesso({ id: aluno.id }), setLogin)}>Criar link de login</button></>}
          <button className={e.btn}>Fechar</button>
        </form>
      </dialog>
    </>
  );
}
