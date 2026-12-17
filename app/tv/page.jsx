"use client";

import { useEffect, useState } from "react";
import Icone from "../icone";
import { academia, modalidades } from "../../lib/data";

const CHAVE = "treino-na-tv:cache";
const ATIVA = "musculacao";

const hora = (d) => d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const data = (d) => d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

export default function TelaTV() {
  const [agora, setAgora] = useState(null);
  const [online, setOnline] = useState(true);
  const [salvoEm, setSalvoEm] = useState(null);

  const modalidade = modalidades.find((m) => m.id === ATIVA) || modalidades[0];
  const treino = modalidade.treino;

  useEffect(() => {
    setAgora(new Date());
    const t = setInterval(() => setAgora(new Date()), 15000);
    return () => clearInterval(t);
  }, []);

  // Cache local: o conteúdo fica no aparelho, a tela nunca fica preta.
  useEffect(() => {
    try {
      const pacote = { salvoEm: new Date().toISOString(), modalidades, academia };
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
          <div className="tv-hora">{agora ? hora(agora) : "--:--"}</div>
          <div className="tv-data">{agora ? data(agora) : ""}</div>
        </div>
      </header>

      <div className="abas" role="list" aria-label="Modalidades">
        {modalidades.map((m) => (
          <span className={"aba" + (m.id === modalidade.id ? " on" : "")} role="listitem" key={m.id}>
            {m.nome}
          </span>
        ))}
      </div>

      <div className="tv-treino">
        <h2>{treino.nome}</h2>
        <span>
          {treino.blocos.length} blocos · {treino.duracao}
        </span>
      </div>

      <div className="tv-grid">
        {treino.blocos.map((b) => (
          <section className="bloco-tv" key={b.id}>
            <div className="bloco-tv-head">
              <div className="bloco-tv-nome">{b.nome}</div>
              <div className="bloco-tv-fmt">{b.formato}</div>
            </div>
            {b.itens.map((e, i) => (
              <div className="ex" key={e.id}>
                <span className="ex-n">{String(i + 1).padStart(2, "0")}</span>
                <span className="ex-nome">{e.nome}</span>
                <span className="ex-serie">{e.prescricao}</span>
              </div>
            ))}
            {b.id === treino.blocos[treino.blocos.length - 1].id && (
              <div className="card-obs">{treino.obs}</div>
            )}
          </section>
        ))}
      </div>

      <footer className="tv-recado">
        <span className="tag-recado">Recado</span>
        <span className="recado-txt">{academia.recado}</span>
        <span className="recado-hora">Atualizado às {agora ? hora(agora) : "--:--"}</span>
      </footer>

      {!online && (
        <div className="offline-selo">
          <span className="ponto" />
          Offline · exibindo o conteúdo salvo{salvoEm ? ` às ${hora(new Date(salvoEm))}` : ""}
        </div>
      )}
    </div>
  );
}
