"use client";

import { useActionState, useRef } from "react";
import { mudarConta } from "../../acoes";
import { PAPEL } from "../../papeis";
import e from "../../sistema.module.css";

export default function Linha({ c }) {
  const [r, enviar, enviando] = useActionState(mudarConta, null);
  const dlg = useRef(null);
  const botao = (acao, texto, classe = e.btn) => (
    <button name="acao" value={acao} className={classe} disabled={enviando} aria-label={`${texto}: ${c.nome}`}>{texto}</button>
  );
  const outro = c.papel === "GESTAO" ? ["professor", "Tornar professor"] : ["gestao", "Tornar gestão"];
  const pedido = c.situacao === "AGUARDANDO" || c.situacao === "RECUSADA";
  return (
    <div className={e.linha}>
      <div className={e.quem}>
        <b>{c.nome}{c.eu ? " (você)" : ""}</b>
        <span className={`${e.mut} ${e.peq}`}>{c.email}<br />{pedido ? `Pediu em ${c.data}` : PAPEL[c.papel]}</span>
      </div>
      <form action={enviar} className={e.lin}>
        <input type="hidden" name="id" value={c.id} />
        {pedido && botao("aprovar", "Aprovar", e.pri)}
        {c.situacao === "AGUARDANDO" && botao("recusar", "Recusar")}
        {c.situacao === "ATIVA" && botao(...outro)}
        {c.situacao === "ATIVA" && (
          <button type="button" className={e.perigo} aria-label={`Desativar: ${c.nome}`} onClick={() => dlg.current.showModal()}>Desativar</button>
        )}
        {c.situacao === "DESATIVADA" && botao("reativar", "Reativar")}
      </form>
      <p className={e.erro} role="alert">{r?.erro}</p>
      {c.situacao === "ATIVA" && (
        <dialog ref={dlg} className={e.dlg} aria-labelledby={`d-${c.id}`}>
          <form action={enviar} onSubmit={() => dlg.current.close()}>
            <h2 id={`d-${c.id}`}>Desativar {c.nome}?</h2>
            <p className={e.mut}>A pessoa perde o acesso na hora. Você pode reativar depois.</p>
            <input type="hidden" name="id" value={c.id} />
            <input type="hidden" name="acao" value="desativar" />
            <div className={e.lin}>
              <button type="button" className={e.btn} onClick={() => dlg.current.close()}>Cancelar</button>
              <button className={e.perigo}>Desativar</button>
            </div>
          </form>
        </dialog>
      )}
    </div>
  );
}
