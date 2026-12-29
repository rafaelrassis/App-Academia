"use client";

import { useState } from "react";
import { LIMITE_LOGO } from "../../../../lib/aparencia.js";
import { reduzir } from "../reduzir";
import { mudarLogo } from "./acoes";
import e from "../../sistema.module.css";

// APA-11 e 12
export default function Logo({ logo, mudou, placa, mudarPlaca }) {
  const [erro, setErro] = useState("");
  const [indo, setIndo] = useState(false);
  const mandar = async (dados) => {
    let r;
    try { r = await mudarLogo(dados); } catch { r = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    if (r.erro) setErro(r.erro); else mudou(r.id);
  };
  const escolher = async (ev) => {
    const arquivo = ev.target.files[0];
    ev.target.value = "";
    if (!arquivo) return;
    setErro(""); setIndo(true);
    const r = await reduzir(arquivo, { largura: 900, altura: 450, bytes: LIMITE_LOGO, png: true });
    if (r.erro) setErro(r.erro); else await mandar(r.dados);
    setIndo(false);
  };
  return (
    <div className={e.campo}>
      <span>Logo (opcional)</span>
      {logo && <div className={e.logo} style={placa ? { background: "#fff" } : undefined}><img src={`/sistema/tv/imagem/${logo}`} alt="Logo da academia" /></div>}
      <div className={e.arquivo}>
        <label className={e.btn}><input type="file" accept="image/*" disabled={indo} onChange={escolher} />{indo ? "Aguarde…" : logo ? "Trocar logo" : "Escolher logo"}</label>
        {logo && <button type="button" className={e.btn} disabled={indo} onClick={async () => { setErro(""); setIndo(true); await mandar(null); setIndo(false); }}>Tirar logo</button>}
      </div>
      {logo && <label className={e.op}><input type="checkbox" checked={placa} onChange={(ev) => mudarPlaca(ev.target.checked)} />Fundo branco atrás do logo</label>}
      <span className={e.peq}>{logo ? "Se o logo for escuro, marque o fundo branco para ele aparecer na TV." : "PNG com fundo transparente fica melhor. Aparece na Tela da academia e no treino."}</span>
      <p className={e.erro} role="alert">{erro}</p>
    </div>
  );
}
