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
  fundo: "grafite",
  fundoCor: "#0c0d10",
  fundoImg: null,
  fundoVeu: 0.45,
  relogioPos: "sup-dir",
  mostrar: { marca: true, relogio: true, recado: true, obs: true },
  pos: {},
  layouts: [],
};

export const FUNDOS = [
  {
    id: "grafite", nome: "Grafite", amostra: "#0c0d10",
    vars: { "--bg": "#0c0d10", "--surface": "#15171c", "--surface-2": "#1c1f25",
            "--text": "#f5f6f7", "--muted": "#9aa0a9", "--muted-2": "#8a8f98",
            "--line": "rgba(255,255,255,0.08)" },
  },
  {
    id: "preto", nome: "Preto puro", amostra: "#000000",
    vars: { "--bg": "#000000", "--surface": "#0d0d0d", "--surface-2": "#151515",
            "--text": "#ffffff", "--muted": "#a3a3a3", "--muted-2": "#8f8f8f",
            "--line": "rgba(255,255,255,0.1)" },
  },
  {
    id: "carvao", nome: "Carvão", amostra: "#1e2127",
    vars: { "--bg": "#16181d", "--surface": "#1e2127", "--surface-2": "#262a32",
            "--text": "#f3f4f6", "--muted": "#a6acb6", "--muted-2": "#949aa4",
            "--line": "rgba(255,255,255,0.1)" },
  },
  {
    id: "marinho", nome: "Marinho", amostra: "#111a2e",
    vars: { "--bg": "#0a1020", "--surface": "#111a2e", "--surface-2": "#182338",
            "--text": "#f1f4fa", "--muted": "#a2abbd", "--muted-2": "#919cb0",
            "--line": "rgba(255,255,255,0.1)" },
  },
  {
    id: "claro", nome: "Claro", amostra: "#f0f1f3",
    vars: { "--bg": "#f3f4f6", "--surface": "#ffffff", "--surface-2": "#eceef1",
            "--text": "#14161a", "--muted": "#52585f", "--muted-2": "#5e646c",
            "--line": "rgba(0,0,0,0.12)" },
  },
];

// Paleta larga do carrossel: neutros e matizes em três claridades.
function hsl(h, s, l) {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const v = l / 100 - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
    return Math.round(255 * v).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

export const PALETA_FUNDO = (() => {
  const cores = ["#000000", "#0c0d10", "#16181d", "#1e2127", "#2a2d33", "#3a3f47", "#f3f4f6", "#ffffff"];
  [7, 13, 22].forEach((l) => {
    for (let h = 0; h < 360; h += 15) cores.push(hsl(h, 42, l));
  });
  return cores;
})();

function paraRgb(hex) {
  const v = String(hex || "#000000").replace("#", "");
  const n = v.length === 3 ? v.split("").map((c) => c + c).join("") : v;
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) || 0);
}
const canal = (c) => {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
};
function mistura(hex, alvo, p) {
  const a = paraRgb(hex);
  const b = paraRgb(alvo);
  return (
    "#" +
    a.map((v, i) => Math.round(v + (b[i] - v) * p).toString(16).padStart(2, "0")).join("")
  );
}

// A partir da cor de fundo, deriva cartões, texto e linhas com contraste.
export function varsDoFundo(hex) {
  const [r, g, b] = paraRgb(hex);
  const lum = 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
  const claro = lum > 0.32;
  const alvo = claro ? "#000000" : "#ffffff";
  return {
    "--bg": hex,
    "--surface": mistura(hex, alvo, claro ? 0.05 : 0.07),
    "--surface-2": mistura(hex, alvo, claro ? 0.1 : 0.13),
    "--text": claro ? "#14161a" : "#f5f6f7",
    "--muted": claro ? "#4b5157" : "#9aa0a9",
    "--muted-2": claro ? "#565c63" : "#8a8f98",
    "--line": claro ? "rgba(0,0,0,0.14)" : "rgba(255,255,255,0.1)",
  };
}

export const POSICOES_RELOGIO = [
  { v: "sup-dir", nome: "Canto superior direito" },
  { v: "sup-esq", nome: "Canto superior esquerdo" },
  { v: "inf-dir", nome: "Canto inferior direito" },
  { v: "inf-esq", nome: "Canto inferior esquerdo" },
  { v: "oculto", nome: "Não mostrar" },
];
export const CORES = ["#ff5c1a", "#3b82f6", "#22c55e", "#a855f7", "#eab308", "#f43f5e"];
const CORESL = CORES;

export function lerConfig() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return PADRAO;
    const v = JSON.parse(bruto);
    return {
      ...PADRAO,
      ...v,
      mostrar: { ...PADRAO.mostrar, ...(v.mostrar || {}) },
      layouts: v.layouts || [],
    };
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

  // cor, fundo e tamanho valem para a página inteira
  useEffect(() => {
    const raiz = document.documentElement;
    const v = aplicada(cfg);
    raiz.style.setProperty("--accent", v.cor);
    const vars = varsDoFundo(v.fundoCor || "#0c0d10");
    Object.keys(vars).forEach((k) => raiz.style.setProperty(k, vars[k]));
    if (v.fundoImg) {
      const veu = typeof v.fundoVeu === "number" ? v.fundoVeu : 0.45;
      document.body.style.backgroundImage = `linear-gradient(rgba(0,0,0,${veu}), rgba(0,0,0,${veu})), url(${v.fundoImg})`;
      document.body.style.backgroundSize = "cover";
      document.body.style.backgroundPosition = "center";
      document.body.style.backgroundAttachment = "fixed";
    } else {
      document.body.style.backgroundImage = "";
    }
    document.body.style.zoom = String(v.zoom);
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
