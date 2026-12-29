"use client";

import { useState } from "react";
import { LIMITE_FOTO as L } from "../../../../../lib/foto.js";
import { reduzir } from "../../reduzir";
import { porImagem } from "../acoes";
import { reduzirGif } from "./gif";
import Video from "./video";
import e from "../../../sistema.module.css";

const base64 = (arquivo) => new Promise((ok, falha) => {
  const r = new FileReader();
  r.onload = () => ok(r.result.slice(r.result.indexOf(",") + 1));
  r.onerror = falha;
  r.readAsDataURL(arquivo);
});

// Spec 13. Grava na hora, fora do salvamento do treino: a imagem é da academia.
export default function Imagem({ nome, foto, mudou }) {
  const [indo, setIndo] = useState(false);
  const [video, setVideo] = useState(null);
  const [erro, setErro] = useState("");
  const [tirando, setTirando] = useState(false);
  const gravar = async (imagem) => {
    let r;
    try { r = await porImagem({ nome, imagem }); } catch { r = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    setTirando(false);
    if (r.erro) setErro(r.erro); else mudou(r.id);
  };
  const escolher = async (ev) => {
    const arquivo = ev.target.files[0];
    ev.target.value = "";
    if (!arquivo) return;
    setErro("");
    if (arquivo.type.startsWith("video/")) { setVideo(arquivo); return; }
    setIndo("Aguarde…");
    try {
      const r = arquivo.type === "image/gif" ? await lerGif(arquivo) : await reduzir(arquivo, { largura: L.lado, altura: L.lado, bytes: L.foto });
      if (r.erro) setErro(r.erro); else await gravar(r.dados);
    } catch { setErro("Não deu para ler este arquivo. Escolha outro."); }
    setIndo(false);
  };
  const lerGif = async (arquivo) => {
    if (arquivo.size <= L.gif) return { dados: await base64(arquivo) };
    const dados = arquivo.size > 30e6 ? null : await reduzirGif(arquivo, (x) => setIndo(`Reduzindo ${Math.round(x * 100)}%`)).catch(() => null);
    return dados ? { dados } : { erro: `Este GIF tem ${(arquivo.size / 1e6).toFixed(1).replace(".", ",")} MB e não deu para reduzir aqui. Use um de até 1 MB.` };
  };
  const tirar = async () => { setErro(""); setIndo("Aguarde…"); await gravar(null); setIndo(false); };
  if (!nome.trim()) return <p className={`${e.mut} ${e.peq}`}>Dê um nome ao exercício para pôr uma imagem.</p>;
  return (
    <div className={e.campo}>
      <span>Imagem na TV</span>
      {video ? <Video arquivo={video} usar={async (dados) => { await gravar(dados); setVideo(null); }} falhou={(t) => { setErro(t); setVideo(null); }} cancelar={() => setVideo(null)} /> : <>
      {foto && <div className={e.foto}><img src={`/sistema/tv/imagem/${foto}`} alt={`Imagem de ${nome.trim()}`} /></div>}
      <div className={e.arquivo}>
        <label className={e.btn}><input type="file" accept="image/*" disabled={indo} onChange={escolher} />{indo || "Foto ou GIF"}</label>
        {!indo && <label className={e.btn}><input type="file" accept="video/*" onChange={escolher} />Vídeo do professor</label>}
        {foto && !tirando && <button type="button" className={e.btn} disabled={indo} onClick={() => setTirando(true)}>Tirar imagem</button>}
        {foto && tirando && <button type="button" className={e.perigo} disabled={indo} onClick={tirar}>Tirar de todos os treinos</button>}
      </div>
      </>}
      <p className={e.erro} role="alert">{erro}</p>
      <span className={e.peq}>Aparece na aula, em “Um exercício”. Vale em todos os treinos com {nome.trim()}.</span>
    </div>
  );
}
