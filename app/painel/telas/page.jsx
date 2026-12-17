"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Icone from "../../icone";
import { Personalizacao } from "../../personalizacao";

const NO_AR = [
  { id: "tv", nome: "TV · Treino do dia", desc: "Mural de blocos, ou o bloco em execução", src: "/tv" },
  { id: "foco", nome: "TV · Modo foco", desc: "Um exercício por vez, com cronômetro", src: "/tv/foco" },
  { id: "pub", nome: "TV · Só propaganda", desc: "Playlist de anúncios em loop", src: "/tv/propaganda" },
];

const REFERENCIA = [
  { id: "r-main", nome: "Treino do dia", src: "/telas/Main.html" },
  { id: "r-foco", nome: "Modo foco", src: "/telas/Foco.html" },
  { id: "r-larg", nome: "Contagem de largada", src: "/telas/Largada.html" },
  { id: "r-rod", nome: "Bloco em execução", src: "/telas/Rodando.html" },
  { id: "r-par", nome: "Pareamento da TV", src: "/telas/Parear.html" },
];

function Cartao({ tela, vivo }) {
  const caixa = useRef(null);
  const [larg, setLarg] = useState(420);

  useEffect(() => {
    const medir = () => caixa.current && setLarg(caixa.current.clientWidth);
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, []);

  const escala = larg / 1920;

  return (
    <div className="mon-card">
      <div className="mon-vis" ref={caixa} style={{ height: Math.round(1080 * escala) }}>
        <iframe
          src={tela.src}
          title={tela.nome}
          loading="lazy"
          tabIndex={-1}
          style={{ width: 1920, height: 1080, transform: `scale(${escala})`, transformOrigin: "top left" }}
        />
        <span className="mon-capa" />
      </div>
      <div className="mon-pe">
        <div style={{ minWidth: 0 }}>
          <b>
            {tela.nome}
            {vivo && <span className="proto-vivo" style={{ marginLeft: 8 }}>ao vivo</span>}
          </b>
          {tela.desc && <span>{tela.desc}</span>}
        </div>
        <a className="btn btn-primary" href={tela.src} target="_blank" rel="noreferrer">
          Abrir
        </a>
      </div>
    </div>
  );
}

function Tela() {
  return (
    <div className="app sem-menu">
      <main className="main">
        <Link href="/painel" className="marca-topo">
          <span className="side-logo">
            <Icone size={18} />
          </span>
          <span className="cond">Voltar ao painel</span>
        </Link>

        <div className="topbar">
          <div>
            <h1 className="h1">Telas da TV</h1>
            <div className="sub">O que está em cada tela agora, e as telas de referência</div>
          </div>
        </div>

        <h2 className="mon-k">No ar · prévia ao vivo</h2>
        <div className="mon-grid">
          {NO_AR.map((t) => (
            <Cartao key={t.id} tela={t} vivo />
          ))}
        </div>

        <h2 className="mon-k" style={{ marginTop: 34 }}>Referência · como cada momento aparece</h2>
        <div className="mon-grid">
          {REFERENCIA.map((t) => (
            <Cartao key={t.id} tela={t} />
          ))}
        </div>
      </main>
    </div>
  );
}

export default function Telas() {
  return (
    <Personalizacao telaId="monitor">
      <Tela />
    </Personalizacao>
  );
}
