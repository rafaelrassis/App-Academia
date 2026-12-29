"use client";

import { useState } from "react";
import { LIMITE_FOTO as L } from "../../../../../lib/foto.js";
import { reduzir } from "../../reduzir";
import { porImagem } from "../acoes";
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
    if (arquivo.type === "image/gif" && arquivo.size > L.gif) { setErro(`Este GIF tem ${(arquivo.size / 1e6).toFixed(1).replace(".", ",")} MB, e o limite é 1 MB. Use um menor ou uma foto.`); return; }
    setIndo(true);
    try {
      const r = arquivo.type === "image/gif" ? { dados: await base64(arquivo) } : await reduzir(arquivo, { largura: L.lado, altura: L.lado, bytes: L.foto });
      if (r.erro) setErro(r.erro); else await gravar(r.dados);
    } catch { setErro("Não deu para ler este arquivo. Escolha outro."); }
    setIndo(false);
  };
  const tirar = async () => { setErro(""); setIndo(true); await gravar(null); setIndo(false); };
  if (!nome.trim()) return <p className={`${e.mut} ${e.peq}`}>Dê um nome ao exercício para pôr uma imagem.</p>;
  return (
    <div className={e.campo}>
      <span>Foto ou GIF</span>
      {foto && <div className={e.foto}><img src={`/sistema/tv/imagem/${foto}`} alt={`Imagem de ${nome.trim()}`} /></div>}
      <div className={e.arquivo}>
        <label className={e.btn}><input type="file" accept="image/*" disabled={indo} onChange={escolher} />{indo ? "Aguarde…" : foto ? "Trocar imagem" : "Escolher imagem"}</label>
        {foto && !tirando && <button type="button" className={e.btn} disabled={indo} onClick={() => setTirando(true)}>Tirar imagem</button>}
        {foto && tirando && <button type="button" className={e.perigo} disabled={indo} onClick={tirar}>Tirar de todos os treinos</button>}
      </div>
      <p className={e.erro} role="alert">{erro}</p>
      <span className={e.peq}>Aparece na aula, em “Um exercício”. Vale em todos os treinos com {nome.trim()}.</span>
    </div>
  );
}
