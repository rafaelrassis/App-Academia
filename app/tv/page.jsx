"use client";

import { useEffect, useState } from "react";
import Icone from "../icone";
import { academia, treinos } from "../../lib/data";

const CHAVE = "treino-na-tv:cache";

function formataHora(d) {
  return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function formataData(d) {
  return d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
}

export default function TelaTV() {
  const [agora, setAgora] = useState(null);
  const [online, setOnline] = useState(true);
  const [salvoEm, setSalvoEm] = useState(null);

  useEffect(() => {
    setAgora(new Date());
    const t = setInterval(() => setAgora(new Date()), 15000);
    return () => clearInterval(t);
  }, []);

  // Cache local: o conteúdo fica no aparelho, a tela nunca fica preta.
  useEffect(() => {
    try {
      const bruto = localStorage.getItem(CHAVE);
      if (bruto) setSalvoEm(JSON.parse(bruto).salvoEm);
      const pacote = { salvoEm: new Date().toISOString(), treinos, academia };
      localStorage.setItem(CHAVE, JSON.stringify(pacote));
      setSalvoEm(pacote.salvoEm);
    } catch (e) {
      // modo privado ou armazenamento cheio: segue sem cache
    }
  }, []);

  useEffect(() => {
    const atualiza = () => setOnline(navigator.onLine);
    atualiza();
    window.addEventListener("online", atualiza);
    window.addEventListener("offline", atualiza);
    return () => {
      window.removeEventListener("online", atualiza);
      window.removeEventListener("offline", atualiza);
    };
  }, []);

  return (
    <div className="tv">
      <header className="tv-head">
        <div className="tv-brand">
          <div className="tv-logo">
            <Icone size={28} />
          </div>
          <div>
            <div className="tv-nome">{academia.nome}</div>
            <div className="tv-sub">Treinos publicados pelo professor</div>
          </div>
        </div>
        <div>
          <div className="tv-hora">{agora ? formataHora(agora) : "--:--"}</div>
          <div className="tv-data">{agora ? formataData(agora) : ""}</div>
        </div>
      </header>

      <div className="tv-grid">
        {treinos.map((t) => (
          <section className="card-treino" key={t.letra}>
            <div className="card-head">
              <div className="badge-letra">{t.letra}</div>
              <div>
                <div className="card-grupo">{t.grupo}</div>
                <div className="card-meta">
                  {t.exercicios.length} exercícios · {t.duracao}
                </div>
              </div>
            </div>
            {t.exercicios.map((e, i) => (
              <div className="ex" key={e.nome}>
                <span className="ex-n">{String(i + 1).padStart(2, "0")}</span>
                <span className="ex-nome">{e.nome}</span>
                <span className="ex-serie">
                  {e.series} × {e.reps}
                </span>
                <span className="ex-desc">{e.descanso}</span>
              </div>
            ))}
            <div className="card-obs">{t.obs}</div>
          </section>
        ))}
      </div>

      <footer className="tv-recado">
        <span className="tag-recado">Recado</span>
        <span className="recado-txt">{academia.recado}</span>
        <span className="recado-hora">Atualizado às {agora ? formataHora(agora) : "--:--"}</span>
      </footer>

      {!online && (
        <div className="offline-selo">
          <span className="ponto" />
          Offline · exibindo o conteúdo salvo
          {salvoEm ? ` às ${formataHora(new Date(salvoEm))}` : ""}
        </div>
      )}
    </div>
  );
}
