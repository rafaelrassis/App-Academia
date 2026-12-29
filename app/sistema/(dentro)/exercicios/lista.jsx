"use client";

import { useEffect, useRef, useState } from "react";
import { adivinha } from "../../../../lib/equipamento.js";
import { chaveBusca } from "../../../../lib/treino.js";
import IconeEquip from "../treinos/equip";
import Imagem from "../treinos/[id]/imagem";
import e from "../../sistema.module.css";

const usos = (n) => (n ? `Em ${n} ${n === 1 ? "treino" : "treinos"}` : "Em nenhum treino");

function Janela({ x, fechar }) {
  const dlg = useRef(null);
  const [foto, setFoto] = useState(x.foto); // a lista atrás vem do servidor
  useEffect(() => dlg.current.showModal(), []);
  return (
    <dialog ref={dlg} className={e.dlg} aria-labelledby="ex-t" onClose={fechar}>
      <form method="dialog">
        <h2 id="ex-t">{x.nome}</h2>
        <Imagem nome={x.nome} foto={foto} mudou={setFoto} />
        <div className={e.lin}><button className={e.pri}>Pronto</button></div>
      </form>
    </dialog>
  );
}

// IMG-10
export default function Exercicios({ lista }) {
  const [busca, setBusca] = useState("");
  const [so, setSo] = useState("");
  const [aberto, setAberto] = useState(null);
  const faltam = lista.filter((x) => !x.foto).length;
  const chave = chaveBusca(busca.trim());
  const vistos = lista.filter((x) => (!so || (so === "falta") === !x.foto) && chaveBusca(x.nome).includes(chave));
  if (!lista.length) return <section className={e.cx}><p className={e.mut}>Os exercícios aparecem aqui quando você montar o primeiro treino.</p></section>;
  return (
    <>
      <p role="status" style={{ marginBottom: 16 }}>{faltam ? <><b>{faltam} de {lista.length}</b> sem imagem. Os mais usados vêm primeiro.</> : <b>Todos os exercícios têm imagem.</b>}</p>
      <div className={e.filtros}>
        <label className={e.campo}>Buscar por nome<input className={e.fld} type="search" value={busca} onChange={(ev) => setBusca(ev.target.value)} /></label>
        <label className={e.campo}>Mostrar
          <select className={e.fld} value={so} onChange={(ev) => setSo(ev.target.value)}><option value="">Todos</option><option value="falta">Sem imagem</option><option value="tem">Com imagem</option></select>
        </label>
      </div>
      <section className={e.cx}>
        <h2 className={e.sr}>Lista de exercícios</h2>
        {vistos.map((x) => (
          <div key={x.chave} className={e.linha}>
            {x.foto ? <img className={e.mini2} src={`/sistema/tv/imagem/${x.foto}`} alt="" loading="lazy" /> : <span className={`${e.mini2} ${e.semfoto}`}><IconeEquip k={adivinha(x.nome)} /></span>}
            <div className={e.quem}><b>{x.nome}</b><span className={`${e.mut} ${e.peq}`}>{usos(x.treinos)}</span></div>
            <button type="button" className={e.btn} aria-label={`${x.foto ? "Trocar imagem" : "Pôr imagem"}: ${x.nome}`} onClick={() => setAberto(x)}>{x.foto ? "Trocar" : "Pôr imagem"}</button>
          </div>
        ))}
        {!vistos.length && <p className={e.mut} role="status">Nenhum exercício encontrado.</p>}
      </section>
      {aberto && <Janela x={aberto} fechar={() => setAberto(null)} />}
    </>
  );
}
