"use client";

import { useEffect, useRef, useState } from "react";
import Icone from "./icone";

const grupos = [
  {
    nome: "Nova jornada",
    nota: "Proposta navegável, com dados de exemplo",
    itens: [
      { id: "n-login", titulo: "Entrar", src: "/telas/App.html#/login", w: 1440, h: 900 },
      { id: "n-prof", titulo: "Início · Professor", src: "/telas/App.html#/inicio?papel=professor", w: 1440, h: 900 },
      { id: "n-ger", titulo: "Início · Gestão", src: "/telas/App.html#/inicio?papel=gestao", w: 1440, h: 900 },
      { id: "n-treino", titulo: "Montar treino", src: "/telas/App.html#/treino/mus?papel=professor", w: 1440, h: 1100 },
      { id: "n-tvs", titulo: "TVs", src: "/telas/App.html#/tvs?papel=gestao", w: 1440, h: 900 },
      { id: "n-prog", titulo: "Programação", src: "/telas/App.html#/programacao?papel=gestao", w: 1440, h: 900 },
      { id: "n-menu", titulo: "Opções de menu", src: "/telas/MenuOpcoes.html", w: 1440, h: 1100 },
      { id: "n-mapa", titulo: "Mapa da nova jornada", src: "/telas/JornadaNova.html", w: 1440, h: 900 },
    ],
  },
  {
    nome: "Telas da TV",
    nota: "Desenhos e telas que rodam",
    itens: [
      { id: "f-tv", titulo: "TV · Treino do dia", src: "/tv", w: 1920, h: 1080, vivo: true },
      { id: "f-foco", titulo: "TV · Modo foco", src: "/tv/foco", w: 1920, h: 1080, vivo: true },
      { id: "f-pubtv", titulo: "TV · Só propaganda", src: "/tv/propaganda", w: 1920, h: 1080, vivo: true },
      { id: "t-main", titulo: "Treino do dia", src: "/telas/Main.html", w: 1920, h: 1080 },
      { id: "t-foco", titulo: "Modo foco", src: "/telas/Foco.html", w: 1920, h: 1080 },
      { id: "t-larg", titulo: "Contagem de largada", src: "/telas/Largada.html", w: 1920, h: 1080 },
      { id: "t-rod", titulo: "Bloco em execução", src: "/telas/Rodando.html", w: 1920, h: 1080 },
      { id: "t-par", titulo: "Pareamento da TV", src: "/telas/Parear.html", w: 1920, h: 1080 },
    ],
  },
  {
    nome: "Entrada",
    nota: "Abertura, login e liberação de acesso",
    itens: [
      { id: "f-abertura", titulo: "Tela inicial", src: "/app", w: 1440, h: 900, vivo: true },
      { id: "f-login", titulo: "Login", src: "/login", w: 1440, h: 900, vivo: true },
      { id: "f-entrar", titulo: "Escolher perfil", src: "/entrar", w: 1440, h: 900, vivo: true },
      { id: "f-prof", titulo: "Início · Professor", src: "/professor", w: 1440, h: 900, vivo: true },
      { id: "f-ger", titulo: "Início · Gerenciamento", src: "/gerenciamento", w: 1440, h: 900, vivo: true },
    ],
  },
  {
    nome: "Painel do professor",
    nota: "Onde o treino é montado e publicado",
    itens: [
      { id: "f-painel", titulo: "Painel do professor", src: "/painel", w: 1440, h: 1100, vivo: true },
      { id: "f-mon", titulo: "Telas da TV ao vivo", src: "/painel/telas", w: 1440, h: 1200, vivo: true },
    ],
  },
  {
    nome: "Gerenciamento",
    nota: "Programação, mídia e aparência das telas",
    itens: [
      { id: "f-prog", titulo: "Programação por horário", src: "/painel/programacao", w: 1440, h: 1000, vivo: true },
      { id: "f-pub", titulo: "Propaganda", src: "/painel/propaganda", w: 1440, h: 1100, vivo: true },
      { id: "f-imp", titulo: "Importar treino de PDF", src: "/painel/importar", w: 1440, h: 1000, vivo: true },
      { id: "f-lay", titulo: "Layout das telas", src: "/painel/layout", w: 1440, h: 1200, vivo: true },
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
  const [modo, setModo] = useState("desktop");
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

  const celular = modo === "celular";
  const largura = celular ? 390 : tela.w;
  const alto = celular ? 844 : tela.h;
  const escala = real ? 1 : Math.min(1, larguraDisp / largura);
  const altura = Math.round(alto * escala);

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
                {t.vivo && <span className="proto-vivo">no ar</span>}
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
              {largura} × {alto} · {Math.round(escala * 100)}%
              {tela.vivo ? " · tela que funciona" : " · desenho de referência"}
            </div>
          </div>
          <div className="proto-acoes">
            <div className="proto-modo" role="group" aria-label="Formato da tela">
              <button
                type="button"
                className={!celular ? "on" : ""}
                aria-pressed={!celular}
                onClick={() => setModo("desktop")}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <rect x="2" y="4" width="20" height="13" rx="2" />
                  <path d="M8 21h8M12 17v4" />
                </svg>
                Desktop
              </button>
              <button
                type="button"
                className={celular ? "on" : ""}
                aria-pressed={celular}
                onClick={() => setModo("celular")}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <rect x="6" y="2" width="12" height="20" rx="3" />
                  <path d="M11 18.5h2" />
                </svg>
                Celular
              </button>
            </div>
            <button type="button" className="btn" onClick={() => setReal((v) => !v)}>
              {real ? "Ajustar à janela" : "Tamanho real"}
            </button>
            <a className="btn btn-primary" href={tela.src} target="_blank" rel="noreferrer">
              Abrir em nova aba
            </a>
          </div>
        </div>

        <div className="proto-palco" ref={palco}>
          <div
            className={"proto-viewport" + (celular ? " celular" : "")}
            style={{
              height: altura,
              width: celular ? Math.round(390 * escala) : "100%",
              overflow: real ? "auto" : "hidden",
            }}
          >
            <iframe
              key={tela.id + modo}
              src={tela.src}
              title={tela.titulo}
              style={{
                width: largura,
                height: alto,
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
