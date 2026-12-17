"use client";

import { useEffect, useRef, useState } from "react";
import Nav from "../nav";
import Protegido from "../../protegido";
import { Personalizacao, useMovivel } from "../../personalizacao";
import {
  TIPOS, ORDEM, DIAS, PADRAO_GRADE, emMin, emHora, noAr,
  lerGrade, gravarGrade, assinarGrade,
} from "../../../lib/grade";

let seq = 0;
const novoId = () => `f-${Date.now().toString(36)}-${seq++}`;

// Faixa invertida ou sobreposta deixa a TV sem saber o que exibir.
function analisa(faixas) {
  const ord = [...faixas].sort((a, b) => emMin(a.ini) - emMin(b.ini));
  const problemas = {};
  ord.forEach((f, i) => {
    const partes = [];
    if (emMin(f.fim) <= emMin(f.ini)) partes.push("o fim precisa ser depois do início");
    const ant = ord[i - 1];
    if (ant && emMin(f.ini) < emMin(ant.fim)) partes.push(`sobrepõe a faixa das ${ant.ini}`);
    if (partes.length) problemas[f.id] = partes.join(" e ");
  });
  return problemas;
}

function Tela() {
  const mGrade = useMovivel("grade");
  const mLado = useMovivel("lateral");

  const [faixas, setFaixas] = useState(PADRAO_GRADE.faixas);
  const [fallback, setFallback] = useState(PADRAO_GRADE.fallback);
  const [agora, setAgora] = useState(null);
  const [arrasto, setArrasto] = useState(null);
  const inicio = useRef(null);

  const ordena = (lista) => [...lista].sort((a, b) => a.ini.localeCompare(b.ini));

  useEffect(() => {
    const g = lerGrade();
    setFaixas(g.faixas);
    setFallback(g.fallback);
    setAgora(new Date());
    const t = setInterval(() => setAgora(new Date()), 30000);
    const fim = assinarGrade((novo) => {
      setFaixas(novo.faixas);
      setFallback(novo.fallback);
    });
    return () => {
      clearInterval(t);
      fim();
    };
  }, []);

  const mudaHora = (id, campo, valor) =>
    setFaixas((fs) => ordena(fs.map((f) => (f.id === id ? { ...f, [campo]: valor } : f))));

  const addFaixa = () =>
    setFaixas((fs) =>
      ordena([...fs, { id: novoId(), ini: "22:00", fim: "23:00", cel: DIAS.map(() => "-") }])
    );

  const removeFaixa = (id) => setFaixas((fs) => fs.filter((f) => f.id !== id));

  const poe = (faixaId, dia, tipo) =>
    setFaixas((fs) =>
      fs.map((f) =>
        f.id === faixaId ? { ...f, cel: f.cel.map((c, i) => (i === dia ? tipo : c)) } : f
      )
    );

  // Arrastar com o dedo ou o mouse: da paleta para a grade, ou de célula para célula.
  useEffect(() => {
    if (!arrasto) return;

    const move = (e) => {
      const p = e.touches ? e.touches[0] : e;
      setArrasto((a) => (a ? { ...a, x: p.clientX, y: p.clientY } : a));
    };

    const solta = (e) => {
      const p = e.changedTouches ? e.changedTouches[0] : e;
      const d = inicio.current;
      const andou = d && (Math.abs(p.clientX - d.x) > 6 || Math.abs(p.clientY - d.y) > 6);
      const alvo = document.elementFromPoint(p.clientX, p.clientY);
      const cel = alvo && alvo.closest("[data-faixa]");

      if (!andou && arrasto.origem) {
        // toque curto numa célula: avança para o próximo tipo
        const atual = arrasto.tipo;
        const prox = ORDEM[(ORDEM.indexOf(atual) + 1) % ORDEM.length];
        poe(arrasto.origem.faixaId, arrasto.origem.dia, prox);
      } else if (cel) {
        const faixaId = cel.getAttribute("data-faixa");
        const dia = Number(cel.getAttribute("data-dia"));
        poe(faixaId, dia, arrasto.tipo);
        if (arrasto.origem && (arrasto.origem.faixaId !== faixaId || arrasto.origem.dia !== dia)) {
          poe(arrasto.origem.faixaId, arrasto.origem.dia, "-");
        }
      }
      inicio.current = null;
      setArrasto(null);
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", solta);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", solta);
    };
  }, [arrasto]);

  const pega = (e, tipo, origem) => {
    inicio.current = { x: e.clientX, y: e.clientY };
    setArrasto({ tipo, origem, x: e.clientX, y: e.clientY });
  };

  const problemas = analisa(faixas);
  const emCartaz = agora ? noAr(agora, { faixas, fallback }) : null;
  const nomeEmCartaz = emCartaz
    ? emCartaz.tipo
      ? TIPOS[emCartaz.tipo].nome
      : fallback === "treino"
      ? "Treino do dia"
      : fallback === "marca"
      ? "Tela de marca"
      : "Tela apagada"
    : "";
  const qtdProblemas = Object.keys(problemas).length;

  const ajustaTudo = () =>
    setFaixas((fs) => {
      const ord = [...fs].sort((a, b) => emMin(a.ini) - emMin(b.ini));
      let fimAnterior = null;
      return ord.map((f) => {
        let ini = emMin(f.ini);
        let fim = emMin(f.fim);
        if (fimAnterior !== null && ini < fimAnterior) ini = fimAnterior;
        if (fim <= ini) fim = Math.min(1439, ini + 60);
        fimAnterior = fim;
        return { ...f, ini: emHora(ini), fim: emHora(fim) };
      });
    });

  const total = faixas.reduce((n, f) => n + f.cel.filter((c) => c !== "-").length, 0);

  return (
    <div className="app">
      <Nav atual="/painel/programacao" />
      <main className="main">
        <div className="topbar">
          <div>
            <h1 className="h1">Programação · TV Musculação</h1>
            <div className="sub">
              {faixas.length} faixas de horário · {total} blocos na semana
              {emCartaz ? ` · agora no ar: ${nomeEmCartaz}` : ""}
            </div>
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <button type="button" className="btn">Copiar para outra TV</button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={qtdProblemas > 0}
              onClick={() => gravarGrade({ faixas, fallback })}
            >
              Salvar e enviar às TVs
            </button>
          </div>
        </div>

        <div className="cols">
          <section className="painel col-main" {...mGrade.props} style={mGrade.style}>
            {qtdProblemas > 0 && (
              <div className="prog-aviso" role="status">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
                </svg>
                <span>
                  <b>{qtdProblemas === 1 ? "1 faixa com conflito" : `${qtdProblemas} faixas com conflito`}</b>
                  <span>Enquanto houver conflito a programação não pode ser salva: a TV não saberia qual bloco exibir.</span>
                </span>
                <button type="button" className="prog-ajusta" onClick={ajustaTudo}>
                  Ajustar automaticamente
                </button>
              </div>
            )}

            <div className="prog-paleta">
              <span className="k">Arraste para a grade</span>
              {ORDEM.filter((t) => t !== "-").map((t) => (
                <button
                  key={t}
                  type="button"
                  className={"prog-chip " + TIPOS[t].classe}
                  onPointerDown={(e) => pega(e, t, null)}
                >
                  {TIPOS[t].nome}
                </button>
              ))}
              <button type="button" className="btn-min" onClick={addFaixa} style={{ marginLeft: "auto" }}>
                + Faixa de horário
              </button>
            </div>

            <div className="scroll">
              <div>
                <div className="grade-row prog-row">
                  <span />
                  {DIAS.map((d) => (
                    <span className="grade-dia" key={d}>{d}</span>
                  ))}
                  <span />
                </div>

                {faixas.map((f) => (
                  <div className={"grade-row prog-row" + (problemas[f.id] ? " prog-conflito" : "")} key={f.id}>
                    <span className="prog-horas">
                      <label>
                        <span className="sr">Início da faixa</span>
                        <input type="time" value={f.ini} onChange={(e) => mudaHora(f.id, "ini", e.target.value)} />
                      </label>
                      <label>
                        <span className="sr">Fim da faixa</span>
                        <input type="time" value={f.fim} onChange={(e) => mudaHora(f.id, "fim", e.target.value)} />
                      </label>
                    </span>

                    {f.cel.map((c, i) => (
                      <button
                        type="button"
                        key={DIAS[i]}
                        data-faixa={f.id}
                        data-dia={i}
                        className={"cel prog-cel " + TIPOS[c].classe}
                        aria-label={`${DIAS[i]}, ${f.ini} às ${f.fim}: ${TIPOS[c].nome}`}
                        onPointerDown={(e) => c !== "-" && pega(e, c, { faixaId: f.id, dia: i })}
                        onClick={() => {
                          if (c === "-") poe(f.id, i, "T");
                        }}
                      >
                        {c === "-" ? "" : TIPOS[c].nome}
                      </button>
                    ))}

                    <button
                      type="button"
                      className="rm"
                      aria-label={`Remover a faixa das ${f.ini}`}
                      onClick={() => removeFaixa(f.id)}
                    >
                      ×
                    </button>

                    {problemas[f.id] && (
                      <span className="prog-conflito-txt">Esta faixa {problemas[f.id]}.</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="legenda">
              <span><span className="sw cel-treino" />CrossFit</span>
              <span><span className="sw cel-prop" />Hyrox</span>
              <span><span className="sw cel-misto" />Propaganda</span>
              <span><span className="sw cel-off" />Vazio · usa o conteúdo padrão</span>
            </div>
          </section>

          <aside className="col-side" {...mLado.props} style={mLado.style}>
            <div className="painel">
              <div className="k" style={{ display: "block", paddingBottom: 10 }}>Como mexer na grade</div>
              <div style={{ fontSize: 14, color: "#c9cdd3", lineHeight: 1.7 }}>
                Arraste um bloco da paleta para o dia e horário<br />
                Arraste de uma célula para outra para mover<br />
                Toque numa célula para trocar o tipo<br />
                Edite as horas direto nos campos da esquerda<br />
                Use <b>+ Faixa de horário</b> para criar outra linha<br />
                Faixas não podem se sobrepor nem terminar antes de começar
              </div>
            </div>

            <div className="painel">
              <div className="k" style={{ paddingBottom: 12, display: "block" }}>Fora da programação</div>
              {[
                ["treino", "Exibir o treino do dia", "Padrão quando nenhum bloco cobre o horário"],
                ["marca", "Tela de marca", "Logo e horários de funcionamento"],
                ["desligar", "Tela apagada", "Economiza energia com a academia fechada"],
              ].map(([v, t, d]) => (
                <label className="opt" key={v}>
                  <input
                    type="radio"
                    name="fb"
                    checked={fallback === v}
                    onChange={() => setFallback(v)}
                    style={{ marginTop: 3, accentColor: "#ff5c1a" }}
                  />
                  <span><b>{t}</b><span>{d}</span></span>
                </label>
              ))}
            </div>

            <div style={{ background: "rgba(255,92,26,0.1)", border: "1px solid rgba(255,92,26,0.3)", borderRadius: 18, padding: 20 }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: "#ffa072" }}>Feriados e exceções</div>
              <div style={{ fontSize: 13, color: "#c9cdd3", marginTop: 6, lineHeight: 1.5 }}>
                Um dia específico pode sobrescrever a semana inteira sem alterar a grade padrão.
              </div>
            </div>
          </aside>
        </div>
      </main>

      {arrasto && (
        <div
          className={"prog-fantasma " + TIPOS[arrasto.tipo].classe}
          style={{ transform: `translate(${arrasto.x}px, ${arrasto.y}px)` }}
        >
          {TIPOS[arrasto.tipo].nome}
        </div>
      )}
    </div>
  );
}

export default function Programacao() {
  return (
    <Protegido>
    <Personalizacao telaId="programacao">
      <Tela />
    </Personalizacao>
    </Protegido>
  );
}
