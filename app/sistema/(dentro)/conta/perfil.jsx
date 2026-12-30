"use client";

import { useActionState, useState } from "react";
import { LIMITE_PERFIL as L } from "../../../../lib/foto.js";
import Cara from "../../cara";
import { reduzir } from "../reduzir";
import { mudarFoto, mudarPerfil } from "./acoes";
import e from "../../sistema.module.css";

// ACE-28
export default function Perfil({ conta, texto }) {
  const [r, enviar, enviando] = useActionState(mudarPerfil, null);
  const [erro, setErro] = useState("");
  const [indo, setIndo] = useState(false);
  const mandar = async (dados) => {
    let x;
    try { x = await mudarFoto(dados); } catch { x = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    if (x.erro) setErro(x.erro);
  };
  const escolher = async (ev) => {
    const arquivo = ev.target.files[0];
    ev.target.value = "";
    if (!arquivo) return;
    setErro(""); setIndo(true);
    const x = await reduzir(arquivo, { largura: L.lado, altura: L.lado, bytes: L.bytes, quadrado: true });
    if (x.erro) setErro(x.erro); else await mandar(x.dados);
    setIndo(false);
  };
  return (
    <section className={`${e.cx} ${e.pilha} ${e.estreita}`}>
      <div className={`${e.lin} ${e.retrato}`}>
        <Cara conta={conta} />
        <div className={e.quem}><b>{conta.nome}</b><span className={`${e.mut} ${e.peq}`}>{texto}</span></div>
      </div>
      <div className={e.arquivo}>
        <label className={e.btn}><input type="file" accept="image/*" disabled={indo} onChange={escolher} />{indo ? "Aguarde…" : conta.foto ? "Trocar foto" : "Pôr foto"}</label>
        {conta.foto && <button type="button" className={e.btn} disabled={indo} onClick={async () => { setErro(""); setIndo(true); await mandar(null); setIndo(false); }}>Tirar foto</button>}
      </div>
      <p className={e.erro} role="alert">{erro}</p>
      <form action={enviar} className={e.pilha}>
        <label className={e.campo}>Nome<input key={`n${r?.nome ?? conta.nome}`} className={e.fld} name="nome" required maxLength={80} autoComplete="name" defaultValue={r?.nome ?? conta.nome} /></label>
        <label className={e.campo}>CREF (opcional)<input key={`c${r?.cref ?? conta.cref}`} className={e.fld} name="cref" maxLength={L.cref} autoComplete="off" autoCapitalize="characters" placeholder="012345-G/SP" defaultValue={r?.cref ?? conta.cref} /><span className={e.peq}>A foto e o CREF aparecem dentro do app e, se a gestão escolher, no site da academia.</span></label>
        <p className={e.erro} role="alert">{r?.erro}</p>
        <div role="status">{r?.ok && !enviando && <p className={e.aviso} style={{ margin: 0 }}>Perfil salvo.</p>}</div>
        <button className={e.pri} disabled={enviando}>{enviando ? "Aguarde…" : "Salvar perfil"}</button>
      </form>
    </section>
  );
}
