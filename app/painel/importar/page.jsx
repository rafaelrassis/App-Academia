"use client";

import { useEffect, useRef, useState } from "react";
import Nav from "../nav";
import Protegido from "../../protegido";
import { Personalizacao } from "../../personalizacao";
import { lePdf, interpreta } from "../../../lib/lepdf";
import { lerImportado, gravarImportado } from "../../../lib/importado";
import { formatos } from "../../../lib/data";

function Tela() {
  const [estado, setEstado] = useState("vazio"); // vazio, lendo, pronto, erro
  const [erro, setErro] = useState("");
  const [arquivo, setArquivo] = useState("");
  const [bruto, setBruto] = useState([]);
  const [treino, setTreino] = useState(null);
  const [publicado, setPublicado] = useState(null);
  const [sobre, setSobre] = useState(false);
  const campo = useRef(null);

  useEffect(() => {
    setPublicado(lerImportado());
  }, []);

  async function processa(f) {
    if (!f) return;
    if (!/\.pdf$/i.test(f.name)) {
      setEstado("erro");
      setErro("O arquivo precisa ser um PDF.");
      return;
    }
    setEstado("lendo");
    setArquivo(f.name);
    setErro("");
    try {
      const linhas = await lePdf(f);
      if (!linhas.length) {
        setEstado("erro");
        setErro(
          "Não há texto neste PDF. Provavelmente é a imagem de uma folha escaneada ou uma foto, e aí só com OCR."
        );
        return;
      }
      setBruto(linhas);
      setTreino(interpreta(linhas));
      setEstado("pronto");
    } catch (e) {
      setEstado("erro");
      setErro("Não consegui abrir este PDF: " + (e && e.message ? e.message : "arquivo inválido"));
    }
  }

  const alteraBloco = (id, campoNome, valor) =>
    setTreino((t) => ({
      ...t,
      blocos: t.blocos.map((b) => (b.id === id ? { ...b, [campoNome]: valor } : b)),
    }));

  const alteraItem = (blocoId, itemId, campoNome, valor) =>
    setTreino((t) => ({
      ...t,
      blocos: t.blocos.map((b) =>
        b.id === blocoId
          ? { ...b, itens: b.itens.map((i) => (i.id === itemId ? { ...i, [campoNome]: valor } : i)) }
          : b
      ),
    }));

  const removeItem = (blocoId, itemId) =>
    setTreino((t) => ({
      ...t,
      blocos: t.blocos.map((b) =>
        b.id === blocoId ? { ...b, itens: b.itens.filter((i) => i.id !== itemId) } : b
      ),
    }));

  const removeBloco = (id) =>
    setTreino((t) => ({ ...t, blocos: t.blocos.filter((b) => b.id !== id) }));

  function publica() {
    const pacote = { ...treino, origem: arquivo, importadoEm: new Date().toISOString() };
    gravarImportado(pacote);
    setPublicado(pacote);
  }

  function descarta() {
    gravarImportado(null);
    setPublicado(null);
  }

  const totalEx = treino ? treino.blocos.reduce((n, b) => n + b.itens.length, 0) : 0;

  return (
    <div className="app">
      <Nav atual="/painel/importar" />
      <main className="main">
        <div className="topbar">
          <div>
            <h1 className="h1">Importar treino de PDF</h1>
            <div className="sub">Para franquias que recebem o treino pronto da matriz</div>
          </div>
        </div>

        {publicado && (
          <div className="rodando-aviso">
            <b>No ar: {publicado.nome}</b>
            <span>
              de {publicado.origem} · {publicado.blocos.length} blocos · as telas já estão usando este treino
            </span>
            <button type="button" className="btn-stop" onClick={descarta} style={{ marginLeft: "auto" }}>
              Voltar aos treinos do app
            </button>
          </div>
        )}

        <div className="cols">
          <section className="col-main">
            <div
              className={"solta" + (estado === "lendo" ? " lendo" : "")}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                processa(e.dataTransfer.files && e.dataTransfer.files[0]);
              }}
            >
              <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6M12 18v-6M9 15l3-3 3 3" />
              </svg>
              <b>{estado === "lendo" ? "Lendo o PDF…" : "Arraste o PDF do treino aqui"}</b>
              <span>ou escolha o arquivo no computador ou no celular</span>
              <button type="button" className="btn btn-primary" onClick={() => campo.current.click()}>
                Escolher PDF
              </button>
              <input
                ref={campo}
                type="file"
                accept="application/pdf,.pdf"
                className="sr"
                onChange={(e) => processa(e.target.files && e.target.files[0])}
              />
            </div>

            {estado === "erro" && (
              <div className="prog-aviso" role="status" style={{ marginTop: 18 }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
                </svg>
                <span>
                  <b>Não deu para importar</b>
                  <span>{erro}</span>
                </span>
              </div>
            )}

            {estado === "pronto" && treino && (
              <>
                <div className="imp-topo">
                  <div style={{ minWidth: 0 }}>
                    <label>
                      <span className="sr">Nome do treino</span>
                      <input
                        className="bloco-nome cond"
                        style={{ fontSize: 26, fontWeight: 700, width: "100%" }}
                        value={treino.nome}
                        onChange={(e) => setTreino((t) => ({ ...t, nome: e.target.value }))}
                      />
                    </label>
                    <div className="sub" style={{ paddingLeft: 8 }}>
                      {arquivo} · {treino.blocos.length} blocos · {totalEx} exercícios reconhecidos
                    </div>
                  </div>
                  <button type="button" className="btn btn-primary" onClick={publica}>
                    Publicar nas telas
                  </button>
                </div>

                {treino.blocos.length === 0 && (
                  <div className="prog-aviso" role="status">
                    <span>
                      <b>Nada reconhecido</b>
                      <span>O texto saiu do PDF, mas não achei linhas no formato exercício + prescrição. Confira o texto extraído abaixo.</span>
                    </span>
                  </div>
                )}

                {treino.blocos.map((b, bi) => (
                  <div className="bloco" key={b.id}>
                    <div className="bloco-head">
                      <span className="item-n">{String(bi + 1).padStart(2, "0")}</span>
                      <label style={{ flex: "1 1 180px", minWidth: 0 }}>
                        <span className="sr">Nome do bloco {bi + 1}</span>
                        <input
                          className="bloco-nome"
                          style={{ width: "100%" }}
                          value={b.nome}
                          onChange={(e) => alteraBloco(b.id, "nome", e.target.value)}
                        />
                      </label>
                      <label>
                        <span className="sr">Formato do bloco {bi + 1}</span>
                        <select
                          className="fld bloco-fmt"
                          value={formatos.includes(b.formato) ? b.formato : "Tempo livre"}
                          onChange={(e) => alteraBloco(b.id, "formato", e.target.value)}
                        >
                          {formatos.map((f) => (
                            <option key={f} value={f}>{f}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        <span className="sr">Minutos do bloco {bi + 1}</span>
                        <input
                          className="fld min-fld"
                          type="number"
                          min="0"
                          value={b.minutos || 0}
                          onChange={(e) => alteraBloco(b.id, "minutos", Number(e.target.value))}
                        />
                      </label>
                      <button type="button" className="rm" aria-label={`Remover bloco ${b.nome}`} onClick={() => removeBloco(b.id)}>×</button>
                    </div>

                    {b.itens.map((it, ii) => (
                      <div className="item" key={it.id}>
                        <span className="item-n">{String(ii + 1).padStart(2, "0")}</span>
                        <label>
                          <span className="sr">Exercício {ii + 1}</span>
                          <input className="fld" value={it.nome} onChange={(e) => alteraItem(b.id, it.id, "nome", e.target.value)} />
                        </label>
                        <label>
                          <span className="sr">Prescrição do exercício {ii + 1}</span>
                          <input className="fld" value={it.prescricao} onChange={(e) => alteraItem(b.id, it.id, "prescricao", e.target.value)} />
                        </label>
                        <button type="button" className="rm" aria-label={`Remover exercício ${ii + 1}`} onClick={() => removeItem(b.id, it.id)}>×</button>
                      </div>
                    ))}
                  </div>
                ))}

                <button type="button" className="btn-min" onClick={() => setSobre((v) => !v)}>
                  {sobre ? "Esconder o texto extraído" : "Ver o texto extraído do PDF"}
                </button>
                {sobre && (
                  <pre className="imp-bruto">{bruto.join("\n")}</pre>
                )}
              </>
            )}
          </section>

          <aside className="col-side">
            <div className="painel">
              <div className="k" style={{ display: "block", paddingBottom: 10 }}>Como funciona</div>
              <div style={{ fontSize: 14, color: "#c9cdd3", lineHeight: 1.7 }}>
                O PDF é lido aqui no aparelho, sem subir para servidor<br />
                Cada linha com exercício e prescrição vira um item<br />
                Palavras como aquecimento, metcon e AMRAP viram blocos<br />
                Você confere e corrige antes de publicar<br />
                Ao publicar, a TV e o painel passam a usar este treino
              </div>
            </div>

            <div className="painel">
              <div className="k" style={{ display: "block", paddingBottom: 10 }}>O que não funciona</div>
              <div style={{ fontSize: 14, color: "#c9cdd3", lineHeight: 1.7 }}>
                PDF escaneado ou foto de folha: não tem texto, precisa de OCR<br />
                Planilhas em imagem: mesma coisa<br />
                Layout muito fora do padrão pode sair bagunçado, por isso a revisão
              </div>
            </div>

            <div style={{ background: "rgba(255,92,26,0.1)", border: "1px solid rgba(255,92,26,0.3)", borderRadius: 18, padding: 20 }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: "#ffa072" }}>Franquia</div>
              <div style={{ fontSize: 13, color: "#c9cdd3", marginTop: 6, lineHeight: 1.5 }}>
                A matriz manda o PDF da semana, a unidade importa e publica. Nada é digitado de novo.
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default function Importar() {
  return (
    <Protegido>
    <Personalizacao telaId="importar">
      <Tela />
    </Personalizacao>
    </Protegido>
  );
}
