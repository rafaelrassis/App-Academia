"use client";

import { useEffect, useState } from "react";
import { treinos } from "../../../lib/data";

const treino = treinos[1];
const INDICE = 1;
const DESCANSO = 90;

export default function TelaFoco() {
  const [resta, setResta] = useState(DESCANSO);

  useEffect(() => {
    const reduz = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduz.matches) return;
    const t = setInterval(() => setResta((v) => (v <= 0 ? DESCANSO : v - 1)), 1000);
    return () => clearInterval(t);
  }, []);

  const atual = treino.exercicios[INDICE];
  const proximos = treino.exercicios.slice(INDICE + 1);
  const mm = String(Math.floor(resta / 60)).padStart(2, "0");
  const ss = String(resta % 60).padStart(2, "0");

  return (
    <div className="tv">
      <header className="tv-head" style={{ alignItems: "center" }}>
        <div className="tv-brand">
          <span className="tag-recado">Treino {treino.letra}</span>
          <span className="cond" style={{ fontSize: "1.7vw", fontWeight: 600, color: "#c9cdd3" }}>
            {treino.grupo}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "1.5vw" }}>
          <span style={{ fontSize: "1.15vw", fontWeight: 600, color: "#8a8f98" }}>
            Exercício {INDICE + 1} de {treino.exercicios.length}
          </span>
        </div>
      </header>

      <div className="foco-grid">
        <div className="foco-col">
          <div className="foco-titulo">
            <span className="foco-n">{String(INDICE + 1).padStart(2, "0")}</span>
            <h1 className="foco-h1">{atual.nome}</h1>
          </div>
          <div className="foco-demo">Foto ou GIF da execução</div>
          <div className="foco-stats">
            <div className="stat">
              <div className="stat-k">Séries</div>
              <div className="stat-v">{atual.series}</div>
            </div>
            <div className="stat">
              <div className="stat-k">Repetições</div>
              <div className="stat-v">{atual.reps}</div>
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
          <div className="timer">
            <div className="timer-k">Descanso</div>
            <div className="timer-v">
              {mm}:{ss}
            </div>
            <div className="timer-s">entre as séries</div>
          </div>
          <div className="proximos">
            <div className="proximos-k">A seguir</div>
            {proximos.map((e, i) => (
              <div className="prox" key={e.nome}>
                <span className="ex-n">{String(INDICE + 2 + i).padStart(2, "0")}</span>
                <span className="prox-nome">{e.nome}</span>
                <span className="prox-serie">
                  {e.series} × {e.reps}
                </span>
              </div>
            ))}
            <div className="card-obs">Tela do professor: trocar exercício pelo celular.</div>
          </div>
        </div>
      </div>
    </div>
  );
}
