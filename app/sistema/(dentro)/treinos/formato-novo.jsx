"use client";

import { useState } from "react";
import { erroDocumento } from "../../../../lib/documento.js";
import { mandarDocumento } from "./acoes";
import e from "../../sistema.module.css";

// PDF-22. `errado`: o arquivo foi lido, mas a pessoa viu que não ficou certo.
export default function FormatoNovo({ arquivo, errado = false }) {
  const [indo, setIndo] = useState(false);
  const [erro, setErro] = useState("");
  const [foi, setFoi] = useState(null);
  const mandar = async () => {
    const falta = erroDocumento(arquivo);
    if (falta) return setErro(falta);
    setIndo(true); setErro("");
    const form = new FormData();
    form.set("arquivo", arquivo);
    let r;
    try { r = await mandarDocumento(form); } catch { r = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    setIndo(false);
    if (r.erro) setErro(r.erro); else setFoi(r);
  };
  if (foi) return <div className={e.ajuda} role="status"><p><b>{foi.repetido ? "Este documento já estava com a equipe." : "Documento enviado."}</b> A equipe vai liberar este formato em breve. Acompanhe em Importar meses, na lista Documentos enviados.</p></div>;
  return (
    <div className={e.ajuda}>
      <p>{errado ? <b>O treino não foi lido certo?</b> : <b>Este formato é novo para o sistema.</b>} Envie o documento, e a nossa equipe libera em breve.</p>
      <p className={`${e.mut} ${e.peq}`}>O arquivo {arquivo.name} vai para a equipe do Treino na TV. Não envie documento com dados pessoais de alunos.</p>
      <button type="button" className={errado ? e.btn : e.pri} disabled={indo} onClick={mandar}>{indo ? "Enviando…" : "Enviar para a equipe"}</button>
      <p className={e.erro} role="alert">{erro}</p>
    </div>
  );
}
