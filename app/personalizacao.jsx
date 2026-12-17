"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

const CHAVE = "treino-na-tv:config";
const CANAL = "treino-na-tv-config";

export const PADRAO = {
  modo: "padrao",
  cor: "#ff5c1a",
  zoom: 1,
  colunas: 3,
  cronometro: "lado",
  mostrar: { marca: true, relogio: true, recado: true, obs: true },
  pos: {},
};
export const CORES = ["#ff5c1a", "#3b82f6", "#22c55e", "#a855f7", "#eab308", "#f43f5e"];
const CORESL = CORES;

export function lerConfig() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return PADRAO;
    const v = JSON.parse(bruto);
    return { ...PADRAO, ...v, mostrar: { ...PADRAO.mostrar, ...(v.mostrar || {}) } };
  } catch (e) {
    return PADRAO;
  }
}

export function gravarConfig(valor) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(valor));
  } catch (e) {
    // segue só em memória
  }
  try {
    const ch = new BroadcastChannel(CANAL);
    ch.postMessage(valor);
    ch.close();
  } catch (e) {
    // navegador antigo: o evento storage resolve
  }
}

export function assinarConfig(aoMudar) {
  const noStorage = (e) => {
    if (e.key === CHAVE) aoMudar(lerConfig());
  };
  window.addEventListener("storage", noStorage);
  let ch = null;
  try {
    ch = new BroadcastChannel(CANAL);
    ch.onmessage = (e) => e.data && aoMudar(e.data);
  } catch (e) {
    ch = null;
  }
  return () => {
    window.removeEventListener("storage", noStorage);
    if (ch) ch.close();
  };
}

// Vale só quando o modo é personalizado.
export function aplicada(cfg) {
  return cfg && cfg.modo === "livre" ? cfg : PADRAO;
}

const Ctx = createContext(null);

export function useConfig() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useConfig fora da Personalizacao");
  return c;
}

export function Personalizacao({ telaId, children }) {
  const [cfg, setCfg] = useState(PADRAO);
  const [editando, setEditando] = useState(false);
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    setCfg(lerConfig());
    return assinarConfig(setCfg);
  }, []);

  const grava = useCallback((novo) => {
    setCfg(novo);
    gravarConfig(novo);
  }, []);

  // cor e tamanho valem para a página inteira
  useEffect(() => {
    const raiz = document.documentElement;
    raiz.style.setProperty("--accent", cfg.modo === "livre" ? cfg.cor : "#ff5c1a");
    document.body.style.zoom = cfg.modo === "livre" ? String(cfg.zoom) : "1";
  }, [cfg]);

  useEffect(() => {
    if (cfg.modo !== "livre") setEditando(false);
  }, [cfg.modo]);

  const posDaTela = (cfg.pos && cfg.pos[telaId]) || {};

  const movePara = useCallback(
    (id, ponto) => {
      setCfg((c) => {
        const pos = { ...(c.pos || {}) };
        pos[telaId] = { ...(pos[telaId] || {}), [id]: ponto };
        return { ...c, pos };
      });
    },
    [telaId]
  );

  const salva = useCallback(() => {
    setCfg((c) => {
      gravarConfig(c);
      return c;
    });
  }, []);

  const limpaTela = () => {
    const pos = { ...(cfg.pos || {}) };
    delete pos[telaId];
    grava({ ...cfg, pos });
  };

  const valor = {
    cfg,
    visual: aplicada(cfg),
    editando: cfg.modo === "livre" && editando,
    livre: cfg.modo === "livre",
    pos: posDaTela,
    movePara,
    salva,
  };

  return (
    <Ctx.Provider value={valor}>
      {children}
      <button
        type="button"
        className="cfg-btn"
        aria-label="Configurações de layout"
        onClick={() => setAberto((v) => !v)}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </button>

      {aberto && (
        <div className="cfg-painel" role="dialog" aria-label="Configurações de layout">
          <div className="cfg-topo">
            <b>Layout da tela</b>
            <button type="button" className="cfg-x" aria-label="Fechar configurações" onClick={() => setAberto(false)}>×</button>
          </div>

          <label className="cfg-opt">
            <input type="radio" name="modo" checked={cfg.modo === "padrao"} onChange={() => grava({ ...cfg, modo: "padrao" })} />
            <span><b>Layout padrão</b><span>Como foi desenhado, sem alterações</span></span>
          </label>
          <label className="cfg-opt">
            <input type="radio" name="modo" checked={cfg.modo === "livre"} onChange={() => grava({ ...cfg, modo: "livre" })} />
            <span><b>Personalizado</b><span>Você escolhe cores, tamanho e a posição de cada parte</span></span>
          </label>

          {cfg.modo === "livre" && (
            <div className="cfg-bloco">
              <button
                type="button"
                className={"cfg-acao" + (editando ? " on" : "")}
                onClick={() => {
                  setEditando((v) => !v);
                  salva();
                }}
              >
                {editando ? "Concluir a edição" : "Mover os elementos"}
              </button>
              <div className="cfg-dica">
                {editando
                  ? "Arraste com o dedo ou o mouse as partes destacadas."
                  : "Ative para arrastar logo, blocos e cronômetro."}
              </div>

              <div className="cfg-k">Cor de destaque</div>
              <div className="cfg-cores">
                {CORESL.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Usar a cor ${c}`}
                    className={"cfg-cor" + (cfg.cor === c ? " on" : "")}
                    style={{ background: c }}
                    onClick={() => grava({ ...cfg, cor: c })}
                  />
                ))}
              </div>

              <div className="cfg-k">Tamanho geral: {Math.round(cfg.zoom * 100)}%</div>
              <input
                className="cfg-range"
                type="range"
                min="0.8"
                max="1.3"
                step="0.05"
                value={cfg.zoom}
                aria-label="Tamanho geral da tela"
                onChange={(e) => grava({ ...cfg, zoom: Number(e.target.value) })}
              />

              <button type="button" className="cfg-reset" onClick={limpaTela}>
                Restaurar as posições desta tela
              </button>
            </div>
          )}
        </div>
      )}
    </Ctx.Provider>
  );
}

// Devolve as props para um elemento que o usuário pode arrastar.
export function useMovivel(id) {
  const { editando, pos, movePara, salva } = useConfig();
  const p = pos[id] || { x: 0, y: 0 };
  const arrasto = useRef(null);

  const props = {
    "data-movivel": editando ? "on" : undefined,
    onPointerDown: (e) => {
      if (!editando) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      arrasto.current = { px: e.clientX, py: e.clientY, x: p.x, y: p.y };
    },
    onPointerMove: (e) => {
      const a = arrasto.current;
      if (!editando || !a) return;
      movePara(id, { x: a.x + (e.clientX - a.px), y: a.y + (e.clientY - a.py) });
    },
    onPointerUp: () => {
      if (!arrasto.current) return;
      arrasto.current = null;
      salva();
    },
  };

  const style = p.x || p.y ? { transform: `translate(${p.x}px, ${p.y}px)` } : undefined;
  return { props, style };
}
