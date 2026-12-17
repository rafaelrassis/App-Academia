"use client";

import { useEffect, useRef, useState } from "react";
import Nav from "../nav";
import Protegido from "../../protegido";
import { PADRAO, CORES, PALETA_FUNDO, POSICOES_RELOGIO, lerConfig, gravarConfig, assinarConfig } from "../../personalizacao";

const TELAS = [
  { id: "tv", nome: "TV · Treino do dia", src: "/tv", w: 1920, h: 1080 },
  { id: "propaganda", nome: "TV · Propaganda", src: "/tv/propaganda", w: 1920, h: 1080 },
  { id: "foco", nome: "TV · Modo foco", src: "/tv/foco", w: 1920, h: 1080 },
  { id: "painel", nome: "Painel do professor", src: "/painel", w: 1440, h: 1000 },
];

const COLUNAS = [
  { v: 3, nome: "3 blocos lado a lado", desc: "Padrão, cabe o treino inteiro" },
  { v: 2, nome: "2 colunas", desc: "Letra maior, bom para TV menor" },
  { v: 1, nome: "Lista única", desc: "Máxima legibilidade de longe" },
];

const CRONOS = [
  { v: "lado", nome: "Cronômetro à direita", desc: "Exercícios à esquerda" },
  { v: "topo", nome: "Cronômetro no topo", desc: "Largura inteira, lista embaixo" },
  { v: "cheio", nome: "Cronômetro em tela cheia", desc: "Só o tempo, visível de longe" },
];

const PARTES = [
  ["marca", "Logo e nome da academia"],
  ["recado", "Faixa de recado"],
  ["obs", "Observações do treino"],
];

let seqL = 0;
const novoIdL = () => `lay-${Date.now().toString(36)}-${seqL++}`;

