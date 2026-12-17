"use client";

import Nav from "../nav";
import { grade } from "../../../lib/data";
import { Personalizacao, useMovivel } from "../../personalizacao";

function Tela() {
  const mGrade = useMovivel("grade");
  const mLado = useMovivel("lateral");

  return (
    <div className="app">
      <Nav atual="/painel/programacao" />
      <main className="main">
        <div className="topbar">
          <div>
            <h1 className="h1">Programação · TV Musculação</h1>
            <div className="sub">O que cada TV exibe em cada faixa de horário da semana</div>
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <button type="button" className="btn">Copiar para outra TV</button>
            <button type="button" className="btn btn-primary">Salvar programação</button>
          </div>
        </div>

        <div className="cols">
          <section className="painel col-main" {...mGrade.props} style={mGrade.style}>
            <div className="scroll">
              <div>
                <div className="grade-row">
                  <span />
                  {grade.dias.map((d) => (
                    <span className="grade-dia" key={d}>{d}</span>
                  ))}
                </div>
                {grade.faixas.map((f) => (
                  <div className="grade-row" key={f.ini}>
                    <span className="grade-hora">
                      {f.ini}
                      <span>{f.fim}</span>
                    </span>
                    {f.celulas.map((c, i) => (
                      <span className={"cel " + grade.tipos[c].classe} key={grade.dias[i]}>
                        {grade.tipos[c].nome}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="legenda">
              <span><span className="sw cel-treino" />Treino do dia</span>
              <span><span className="sw cel-prop" />Propaganda</span>
              <span><span className="sw cel-misto" />Misto, intercalado</span>
              <span><span className="sw cel-off" />Academia fechada</span>
            </div>
          </section>

          <aside className="col-side" {...mLado.props} style={mLado.style}>
            <div className="painel">
              <div className="k">Bloco selecionado</div>
              <div className="cond" style={{ fontSize: 30, fontWeight: 700, margin: "8px 0 2px" }}>18:00 — 22:00</div>
              <div style={{ fontSize: 14, color: "#9aa0a9", paddingBottom: 16 }}>Segunda a sexta · pico da noite</div>
              <label style={{ display: "block", fontSize: 13, color: "#8a8f98" }}>
                Conteúdo
                <select className="fld" style={{ marginTop: 6 }} defaultValue="treino">
                  <option value="treino">Treino do dia (A, B e C)</option>
                  <option value="prop">Propaganda</option>
                  <option value="misto">Misto, intercalado</option>
                </select>
              </label>
              <label style={{ display: "block", fontSize: 13, color: "#8a8f98", marginTop: 14 }}>
                Troca de tela a cada
                <input className="fld" type="text" defaultValue="20 segundos" style={{ marginTop: 6 }} />
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 16, fontSize: 14, color: "#dde1e7" }}>
                <input type="checkbox" defaultChecked style={{ width: 18, height: 18, accentColor: "#ff5c1a" }} />
                Mostrar recado na faixa inferior
              </label>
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
