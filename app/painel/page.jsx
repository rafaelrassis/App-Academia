"use client";

import { useState } from "react";
import Nav from "./nav";
import { modalidades as iniciais, formatos } from "../../lib/data";

let seq = 0;
const novoId = (p) => `${p}-${Date.now().toString(36)}-${seq++}`;

export default function Painel() {
  const [dados, setDados] = useState(iniciais);
  const [ativa, setAtiva] = useState(iniciais[0].id);

  const mod = dados.find((m) => m.id === ativa) || dados[0];
  const treino = mod.treino;

  function alteraTreino(fn) {
    setDados((ds) =>
      ds.map((m) => (m.id === mod.id ? { ...m, treino: fn(m.treino) } : m))
    );
  }

  function alteraBloco(blocoId, fn) {
    alteraTreino((t) => ({
      ...t,
      blocos: t.blocos.map((b) => (b.id === blocoId ? fn(b) : b)),
    }));
  }

  const addBloco = () =>
    alteraTreino((t) => ({
      ...t,
      blocos: [
        ...t.blocos,
        { id: novoId("b"), nome: "Novo bloco", formato: "Séries", itens: [{ id: novoId("i"), nome: "", prescricao: "" }] },
      ],
    }));

  const removeBloco = (id) =>
    alteraTreino((t) => ({ ...t, blocos: t.blocos.filter((b) => b.id !== id) }));

  const addItem = (blocoId) =>
    alteraBloco(blocoId, (b) => ({
      ...b,
      itens: [...b.itens, { id: novoId("i"), nome: "", prescricao: "" }],
    }));

  const removeItem = (blocoId, itemId) =>
    alteraBloco(blocoId, (b) => ({ ...b, itens: b.itens.filter((i) => i.id !== itemId) }));

  const editaItem = (blocoId, itemId, campo, valor) =>
    alteraBloco(blocoId, (b) => ({
      ...b,
      itens: b.itens.map((i) => (i.id === itemId ? { ...i, [campo]: valor } : i)),
    }));

  const addModalidade = () => {
    const id = novoId("mod");
    setDados((ds) => [
      ...ds,
      {
        id,
        nome: "Nova modalidade",
        treino: {
          nome: "Novo treino",
          duracao: "—",
          obs: "",
          blocos: [{ id: novoId("b"), nome: "Bloco 1", formato: "Séries", itens: [{ id: novoId("i"), nome: "", prescricao: "" }] }],
        },
      },
    ]);
    setAtiva(id);
  };

  const renomeiaModalidade = (nome) =>
    setDados((ds) => ds.map((m) => (m.id === mod.id ? { ...m, nome } : m)));

  const totalEx = treino.blocos.reduce((n, b) => n + b.itens.length, 0);

  return (
    <div className="app">
      <Nav atual="/painel" />
      <main className="main">
        <div className="abas-painel" role="tablist" aria-label="Modalidades">
          {dados.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={m.id === mod.id}
              className={"aba-p" + (m.id === mod.id ? " on" : "")}
              onClick={() => setAtiva(m.id)}
            >
              {m.nome}
            </button>
          ))}
          <button type="button" className="btn-min" onClick={addModalidade}>
            + Modalidade
          </button>
        </div>

        <div className="topbar">
          <div style={{ flex: "1 1 320px", minWidth: 0 }}>
            <label>
              <span className="sr">Nome da modalidade</span>
              <input
                className="bloco-nome cond"
                style={{ fontSize: 15, letterSpacing: "0.08em", color: "#ff5c1a" }}
                value={mod.nome}
                onChange={(e) => renomeiaModalidade(e.target.value)}
              />
            </label>
            <label>
              <span className="sr">Nome do treino</span>
              <input
                className="bloco-nome cond"
                style={{ fontSize: 30, fontWeight: 700, width: "100%" }}
                value={treino.nome}
                onChange={(e) => alteraTreino((t) => ({ ...t, nome: e.target.value }))}
              />
            </label>
            <div className="sub" style={{ paddingLeft: 8 }}>
              {treino.blocos.length} blocos · {totalEx} exercícios · {treino.duracao}
            </div>
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <button type="button" className="btn">Pré-visualizar</button>
            <button type="button" className="btn btn-primary">Enviar para a TV</button>
          </div>
        </div>

        <div className="cols">
          <section className="col-main">
            {treino.blocos.map((b, bi) => (
              <div className="bloco" key={b.id}>
                <div className="bloco-head">
                  <span className="item-n">{String(bi + 1).padStart(2, "0")}</span>
                  <label style={{ flex: "1 1 200px", minWidth: 0 }}>
                    <span className="sr">Nome do bloco {bi + 1}</span>
                    <input
                      className="bloco-nome"
                      style={{ width: "100%" }}
                      value={b.nome}
                      onChange={(e) => alteraBloco(b.id, (x) => ({ ...x, nome: e.target.value }))}
                    />
                  </label>
                  <label>
                    <span className="sr">Formato do bloco {bi + 1}</span>
                    <select
                      className="fld bloco-fmt"
                      value={formatos.includes(b.formato) ? b.formato : "Tempo livre"}
                      onChange={(e) => alteraBloco(b.id, (x) => ({ ...x, formato: e.target.value }))}
                    >
                      {formatos.map((f) => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    className="rm"
                    aria-label={`Remover bloco ${b.nome}`}
                    onClick={() => removeBloco(b.id)}
                  >
                    ×
                  </button>
                </div>

                {b.itens.map((it, ii) => (
                  <div className="item" key={it.id}>
                    <span className="item-n">{String(ii + 1).padStart(2, "0")}</span>
                    <label>
                      <span className="sr">Exercício {ii + 1} do bloco {b.nome}</span>
                      <input
                        className="fld"
                        value={it.nome}
                        placeholder="Nome do exercício"
                        onChange={(e) => editaItem(b.id, it.id, "nome", e.target.value)}
                      />
                    </label>
                    <label>
                      <span className="sr">Prescrição do exercício {ii + 1}</span>
                      <input
                        className="fld"
                        value={it.prescricao}
                        placeholder="4 × 10 · 90s"
                        onChange={(e) => editaItem(b.id, it.id, "prescricao", e.target.value)}
                      />
                    </label>
                    <button
                      type="button"
                      className="rm"
                      aria-label={`Remover exercício ${ii + 1} do bloco ${b.nome}`}
                      onClick={() => removeItem(b.id, it.id)}
                    >
                      ×
                    </button>
                  </div>
                ))}

                <div className="acoes">
                  <button type="button" className="btn-min" onClick={() => addItem(b.id)}>
                    + Exercício neste bloco
                  </button>
                </div>
              </div>
            ))}

            <button type="button" className="add btn-bloco" onClick={addBloco}>
              + Novo bloco
            </button>
          </section>

          <aside className="col-side">
            <div className="painel">
              <div className="k">Enviar para</div>
              <div className="tv-item">
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600 }}>TV · Musculação</div>
                  <div className="on-dot">Online</div>
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: "#c9cdd3" }}>
                  <input type="checkbox" defaultChecked style={{ width: 18, height: 18, accentColor: "#ff5c1a" }} />
                  Ativa
                </label>
              </div>
              <div className="tv-item" style={{ borderBottom: "none" }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600 }}>TV · Área funcional</div>
                  <div className="on-dot">Online</div>
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: "#c9cdd3" }}>
                  <input type="checkbox" style={{ width: 18, height: 18, accentColor: "#ff5c1a" }} />
                  Ativa
                </label>
              </div>
            </div>

            <div className="painel">
              <div className="k" style={{ paddingBottom: 14, display: "block" }}>Modo de exibição</div>
              <label className="opt">
                <input type="radio" name="modo" defaultChecked style={{ marginTop: 3, accentColor: "#ff5c1a" }} />
                <span><b>Blocos lado a lado</b><span>Todos os blocos do treino na mesma tela</span></span>
              </label>
              <label className="opt">
                <input type="radio" name="modo" style={{ marginTop: 3, accentColor: "#ff5c1a" }} />
                <span><b>Um bloco por vez</b><span>Rodízio entre os blocos a cada 20s</span></span>
              </label>
              <label className="opt">
                <input type="radio" name="modo" style={{ marginTop: 3, accentColor: "#ff5c1a" }} />
                <span><b>Modo foco</b><span>Um exercício por vez, com cronômetro</span></span>
              </label>
            </div>

            <div className="painel">
              <label style={{ display: "block" }}>
                <span className="k">Observação do treino</span>
                <input
                  className="fld"
                  style={{ marginTop: 10 }}
                  value={treino.obs}
                  placeholder="Aparece no rodapé do último bloco"
                  onChange={(e) => alteraTreino((t) => ({ ...t, obs: e.target.value }))}
                />
              </label>
              <div style={{ fontSize: 13, color: "#8a8f98", marginTop: 10, lineHeight: 1.5 }}>
                Protótipo: as alterações vivem só nesta aba do navegador.
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