function TelaLayout() {
  const [cfg, setCfg] = useState(PADRAO);
  const [tela, setTela] = useState(TELAS[0]);
  const [larg, setLarg] = useState(900);
  const [nome, setNome] = useState("");
  const [avisoImg, setAvisoImg] = useState("");
  const campoImg = useRef(null);
  const palco = useRef(null);

  useEffect(() => {
    setCfg(lerConfig());
    return assinarConfig(setCfg);
  }, []);

  useEffect(() => {
    const medir = () => palco.current && setLarg(palco.current.clientWidth);
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, []);

  // Mexer em qualquer controle já liga o modo personalizado.
  function muda(parcial) {
    const novo = { ...cfg, ...parcial, modo: "livre" };
    setCfg(novo);
    gravarConfig(novo);
  }

  function mudaParte(chave, valor) {
    muda({ mostrar: { ...cfg.mostrar, [chave]: valor } });
  }

  function recebeFundo(f) {
    if (!f) return;
    if (!/^image\//.test(f.type)) {
      setAvisoImg("Escolha uma imagem (JPG, PNG ou WebP).");
      return;
    }
    if (f.size > 900 * 1024) {
      setAvisoImg(`A imagem tem ${(f.size / 1024 / 1024).toFixed(1)} MB. No protótipo o limite é 0,9 MB.`);
      return;
    }
    const leitor = new FileReader();
    leitor.onload = () => {
      setAvisoImg("");
      muda({ fundoImg: leitor.result, fundoArquivo: f.name });
    };
    leitor.readAsDataURL(f);
  }

  function salvaLayout() {
    const limpo = nome.trim();
    if (!limpo) return;
    const { layouts, ...resto } = cfg;
    const novo = {
      ...cfg,
      modo: "livre",
      layouts: [...(layouts || []), { id: novoIdL(), nome: limpo, em: new Date().toISOString(), cfg: { ...resto, modo: "livre" } }],
    };
    setCfg(novo);
    gravarConfig(novo);
    setNome("");
  }

  function aplicaLayout(l) {
    const novo = { ...l.cfg, layouts: cfg.layouts, pos: cfg.pos };
    setCfg(novo);
    gravarConfig(novo);
  }

  function apagaLayout(id) {
    const novo = { ...cfg, layouts: (cfg.layouts || []).filter((l) => l.id !== id) };
    setCfg(novo);
    gravarConfig(novo);
  }

  function voltaPadrao() {
    const novo = { ...PADRAO, pos: cfg.pos, layouts: cfg.layouts || [] };
    setCfg(novo);
    gravarConfig(novo);
  }

  const escala = Math.min(1, larg / tela.w);
  const personalizado = cfg.modo === "livre";

  return (
    <div className="app">
      <Nav atual="/painel/layout" />
      <main className="main">
        <div className="topbar">
          <div>
            <h1 className="h1">Layout das telas</h1>
            <div className="sub">
              {personalizado ? "Usando o layout personalizado da academia" : "Usando o layout padrão"}
            </div>
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <a className="btn" href={tela.src} target="_blank" rel="noreferrer">
              Abrir esta tela
            </a>
            <button type="button" className="btn" onClick={voltaPadrao} disabled={!personalizado}>
              Voltar ao padrão
            </button>
          </div>
        </div>

        <div className="abas-painel" role="tablist" aria-label="Telas">
          {TELAS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={t.id === tela.id}
              className={"aba-p" + (t.id === tela.id ? " on" : "")}
              onClick={() => setTela(t)}
            >
              {t.nome}
            </button>
          ))}
        </div>

        <div className="cols">
          <section className="col-main">
            <div className="lay-palco" ref={palco}>
              <div className="lay-moldura" style={{ height: Math.round(tela.h * escala) }}>
                <iframe
                  key={
                    tela.id + cfg.modo + cfg.cor + cfg.zoom + cfg.colunas + cfg.cronometro +
                    cfg.fundoCor + (cfg.fundoImg ? "img" + cfg.fundoVeu : "") + cfg.relogioPos +
                    JSON.stringify(cfg.mostrar)
                  }
                  src={tela.src}
                  title={`Prévia de ${tela.nome}`}
                  style={{ width: tela.w, height: tela.h, transform: `scale(${escala})`, transformOrigin: "top left" }}
                />
              </div>
              <div className="lay-legenda">
                Prévia ao vivo · {tela.w} × {tela.h} · {Math.round(escala * 100)}%
              </div>
            </div>
          </section>

          <aside className="col-side">
            <div className="painel">
              <div className="k" style={{ display: "block", paddingBottom: 10 }}>Cor de destaque</div>
              <div className="cfg-cores">
                {CORES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Usar a cor ${c}`}
                    className={"cfg-cor" + (cfg.cor === c && personalizado ? " on" : "")}
                    style={{ background: c }}
                    onClick={() => muda({ cor: c })}
                  />
                ))}
              </div>

              <div className="k" style={{ display: "block", marginTop: 18 }}>
                Tamanho geral: {Math.round(cfg.zoom * 100)}%
              </div>
              <input
                className="cfg-range"
                type="range"
                min="0.8"
                max="1.3"
                step="0.05"
                value={cfg.zoom}
                aria-label="Tamanho geral"
                onChange={(e) => muda({ zoom: Number(e.target.value) })}
              />
            </div>

            <div className="painel">
              <div className="k" style={{ display: "block", paddingBottom: 10 }}>Fundo das telas</div>

              <div className="lay-carrossel" role="group" aria-label="Cores de fundo">
                {PALETA_FUNDO.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Fundo ${c}`}
                    className={"lay-amostra" + (cfg.fundoCor === c && personalizado && !cfg.fundoImg ? " on" : "")}
                    style={{ background: c }}
                    onClick={() => muda({ fundoCor: c, fundoImg: null })}
                  />
                ))}
              </div>

              <div className="lay-cor-livre">
                <label>
                  <span className="sr">Escolher uma cor exata</span>
                  <input
                    type="color"
                    value={cfg.fundoCor || "#0c0d10"}
                    onChange={(e) => muda({ fundoCor: e.target.value, fundoImg: null })}
                  />
                </label>
                <span>{(cfg.fundoCor || "#0c0d10").toUpperCase()}</span>
              </div>

              <div className="k" style={{ display: "block", marginTop: 18, paddingBottom: 8 }}>Imagem de fundo</div>
              {cfg.fundoImg ? (
                <>
                  <div className="lay-img-previa" style={{ backgroundImage: `url(${cfg.fundoImg})` }} />
                  <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                    <button type="button" className="btn-min" onClick={() => campoImg.current.click()}>Trocar imagem</button>
                    <button type="button" className="btn-min" onClick={() => muda({ fundoImg: null })}>Remover</button>
                  </div>
                  <div className="k" style={{ display: "block", marginTop: 16 }}>
                    Escurecer a imagem: {Math.round((cfg.fundoVeu ?? 0.45) * 100)}%
                  </div>
                  <input
                    className="cfg-range"
                    type="range"
                    min="0"
                    max="0.85"
                    step="0.05"
                    value={cfg.fundoVeu ?? 0.45}
                    aria-label="Escurecer a imagem de fundo"
                    onChange={(e) => muda({ fundoVeu: Number(e.target.value) })}
                  />
                  <div style={{ fontSize: 12, color: "#8a8f98", lineHeight: 1.45, marginTop: 6 }}>
                    Sem escurecer, o texto da TV some sobre a foto.
                  </div>
                </>
              ) : (
                <button type="button" className="add" onClick={() => campoImg.current.click()}>
                  + Importar imagem
                </button>
              )}
              <input
                ref={campoImg}
                type="file"
                accept="image/*"
                className="sr"
                onChange={(e) => recebeFundo(e.target.files && e.target.files[0])}
              />
              {avisoImg && (
                <div style={{ fontSize: 13, color: "#ffc247", marginTop: 10, lineHeight: 1.45 }}>{avisoImg}</div>
              )}
            </div>

            <div className="painel">
              <div className="k" style={{ display: "block", paddingBottom: 12 }}>Data e hora</div>
              {POSICOES_RELOGIO.map((o) => (
                <label className="opt" key={o.v} style={{ alignItems: "center" }}>
                  <input
                    type="radio"
                    name="rel"
                    checked={(cfg.relogioPos || "sup-dir") === o.v}
                    onChange={() => muda({ relogioPos: o.v, mostrar: { ...cfg.mostrar, relogio: o.v !== "oculto" } })}
                    style={{ accentColor: "#ff5c1a" }}
                  />
                  <span><b style={{ fontWeight: 500 }}>{o.nome}</b></span>
                </label>
              ))}
            </div>

            <div className="painel">
              <div className="k" style={{ display: "block", paddingBottom: 12 }}>Mural de blocos</div>
              {COLUNAS.map((o) => (
                <label className="opt" key={o.v}>
                  <input
                    type="radio"
                    name="col"
                    checked={cfg.colunas === o.v}
                    onChange={() => muda({ colunas: o.v })}
                    style={{ marginTop: 3, accentColor: "#ff5c1a" }}
                  />
                  <span><b>{o.nome}</b><span>{o.desc}</span></span>
                </label>
              ))}
            </div>

            <div className="painel">
              <div className="k" style={{ display: "block", paddingBottom: 12 }}>Bloco em execução</div>
              {CRONOS.map((o) => (
                <label className="opt" key={o.v}>
                  <input
                    type="radio"
                    name="cro"
                    checked={cfg.cronometro === o.v}
                    onChange={() => muda({ cronometro: o.v })}
                    style={{ marginTop: 3, accentColor: "#ff5c1a" }}
                  />
                  <span><b>{o.nome}</b><span>{o.desc}</span></span>
                </label>
              ))}
            </div>

            <div className="painel">
              <div className="k" style={{ display: "block", paddingBottom: 12 }}>O que aparece na TV</div>
              {PARTES.map(([chave, nome]) => (
                <label className="opt" key={chave} style={{ alignItems: "center" }}>
                  <input
                    type="checkbox"
                    checked={!!cfg.mostrar[chave]}
                    onChange={(e) => mudaParte(chave, e.target.checked)}
                    style={{ width: 18, height: 18, accentColor: "#ff5c1a" }}
                  />
                  <span><b style={{ fontWeight: 500 }}>{nome}</b></span>
                </label>
              ))}
            </div>

            <div className="painel">
              <div className="k" style={{ display: "block", paddingBottom: 10 }}>Salvar este layout</div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <label style={{ flex: "1 1 150px", minWidth: 0 }}>
                  <span className="sr">Nome do layout</span>
                  <input
                    className="fld"
                    value={nome}
                    placeholder="Ex.: TV da musculação"
                    onChange={(e) => setNome(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && salvaLayout()}
                  />
                </label>
                <button type="button" className="btn btn-primary" onClick={salvaLayout} disabled={!nome.trim()}>
                  Salvar
                </button>
              </div>

              {(cfg.layouts || []).length > 0 && (
                <div style={{ marginTop: 14 }}>
                  {cfg.layouts.map((l) => (
                    <div className="salvos-item" key={l.id}>
                      <div>
                        <b>{l.nome}</b>
                        <em>
                          {l.cfg.fundoImg ? "fundo com imagem" : (l.cfg.fundoCor || "#0c0d10").toUpperCase()} ·{" "}
                          {l.cfg.colunas} col · {Math.round((l.cfg.zoom || 1) * 100)}%
                        </em>
                      </div>
                      <span style={{ display: "flex", gap: 8 }}>
                        <button type="button" className="btn-ins" onClick={() => aplicaLayout(l)}>Aplicar</button>
                        <button type="button" className="rm" aria-label={`Apagar o layout ${l.nome}`} onClick={() => apagaLayout(l.id)}>×</button>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ background: "rgba(255,92,26,0.1)", border: "1px solid rgba(255,92,26,0.3)", borderRadius: 18, padding: 20 }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: "#ffa072" }}>Mover as partes com o dedo</div>
              <div style={{ fontSize: 13, color: "#c9cdd3", marginTop: 6, lineHeight: 1.5 }}>
                Abra a tela e use a engrenagem no canto: lá dá para arrastar logo, blocos e cronômetro para onde quiser.
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default function Layout() {
  return (
    <Protegido>
      <TelaLayout />
    </Protegido>
  );
}
