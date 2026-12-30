"use client";

import { useState } from "react";
import { ARRANJOS, CORES, ehHex, FUNDOS, fundoDe, hexDa, LIMITE_FUNDO, TITULOS, VEU } from "../../../../lib/aparencia.js";
import { reduzir } from "../reduzir";
import { porFundo, tirarFundo } from "./acoes";
import e from "../../sistema.module.css";

function Exata({ nome, valor, padrao, mudar }) {
  const exata = ehHex(valor);
  return (
    <label className={`${e.cor} ${exata ? e.marcada : ""}`}>
      <input type="color" aria-label={nome} value={exata ? valor : padrao} onChange={(ev) => mudar(ev.target.value.toLowerCase())} />
      <i style={exata ? { background: valor, border: "1px solid var(--mut)" } : { background: "conic-gradient(#ff5a5a, #ffd23a, #3ddc97, #38bdf8, #a855f7, #ff5a5a)" }} aria-hidden="true" />{exata ? valor : "Cor exata"}
    </label>
  );
}

// O que pode ser da academia ou de uma TV só (APA-18).
export default function Visual({ v, mudar, fundos }) {
  const [erro, setErro] = useState("");
  const [indo, setIndo] = useState(false);
  const pede = async (fazer) => {
    setIndo(true); setErro("");
    let r;
    try { r = await fazer(); } catch { r = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    setIndo(false);
    if (r.erro) setErro(r.erro);
    return r;
  };
  const escolher = async (ev) => {
    const arquivo = ev.target.files[0];
    ev.target.value = "";
    if (!arquivo) return;
    const r = await pede(async () => { const i = await reduzir(arquivo, { largura: 1920, altura: 1080, bytes: LIMITE_FUNDO.bytes }); return i.erro ? i : porFundo(i.dados); });
    if (r.id) mudar({ imagemId: r.id });
  };
  const apagar = async () => {
    const id = v.imagemId;
    mudar({ imagemId: null });
    await pede(() => tirarFundo(id));
  };
  return (
    <>
      <fieldset className={e.cores}>
        <legend>Cor de destaque</legend>
        {CORES.map(([id, nome, hex]) => (
          <label key={id} className={e.cor}><input type="radio" name="cor" checked={v.cor === id} onChange={() => mudar({ cor: id })} /><i style={{ background: hex }} aria-hidden="true" />{nome}</label>
        ))}
        <Exata nome="Cor de destaque exata" valor={v.cor} padrao={hexDa(v.cor)} mudar={(cor) => mudar({ cor }, 400)} />
      </fieldset>
      <fieldset className={e.cores}>
        <legend>Fundo</legend>
        {FUNDOS.map(([id, nome, , cartao]) => (
          <label key={id} className={e.cor}><input type="radio" name="fundo" checked={v.fundo === id} onChange={() => mudar({ fundo: id })} /><i style={{ background: cartao, border: "1px solid var(--mut)" }} aria-hidden="true" />{nome}</label>
        ))}
        <Exata nome="Cor de fundo exata" valor={v.fundo} padrao={fundoDe(v.fundo)[0]} mudar={(fundo) => mudar({ fundo }, 400)} />
      </fieldset>
      <fieldset className={e.cores}>
        <legend>Imagem de fundo (opcional)</legend>
        <label className={e.cor}><input type="radio" name="imagem" checked={!v.imagemId} onChange={() => mudar({ imagemId: null })} />Sem imagem</label>
        {fundos.map((id, i) => <label key={id} className={`${e.cor} ${e.retratinho}`}><input type="radio" name="imagem" aria-label={`Imagem ${i + 1}`} checked={v.imagemId === id} onChange={() => mudar({ imagemId: id })} /><img src={`/sistema/tv/imagem/${id}`} alt="" /></label>)}
        <div className={e.arquivo}>
          {fundos.length < LIMITE_FUNDO.quantos && <label className={e.btn}><input type="file" accept="image/*" disabled={indo} onChange={escolher} />{indo ? "Aguarde…" : "Pôr imagem"}</label>}
          {v.imagemId && <button type="button" className={e.btn} disabled={indo} onClick={apagar}>Apagar esta imagem</button>}
        </div>
        <p className={e.erro} role="alert">{erro}</p>
      </fieldset>
      {v.imagemId && <label className={e.campo}>Cobrir a imagem com a cor do fundo: {v.veu}%<input type="range" min={VEU.min} max={VEU.max} step="5" value={v.veu} onChange={(ev) => mudar({ veu: Number(ev.target.value) }, 400)} /><span className={e.peq}>Quanto mais coberta, mais fácil ler de longe.</span></label>}
      <label className={e.campo}>Blocos do treino<select className={e.fld} value={v.arranjo} onChange={(ev) => mudar({ arranjo: ev.target.value })}>{ARRANJOS.map(([id, t]) => <option key={id} value={id}>{t}</option>)}</select>{v.arranjo !== "auto" && <span className={e.peq}>Se a letra ficar pequena, a TV usa o automático nesse treino.</span>}</label>
      <label className={e.campo}>Nome do treino<select className={e.fld} value={v.titulo} onChange={(ev) => mudar({ titulo: ev.target.value })}>{TITULOS.map(([id, t]) => <option key={id} value={id}>{t}</option>)}</select></label>
      <label className={e.op}><input type="checkbox" checked={v.relogio} onChange={(ev) => mudar({ relogio: ev.target.checked })} />Mostrar relógio</label>
    </>
  );
}
