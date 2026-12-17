"use client";

import { useEffect, useRef, useState } from "react";
import Nav from "../nav";
import Protegido from "../../protegido";
import { Personalizacao } from "../../personalizacao";
import { lerPropaganda, gravarPropaganda, assinarPropaganda } from "../../../lib/propaganda";

const CORES = ["#ff5c1a", "#3b82f6", "#22c55e", "#a855f7", "#eab308", "#f43f5e"];
const LIMITE = 900 * 1024;

let seq = 0;
const novoId = () => `pub-${Date.now().toString(36)}-${seq++}`;

function Tela() {
  const [dados, setDados] = useState({ intervalo: 10, pecas: [] });
  const [aviso, setAviso] = useState("");
  const campo = useRef(null);
  const alvoUpload = useRef(null);

  useEffect(() => {
    setDados(lerPropaganda());
    return assinarPropaganda(setDados);
  }, []);

  function salva(novo) {
    setDados(novo);
    if (!gravarPropaganda(novo)) {
      setAviso("Não consegui salvar: o armazenamento do navegador encheu. Use imagens menores.");
    }
  }

  const alteraPeca = (id, campoNome, valor) =>
    salva({ ...dados, pecas: dados.pecas.map((p) => (p.id === id ? { ...p, [campoNome]: valor } : p)) });

  const removePeca = (id) => salva({ ...dados, pecas: dados.pecas.filter((p) => p.id !== id) });

  const move = (id, passo) => {
    const i = dados.pecas.findIndex((p) => p.id === id);
    const j = i + passo;
    if (i < 0 || j < 0 || j >= dados.pecas.length) return;
    const lista = [...dados.pecas];
    [lista[i], lista[j]] = [lista[j], lista[i]];
    salva({ ...dados, pecas: lista });
  };

  const addCartaz = () =>
    salva({
      ...dados,
      pecas: [
        ...dados.pecas,
        {
          id: novoId(),
          nome: "Nova peça",
          anunciante: "",
          tipo: "cartaz",
          titulo: "Título do anúncio",
          texto: "Uma linha de apoio",
          cor: CORES[dados.pecas.length % CORES.length],
          duracao: 10,
          ativo: true,
        },
      ],
    });

  function pedeImagem(id) {
    alvoUpload.current = id;
    campo.current.click();
  }

  function recebeImagem(f) {
    if (!f) return;
    if (!/^image\//.test(f.type)) {
      setAviso("Só imagens por aqui (JPG, PNG ou WebP). Vídeo entra na versão com servidor.");
      return;
    }
    if (f.size > LIMITE) {
      setAviso(
        `Esta imagem tem ${(f.size / 1024 / 1024).toFixed(1)} MB. No protótipo o limite é 0,9 MB porque a imagem fica no próprio navegador.`
      );
      return;
    }
    const leitor = new FileReader();
    leitor.onload = () => {
      setAviso("");
      const id = alvoUpload.current;
      if (id) {
        salva({
          ...dados,
          pecas: dados.pecas.map((p) =>
            p.id === id ? { ...p, tipo: "imagem", midia: leitor.result, arquivo: f.name } : p
          ),
        });
      } else {
        salva({
          ...dados,
          pecas: [
            ...dados.pecas,
            {
              id: novoId(),
              nome: f.name.replace(/\.[^.]+$/, ""),
              anunciante: "",
              tipo: "imagem",
              midia: leitor.result,
              arquivo: f.name,
              duracao: 10,
              ativo: true,
            },
          ],
        });
      }
      alvoUpload.current = null;
    };
    leitor.readAsDataURL(f);
  }

  const ativas = dados.pecas.filter((p) => p.ativo);
  const ciclo = ativas.reduce((n, p) => n + (Number(p.duracao) || 0), 0);

  return (
    <div className="app">
      <Nav atual="/painel/propaganda" />
      <main className="main">
        <div className="topbar">
          <div>
            <h1 className="h1">Propaganda</h1>
            <div className="sub">
              {ativas.length} peças ativas · ciclo de {Math.floor(ciclo / 60)}min {ciclo % 60}s
            </div>
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <a className="btn" href="/tv/propaganda" target="_blank" rel="noreferrer">
              Abrir a TV de propaganda
            </a>
            <button type="button" className="btn btn-primary" onClick={addCartaz}>
              + Nova peça
            </button>
          </div>
        </div>

        {aviso && (
          <div className="prog-aviso" role="status">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
            </svg>
            <span><b>Atenção</b><span>{aviso}</span></span>
          </div>
        )}

        <div className="cols">
          <section className="col-main">
            {dados.pecas.map((p, i) => (
              <div className={"bloco pub" + (p.ativo ? "" : " pub-off")} key={p.id}>
                <div className="pub-cab">
                  <span className="item-n">{String(i + 1).padStart(2, "0")}</span>

                  <div className="pub-mini" style={{ background: p.tipo === "imagem" ? "#0f1114" : p.cor }}>
                    {p.tipo === "imagem" && p.midia ? (
                      <img src={p.midia} alt="" />
                    ) : (
                      <span>{(p.titulo || "").slice(0, 14)}</span>
                    )}
                  </div>

                  <label style={{ flex: "1 1 180px", minWidth: 0 }}>
                    <span className="sr">Nome da peça {i + 1}</span>
                    <input
                      className="bloco-nome"
                      style={{ width: "100%" }}
                      value={p.nome}
                      onChange={(e) => alteraPeca(p.id, "nome", e.target.value)}
                    />
                  </label>

                  <label>
                    <span className="sr">Duração em segundos</span>
                    <input
                      className="fld min-fld"
                      type="number"
                      min="3"
                      max="120"
                      value={p.duracao}
                      onChange={(e) => alteraPeca(p.id, "duracao", Number(e.target.value))}
                    />
                  </label>

                  <label className="pub-ativo">
                    <input
                      type="checkbox"
                      checked={!!p.ativo}
                      onChange={(e) => alteraPeca(p.id, "ativo", e.target.checked)}
                    />
                    No ar
                  </label>

                  <span className="pub-ordem">
                    <button type="button" aria-label={`Subir a peça ${p.nome}`} onClick={() => move(p.id, -1)}>↑</button>
                    <button type="button" aria-label={`Descer a peça ${p.nome}`} onClick={() => move(p.id, 1)}>↓</button>
                  </span>
                  <button type="button" className="rm" aria-label={`Remover a peça ${p.nome}`} onClick={() => removePeca(p.id)}>×</button>
                </div>

                <div className="pub-corpo">
                  <label>
                    <span className="k">Anunciante</span>
                    <input className="fld" value={p.anunciante || ""} placeholder="Quem paga o anúncio" onChange={(e) => alteraPeca(p.id, "anunciante", e.target.value)} />
                  </label>

                  {p.tipo === "cartaz" ? (
                    <>
                      <label>
                        <span className="k">Título na tela</span>
                        <input className="fld" value={p.titulo || ""} onChange={(e) => alteraPeca(p.id, "titulo", e.target.value)} />
                      </label>
                      <label>
                        <span className="k">Linha de apoio</span>
                        <input className="fld" value={p.texto || ""} onChange={(e) => alteraPeca(p.id, "texto", e.target.value)} />
                      </label>
                      <div>
                        <span className="k">Cor de fundo</span>
                        <div className="cfg-cores" style={{ marginTop: 8 }}>
                          {CORES.map((c) => (
                            <button
                              key={c}
                              type="button"
                              aria-label={`Fundo ${c}`}
                              className={"cfg-cor" + (p.cor === c ? " on" : "")}
                              style={{ background: c }}
                              onClick={() => alteraPeca(p.id, "cor", c)}
                            />
                          ))}
                        </div>
                      </div>
                      <button type="button" className="btn-min" onClick={() => pedeImagem(p.id)}>
                        Trocar por uma imagem
                      </button>
                    </>
                  ) : (
                    <>
                      <div>
                        <span className="k">Arquivo</span>
                        <div style={{ fontSize: 14, color: "#c9cdd3", marginTop: 6 }}>{p.arquivo || "imagem"}</div>
                      </div>
                      <button type="button" className="btn-min" onClick={() => pedeImagem(p.id)}>
                        Trocar a imagem
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}

            <div className="acoes">
              <button type="button" className="add" onClick={() => { alvoUpload.current = null; campo.current.click(); }}>
                + Enviar imagem do anunciante
              </button>
            </div>
            <input ref={campo} type="file" accept="image/*" className="sr" onChange={(e) => recebeImagem(e.target.files && e.target.files[0])} />
          </section>

          <aside className="col-side">
            <div className="painel">
              <div className="k" style={{ display: "block", paddingBottom: 10 }}>Onde isso aparece</div>
              <div style={{ fontSize: 14, color: "#c9cdd3", lineHeight: 1.7 }}>
                Na TV exclusiva de propaganda, em loop o dia todo<br />
                Nas faixas de propaganda da programação por horário<br />
                Nas faixas mistas, intercalado com o treino
              </div>
              <label style={{ display: "block", fontSize: 13, color: "#8a8f98", marginTop: 14 }}>
                Intervalo entre peças, em segundos
                <input
                  className="fld"
                  type="number"
                  min="0"
                  max="60"
                  style={{ marginTop: 6 }}
                  value={dados.intervalo}
                  onChange={(e) => salva({ ...dados, intervalo: Number(e.target.value) })}
                />
              </label>
            </div>

            <div className="painel">
              <div className="k" style={{ display: "block", paddingBottom: 10 }}>No protótipo</div>
              <div style={{ fontSize: 14, color: "#c9cdd3", lineHeight: 1.7 }}>
                As imagens ficam no navegador deste aparelho, com limite de 0,9 MB cada<br />
                Vídeo e imagens grandes pedem servidor e CDN<br />
                Para a TV ver as peças, abra a TV neste mesmo navegador
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default function Propaganda() {
  return (
    <Protegido>
    <Personalizacao telaId="propaganda">
      <Tela />
    </Personalizacao>
    </Protegido>
  );
}
