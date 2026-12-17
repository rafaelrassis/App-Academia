"use client";

import { useEffect, useState } from "react";
import { modalidades } from "../../../lib/data";
import { Personalizacao, useMovivel } from "../../personalizacao";

const treino = modalidades[0].treino;
const BLOCO = 1;
const ITEM = 1;
const DESCANSO = 90;

function Tela() {
  const [resta, setResta] = useState(DESCANSO);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setResta((v) => (v <= 0 ? DESCANSO : v - 1)), 1000);
    return () => clearInterval(t);
  }, []);

  const mEsq = useMovivel("coluna-esquerda");
  const mTimer = useMovivel("timer");
  const mProx = useMovivel("proximos");

  const bloco = treino.blocos[BLOCO];
  const atual = bloco.itens[ITEM];
  const proximos = bloco.itens.slice(ITEM + 1);
  const mm = String(Math.floor(resta / 60)).padStart(2, "0");
  const ss = String(resta % 60).padStart(2, "0");

  return (
    <div className="tv">
      <header className="tv-head" style={{ alignItems: "center" }}>
        <div className="tv-brand">
          <span className="tag-recado">{bloco.nome}</span>
          <span className="cond" style={{ fontSize: "1.7vw", fontWeight: 600, color: "#c9cdd3" }}>
            {treino.nome}
          </span>
        </div>
        <span style={{ fontSize: "1.15vw", fontWeight: 600, color: "#8a8f98" }}>
          Exercício {ITEM + 1} de {bloco.itens.length} · {bloco.formato}
        </span>
      </header>

      <div className="foco-grid">
        <div className="foco-col" {...mEsq.props} style={mEsq.style}>
          <div className="foco-titulo">
            <span className="foco-n">{String(ITEM + 1).padStart(2, "0")}</span>
            <h1 className="foco-h1">{atual.nome}</h1>
          </div>
          <div className="foco-demo">Foto ou GIF da execução</div>
          <div className="foco-stats">
            <div className="stat">
              <div className="stat-k">Prescrição</div>
              <div className="stat-v" style={{ fontSize: "2.1vw" }}>{atual.prescricao}</div>
            </div>
            <div className="stat">
              <div className="stat-k">Bloco</div>
              <div className="stat-v" style={{ fontSize: "2.1vw" }}>{bloco.formato}</div>
            </div>
            <div className="stat">
              <div className="stat-k">Carga</div>
              <div className="stat-v">[KG]</div>
            </div>
            <div className="stat">
              <div className="stat-k">Cadência</div>
              <div className="stat-v">2-1-2</div>
            </div>
          </div>
        </div>

        <div className="foco-col">
          <div className="timer" {...mTimer.props} style={mTimer.style}>
            <div className="timer-k">Descanso</div>
            <div className="timer-v">
              {mm}:{ss}
            </div>
            <div className="timer-s">entre as séries</div>
          </div>
          <div className="proximos" {...mProx.props} style={mProx.style}>
            <div className="proximos-k">A seguir neste bloco</div>
            {proximos.map((e, i) => (
              <div className="prox" key={e.id}>
                <span className="ex-n">{String(ITEM + 2 + i).padStart(2, "0")}</span>
                <span className="prox-nome">{e.nome}</span>
                <span className="prox-serie">{e.prescricao}</span>
              </div>
            ))}
            <div className="card-obs">Tela do professor: trocar bloco ou exercício pelo celular.</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TelaFoco() {
  return (
    <Personalizacao telaId="foco">
      <Tela />
    </Personalizacao>
  );
}
