"use client";

import { useEffect, useRef, useState } from "react";
import { TRECHO } from "../../../../../lib/foto.js";
import { videoEmGif } from "./gif";
import e from "../../../sistema.module.css";

const NAO_ABRIU = "Este vídeo não abriu aqui. Tente pelo celular que gravou, ou use um vídeo MP4.";
const seg = (n) => `${n.toFixed(1).replace(".", ",")} s`;

// IMG-09: o trecho roda em repetição na prévia, do jeito que vai para a TV.
export default function Video({ arquivo, usar, falhou, cancelar }) {
  const ref = useRef(null);
  const [url, setUrl] = useState(null);
  const [dura, setDura] = useState(0);
  const [inicio, setInicio] = useState(0);
  const [pronto, setPronto] = useState(null); // de 0 a 1 enquanto prepara
  useEffect(() => { const u = URL.createObjectURL(arquivo); setUrl(u); return () => URL.revokeObjectURL(u); }, [arquivo]);
  const abriu = () => {
    const v = ref.current;
    if (!v.videoWidth) return falhou(NAO_ABRIU);
    if (v.duration === Infinity) { v.currentTime = 1e7; return; } // gravação sem duração: o navegador descobre indo ao fim
    if (v.duration && !dura) { setDura(v.duration); v.currentTime = 0; v.play().catch(() => {}); }
  };
  const fim = Math.min(dura, inicio + TRECHO.segundos);
  const repete = () => { const v = ref.current; if (pronto === null && dura && (v.currentTime >= fim - 0.05 || v.currentTime < inicio - 0.3)) { v.currentTime = inicio; v.play().catch(() => {}); } };
  const preparar = async () => {
    setPronto(0);
    let dados = null;
    try { dados = await videoEmGif(ref.current, inicio, setPronto); } catch { return falhou(NAO_ABRIU); }
    if (!dados) return falhou("Este trecho ficou pesado demais. Grave com o celular parado e um fundo simples.");
    await usar(dados);
  };
  return (
    <>
      <div className={e.foto}>{url && <video ref={ref} src={url} muted playsInline preload="auto" aria-label="Trecho do vídeo" onLoadedMetadata={abriu} onDurationChange={abriu} onTimeUpdate={repete} onEnded={repete} onError={() => falhou(NAO_ABRIU)} />}</div>
      {dura > TRECHO.segundos && (
        <label className={e.campo}>Começo do trecho: {seg(inicio)}
          <input type="range" min="0" max={dura - TRECHO.segundos} step="0.1" value={inicio} disabled={pronto !== null} aria-valuetext={seg(inicio)} onChange={(ev) => { const t = Number(ev.target.value); setInicio(t); ref.current.currentTime = t; }} />
        </label>
      )}
      <div className={e.arquivo}>
        <button type="button" className={e.pri} disabled={!dura || pronto !== null} onClick={preparar}>{pronto === null ? "Usar este trecho" : `Preparando ${Math.round(pronto * 100)}%`}</button>
        <button type="button" className={e.btn} disabled={pronto !== null} onClick={cancelar}>Cancelar vídeo</button>
      </div>
      <span className={e.peq}>{dura > TRECHO.segundos ? `Vão ${TRECHO.segundos} segundos, sem som.` : "Vai sem som."}</span>
    </>
  );
}
