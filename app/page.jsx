"use client";

import { useEffect, useRef, useState } from "react";
import Icone from "./icone";

const grupos = [
  {
    nome: "Protótipo funcional",
    nota: "Rodam de verdade, com cronômetro e cache",
    itens: [
      { id: "f-tv", titulo: "TV · Treino do dia", src: "/tv", w: 1920, h: 1080 },
      { id: "f-foco", titulo: "TV · Modo foco", src: "/tv/foco", w: 1920, h: 1080 },
      { id: "f-painel", titulo: "Painel do professor", src: "/painel", w: 1440, h: 1100 },
      { id: "f-prog", titulo: "Programação por horário", src: "/painel/programacao", w: 1440, h: 900 },
    ],
  },
  {
    nome: "Telas da TV",
    nota: "Desenhos de referência",
    itens: [
      { id: "t-main", titulo: "Treino do dia", src: "/telas/Main.html", w: 1920, h: 1080 },
      { id: "t-foco", titulo: "Modo foco", src: "/telas/Foco.html", w: 1920, h: 1080 },
      { id: "t-larg", titulo: "Contagem de largada", src: "/telas/Largada.html", w: 1920, h: 1080 },
      { id: "t-rod", titulo: "Bloco em execução", src: "/telas/Rodando.html", w: 1920, h: 1080 },
      { id: "t-par", titulo: "Pareamento da TV", src: "/telas/Parear.html", w: 1920, h: 1080 },
    ],
  },
  {
    nome: "Painel do professor",
    nota: "Desenhos de referência",
    itens: [
      { id: "p-painel", titulo: "Painel (primeira versão)", src: "/telas/Painel.html", w: 1440, h: 800 },
      { id: "p-blocos", titulo: "Editor de blocos e modalidades", src: "/telas/Blocos.html", w: 1440, h: 1370 },
      { id: "p-prog", titulo: "Programação por horário", src: "/telas/Programacao.html", w: 1440, h: 920 },
      { id: "p-tvs", titulo: "Telas e TVs", src: "/telas/TelasTVs.html", w: 1440, h: 660 },
    ],
  },
  {
    nome: "Produto",
    nota: "Mapas e fluxos",
    itens: [
      { id: "d-jor", titulo: "Jornada do produto", src: "/telas/Jornada.html", w: 2160, h: 1616 },
      { id: "d-off", titulo: "Cache offline na TV", src: "/telas/Offline.html", w: 1840, h: 980 },
    ],
  },
];

const todos = grupos.flatMap((g) => g.itens);

export default function Home() {
  const [ativo, setAtivo] = useState(todos[0].id);
  const [real, setReal] = useState(false);
  const [larguraDisp, setLarguraDisp] = useState(1200);
  const palco = useRef(null);

  const tela = todos.find((t) => t.id === ativo) || todos[0];

  useEffect(() => {
    const medir = () => {
      if (palco.current) setLarguraDisp(palco.current.clientWidth);
    };
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, []);

  const escala = real ? 1 : Math.min(1, larguraDisp / tela.w);
  const altura = Math.round(tela.h * escala);

  return (
    <div className="proto">
      <aside className="proto-side">
        <a className="proto-brand" href="#" onClick={(e) => e.preventDefault()}>
          <span className="side-logo">
            <Icone size={20} />
          </span>
          <span className="cond" style={{ fontSize: 20, fontWeight: 700, letterSpacing: "0.04em" }}>
            Treino na TV
          </span>
        </a>

        {grupos.map((g) => (
          <div className="proto-grupo" key={g.nome}>
            <div className="proto-grupo-k">{g.nome}</div>
            <div className="proto-grupo-n">{g.nota}</div>
            {g.itens.map((t) => (
              <button
                key={t.id}
                type="button"
                className={"proto-item" + (t.id === ativo ? " on" : "")}
                onClick={() => setAtivo(t.id)}
              >
                {t.titulo}
              </button>
            ))}
          </div>
        ))}
      </aside>

      <main className="proto-main">
        <div className="proto-top">
          <div style={{ minWidth: 0 }}>
            <h1 className="proto-h1">{tela.titulo}</h1>
            <div className="proto-dim">
              {tela.w} × {tela.h} · {Math.round(escala * 100)}%
            </div>
          </div>
          <div className="proto-acoes">
            <button type="button" className="btn" onClick={() => setReal((v) => !v)}>
              {real ? "Ajustar à janela" : "Tamanho real"}
            </button>
            <a className="btn btn-primary" href={tela.src} target="_blank" rel="noreferrer">
              Abrir em nova aba
            </a>
          </div>
        </div>

        <div className="proto-palco" ref={palco}>
          <div className="proto-viewport" style={{ height: altura, overflow: real ? "auto" : "hidden" }}>
            <iframe
              key={tela.id}
              src={tela.src}
              title={tela.titulo}
              style={{
                width: tela.w,
                height: tela.h,
                transform: `scale(${escala})`,
                transformOrigin: "top left",
              }}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
