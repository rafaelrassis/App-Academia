"use client";

import { useEffect, useRef, useState } from "react";
import Nav from "../nav";
import { Personalizacao, useMovivel } from "../../personalizacao";

const TIPOS = {
  T: { nome: "Treino do dia", classe: "cel-treino" },
  P: { nome: "Propaganda", classe: "cel-prop" },
  M: { nome: "Misto", classe: "cel-misto" },
  "-": { nome: "Vazio", classe: "cel-off" },
};
const ORDEM = ["T", "P", "M", "-"];
const DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

let seq = 0;
const novoId = () => `f-${Date.now().toString(36)}-${seq++}`;

const INICIAIS = [
  { id: "f1", ini: "06:00", fim: "09:00", cel: ["T", "T", "T", "T", "T", "T", "-"] },
  { id: "f2", ini: "09:00", fim: "12:00", cel: ["P", "P", "P", "P", "P", "M", "-"] },
  { id: "f3", ini: "12:00", fim: "15:00", cel: ["M", "M", "M", "M", "M", "P", "-"] },
  { id: "f4", ini: "15:00", fim: "18:00", cel: ["P", "P", "P", "P", "P", "-", "-"] },
  { id: "f5", ini: "18:00", fim: "22:00", cel: ["T", "T", "T", "T", "T", "P", "-"] },
];

function Tela() {
  const mGrade = useMovivel("grade");
  const mLado = useMovivel("lateral");

  const [faixas, setFaixas] = useState(INICIAIS);
  const [arrasto, setArrasto] = useState(null);
  const inicio = useRef(null);

  const ordena = (lista) => [...lista].sort((a, b) => a.ini.localeCompare(b.ini));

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
            </div>
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <button type="button" className="btn">Copiar para outra TV</button>
            <button type="button" className="btn btn-primary">Salvar programação</button>
          </div>
        </div>

        <div className="cols">
          <section className="painel col-main" {...mGrade.props} style={mGrade.style}>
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
                  <div className="grade-row prog-row" key={f.id}>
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
                  </div>
                ))}
              </div>
            </div>

            <div className="legenda">
              <span><span className="sw cel-treino" />Treino do dia</span>
              <span><span className="sw cel-prop" />Propaganda</span>
              <span><span className="sw cel-misto" />Misto, intercalado</span>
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
                Use <b>+ Faixa de horário</b> para criar outra linha
              </div>
            </div>

            <div className="painel">
              <div className="k" style={{ paddingBottom: 12, display: "block" }}>Fora da programação</div>
              <label className="opt">
                <input type="radio" name="fb" defaultChecked style={{ marginTop: 3, accentColor: "#ff5c1a" }} />
                <span><b>Exibir o treino do dia</b><span>Padrão quando nenhum bloco cobre o horário</span></span>
              </label>
              <label className="opt">
                <input type="radio" name="fb" style={{ marginTop: 3, accentColor: "#ff5c1a" }} />
                <span><b>Tela de marca</b><span>Logo e horários de funcionamento</span></span>
              </label>
              <label className="opt">
                <input type="radio" name="fb" style={{ marginTop: 3, accentColor: "#ff5c1a" }} />
                <span><b>Desligar a tela</b><span>Economiza energia com a academia fechada</span></span>
              </label>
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
    <Personalizacao telaId="programacao">
      <Tela />
    </Personalizacao>
  );
}
