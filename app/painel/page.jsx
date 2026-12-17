import Nav from "./nav";
import { treinos } from "../../lib/data";

const treino = treinos[1];

export default function Painel() {
  return (
    <div className="app">
      <Nav atual="/painel" />
      <main className="main">
        <div className="topbar">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <h1 className="h1">
                Treino {treino.letra} · {treino.grupo}
              </h1>
              <span
                style={{
                  fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em",
                  color: "#ffc247", border: "1px solid rgba(255,194,71,0.4)", borderRadius: 999, padding: "4px 10px",
                }}
              >
                Rascunho
              </span>
            </div>
            <div className="sub">
              Editado agora · {treino.exercicios.length} exercícios · ~{treino.duracao}
            </div>
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <button type="button" className="btn">Pré-visualizar</button>
            <button type="button" className="btn btn-primary">Enviar para a TV</button>
          </div>
        </div>

        <div className="cols">
          <section className="painel col-main">
            <div className="linha linha-head k">
              <span>#</span><span>Exercício</span><span>Séries</span><span>Reps</span><span>Descanso</span><span />
            </div>
            {treino.exercicios.map((e, i) => (
              <div className="linha" key={e.nome}>
                <span style={{ fontSize: 14, fontWeight: 600, color: "#777c85" }}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <label>
                  <span className="sr">Exercício {i + 1}</span>
                  <input className="fld" type="text" defaultValue={e.nome} />
                </label>
                <label>
                  <span className="sr">Séries do exercício {i + 1}</span>
                  <input className="fld" type="text" defaultValue={e.series} />
                </label>
                <label>
                  <span className="sr">Repetições do exercício {i + 1}</span>
                  <input className="fld" type="text" defaultValue={e.reps} />
                </label>
                <label>
                  <span className="sr">Descanso do exercício {i + 1}</span>
                  <input className="fld" type="text" defaultValue={e.descanso} />
                </label>
                <button type="button" className="rm" aria-label={`Remover exercício ${i + 1}`}>×</button>
              </div>
            ))}
            <button type="button" className="add">+ Adicionar exercício</button>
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
                <span><b>Lista de treinos</b><span>A, B e C lado a lado na tela</span></span>
              </label>
              <label className="opt">
                <input type="radio" name="modo" style={{ marginTop: 3, accentColor: "#ff5c1a" }} />
                <span><b>Modo foco</b><span>Um exercício por vez, com cronômetro</span></span>
              </label>
              <label style={{ display: "block", fontSize: 13, color: "#8a8f98", marginTop: 12 }}>
                Trocar de tela a cada
                <input className="fld" type="text" defaultValue="20 segundos" style={{ marginTop: 6 }} />
              </label>
            </div>

            <div className="painel">
              <label style={{ display: "block" }}>
                <span className="k">Recado na TV</span>
                <input className="fld" type="text" defaultValue="Devolva as anilhas no suporte." style={{ marginTop: 10 }} />
              </label>
              <div style={{ fontSize: 13, color: "#8a8f98", marginTop: 10, lineHeight: 1.5 }}>
                Aparece na faixa inferior de todas as telas ativas.
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
