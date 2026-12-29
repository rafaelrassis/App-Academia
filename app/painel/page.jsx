"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Icone from "../icone";
import { modalidades as iniciais, blocosSalvos as salvosIniciais, formatos } from "../../lib/data";
import { lerAtivo, gravarAtivo, assinar } from "../../lib/estado";
import { lerImportado, assinarImportado } from "../../lib/importado";
import { Personalizacao, useMovivel } from "../personalizacao";

let seq = 0;
const novoId = (p) => `${p}-${Date.now().toString(36)}-${seq++}`;
const clonaBloco = (b) => ({
  ...b,
  id: novoId("b"),
  itens: b.itens.map((i) => ({ ...i, id: novoId("i") })),
});

function Tela() {
  const [dados, setDados] = useState(iniciais);
  const [salvos, setSalvos] = useState(salvosIniciais);
  const [ativaId, setAtivaId] = useState(iniciais[0].id);
  const [rodando, setRodando] = useState(null);
  const [largada, setLargada] = useState(10);
  const [decorrido, setDecorrido] = useState(0);

  const mAbas = useMovivel("abas");
  const mLista = useMovivel("lista");
  const mLado = useMovivel("lateral");

  const mod = dados.find((m) => m.id === ativaId) || dados[0];
  const treino = mod.treino;

  useEffect(() => {
    setRodando(lerAtivo());
    return assinar(setRodando);
  }, []);

  // O treino vindo de um PDF da franquia entra como mais uma aba.
  useEffect(() => {
    const aplica = (imp) =>
      setDados((ds) => {
        const sem = ds.filter((m) => m.id !== "importado");
        return imp ? [...sem, { id: "importado", nome: "Treino da franquia", treino: imp }] : sem;
      });
    aplica(lerImportado());
    return assinarImportado(aplica);
  }, []);

  useEffect(() => {
    if (!rodando) {
      setDecorrido(0);
      return;
    }
    const calcula = () => {
      const agora = rodando.pausadoEm ? new Date(rodando.pausadoEm).getTime() : Date.now();
      setDecorrido(Math.floor((agora - new Date(rodando.inicioEm).getTime()) / 1000));
    };
    calcula();
    if (rodando.pausadoEm) return;
    const t = setInterval(calcula, 1000);
    return () => clearInterval(t);
  }, [rodando]);

  function alteraTreino(fn) {
    setDados((ds) => ds.map((m) => (m.id === mod.id ? { ...m, treino: fn(m.treino) } : m)));
  }
  function alteraBloco(blocoId, fn) {
    alteraTreino((t) => ({ ...t, blocos: t.blocos.map((b) => (b.id === blocoId ? fn(b) : b)) }));
  }

  const addBloco = () =>
    alteraTreino((t) => ({
      ...t,
      blocos: [
        ...t.blocos,
        { id: novoId("b"), nome: "Novo bloco", formato: "Séries", minutos: 0, itens: [{ id: novoId("i"), nome: "", prescricao: "" }] },
      ],
    }));

  const removeBloco = (id) => {
    if (rodando && rodando.blocoId === id) pararBloco();
    alteraTreino((t) => ({ ...t, blocos: t.blocos.filter((b) => b.id !== id) }));
  };

  const addItem = (blocoId) =>
    alteraBloco(blocoId, (b) => ({ ...b, itens: [...b.itens, { id: novoId("i"), nome: "", prescricao: "" }] }));
  const removeItem = (blocoId, itemId) =>
    alteraBloco(blocoId, (b) => ({ ...b, itens: b.itens.filter((i) => i.id !== itemId) }));
  const editaItem = (blocoId, itemId, campo, valor) =>
    alteraBloco(blocoId, (b) => ({
      ...b,
      itens: b.itens.map((i) => (i.id === itemId ? { ...i, [campo]: valor } : i)),
    }));

  function iniciaBloco(bloco) {
    const estado = {
      modalidadeId: mod.id,
      blocoId: bloco.id,
      nome: bloco.nome,
      largadaSeg: largada,
      // o cronômetro só começa depois da contagem de largada
      inicioEm: new Date(Date.now() + largada * 1000).toISOString(),
    };
    gravarAtivo(estado);
    setRodando(estado);
  }

  function pararBloco() {
    gravarAtivo(null);
    setRodando(null);
  }

  // Pausa: congela o cronômetro. Ao retomar, o início anda para a frente
  // pelo tempo que ficou parado, então o tempo decorrido continua de onde parou.
  function alternaPausa() {
    if (!rodando) return;
    if (rodando.pausadoEm) {
      const parado = Date.now() - new Date(rodando.pausadoEm).getTime();
      const estado = {
        ...rodando,
        pausadoEm: null,
        inicioEm: new Date(new Date(rodando.inicioEm).getTime() + parado).toISOString(),
      };
      gravarAtivo(estado);
      setRodando(estado);
    } else {
      const estado = { ...rodando, pausadoEm: new Date().toISOString() };
      gravarAtivo(estado);
      setRodando(estado);
    }
  }

  const salvaBloco = (bloco) =>
    setSalvos((s) => (s.some((x) => x.nome === bloco.nome) ? s : [...s, { ...bloco, id: novoId("sv") }]));

  const insereSalvo = (bloco) =>
    alteraTreino((t) => ({ ...t, blocos: [...t.blocos, clonaBloco(bloco)] }));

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
          blocos: [{ id: novoId("b"), nome: "Bloco 1", formato: "Séries", minutos: 0, itens: [{ id: novoId("i"), nome: "", prescricao: "" }] }],
        },
      },
    ]);
    setAtivaId(id);
  };

  const totalEx = treino.blocos.reduce((n, b) => n + b.itens.length, 0);
  const positivo = Math.max(0, decorrido);
  const mm = String(Math.floor(positivo / 60)).padStart(2, "0");
  const ss = String(positivo % 60).padStart(2, "0");

  return (
    <div className="app sem-menu">
      <main className="main">
        <Link href="/prototipo" className="marca-topo">
          <span className="side-logo">
            <Icone size={18} />
          </span>
          <span className="cond">Treino na TV</span>
        </Link>

        <div className="abas-painel" role="tablist" aria-label="Modalidades" {...mAbas.props} style={mAbas.style}>
          {dados.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={m.id === mod.id}
              className={"aba-p" + (m.id === mod.id ? " on" : "")}
              onClick={() => setAtivaId(m.id)}
            >
              {m.nome}
            </button>
          ))}
          <button type="button" className="btn-min" onClick={addModalidade}>+ Modalidade</button>
        </div>

        {rodando && (
          <div className="rodando-aviso">
            <b>No ar: {rodando.nome}</b>
            <span>
              {rodando.pausadoEm
                ? `pausado em ${mm}:${ss} · a TV mostra o tempo congelado`
                : decorrido < 0
                ? `largada em ${Math.ceil(-decorrido)}s · a TV está na contagem`
                : `rodando há ${mm}:${ss} · a TV está exibindo este bloco`}
            </span>
            <div style={{ display: "flex", gap: 10, marginLeft: "auto", flexWrap: "wrap" }}>
              <button type="button" className="btn-stop" onClick={alternaPausa}>
                {rodando.pausadoEm ? "Retomar treino" : "Pausar treino"}
              </button>
              <button type="button" className="btn-encerrar" onClick={pararBloco}>
                Encerrar treino
              </button>
            </div>

          </div>
        )}

        <div className="topbar">
          <div style={{ flex: "1 1 320px", minWidth: 0 }}>
            <label>
              <span className="sr">Nome da modalidade</span>
              <input
                className="bloco-nome cond"
                style={{ fontSize: 15, letterSpacing: "0.08em", color: "#ff5c1a" }}
                value={mod.nome}
                onChange={(e) =>
                  setDados((ds) => ds.map((m) => (m.id === mod.id ? { ...m, nome: e.target.value } : m)))
                }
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
            <Link className="btn" href="/painel/telas">Ver as telas</Link>
            <a className="btn" href="/tv" target="_blank" rel="noreferrer">Abrir a TV</a>
            <button type="button" className="btn btn-primary">Enviar para a TV</button>
          </div>
        </div>

        <div className="cols">
          <section className="col-main" {...mLista.props} style={mLista.style}>
            {treino.blocos.map((b, bi) => {
              const noAr = rodando && rodando.blocoId === b.id;
              return (
                <div className={"bloco" + (noAr ? " ativo" : "")} key={b.id}>
                  <div className="bloco-head">
                    <span className="item-n">{String(bi + 1).padStart(2, "0")}</span>
                    <label style={{ flex: "1 1 180px", minWidth: 0 }}>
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
                    <label>
                      <span className="sr">Duração do bloco {bi + 1} em minutos</span>
                      <input
                        className="fld min-fld"
                        type="number"
                        min="0"
                        value={b.minutos || 0}
                        placeholder="min"
                        onChange={(e) => alteraBloco(b.id, (x) => ({ ...x, minutos: Number(e.target.value) }))}
                      />
                    </label>
                    {noAr ? (
                      <>
                        <button type="button" className="btn-stop" onClick={alternaPausa}>
                          {rodando && rodando.pausadoEm ? "Retomar" : "Pausar"}
                        </button>
                        <button type="button" className="btn-encerrar" onClick={pararBloco}>Encerrar</button>
                      </>
                    ) : (
                      <button type="button" className="btn-start" onClick={() => iniciaBloco(b)}>
                        ▶ Iniciar na TV
                      </button>
                    )}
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
                    <button type="button" className="btn-min" onClick={() => salvaBloco(b)}>
                      Salvar na biblioteca
                    </button>
                  </div>
                </div>
              );
            })}

            <button type="button" className="add btn-bloco" onClick={addBloco}>+ Novo bloco</button>
          </section>

          <aside className="col-side" {...mLado.props} style={mLado.style}>
            <div className="painel">
              <div className="k" style={{ display: "block", paddingBottom: 6 }}>Blocos salvos</div>
              {salvos.map((s) => (
                <div className="salvos-item" key={s.id}>
                  <div>
                    <b>{s.nome}</b>
                    <em>
                      {s.formato}
                      {s.minutos ? ` · ${s.minutos} min` : ""} · {s.itens.length} exercícios
                    </em>
                  </div>
                  <button type="button" className="btn-ins" onClick={() => insereSalvo(s)}>Inserir</button>
                </div>
              ))}
              <div style={{ fontSize: 13, color: "#8a8f98", marginTop: 12, lineHeight: 1.5 }}>
                Um bloco pronto pode ser reaproveitado em qualquer modalidade.
              </div>
            </div>

            <div className="painel">
              <div className="k" style={{ paddingBottom: 12, display: "block" }}>Como a TV se comporta</div>
              <div style={{ fontSize: 14, color: "#c9cdd3", lineHeight: 1.6 }}>
                Sem bloco iniciado, a TV mostra todos os blocos do treino. Ao iniciar um bloco, a tela troca
                para ele com o cronômetro.
              </div>
              <div style={{ fontSize: 13, color: "#8a8f98", marginTop: 10, lineHeight: 1.5 }}>
                Com minutos preenchidos o cronômetro é regressivo. Com 0, conta o tempo decorrido.
              </div>
              <label style={{ display: "block", fontSize: 13, color: "#8a8f98", marginTop: 14 }}>
                Contagem de largada
                <select
                  className="fld"
                  style={{ marginTop: 6 }}
                  value={largada}
                  onChange={(e) => setLargada(Number(e.target.value))}
                >
                  <option value={0}>Sem contagem</option>
                  <option value={3}>3 segundos</option>
                  <option value={5}>5 segundos</option>
                  <option value={10}>10 segundos</option>
                  <option value={15}>15 segundos</option>
                </select>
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
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default function Painel() {
  return (
    <Personalizacao telaId="painel">
      <Tela />
    </Personalizacao>
  );
}
