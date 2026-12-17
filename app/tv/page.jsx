"use client";

import { useEffect, useRef, useState } from "react";
import Icone from "../icone";
import { academia, modalidades } from "../../lib/data";
import { lerAtivo, assinar } from "../../lib/estado";
import { destravar, pronto, bip } from "../../lib/som";

const CHAVE = "treino-na-tv:cache";
const PADRAO = "musculacao";

const hora = (d) => d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const data = (d) => d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
const relogio = (s) => {
  const v = Math.max(0, Math.floor(s));
  const m = String(Math.floor(v / 60)).padStart(2, "0");
  return `${m}:${String(v % 60).padStart(2, "0")}`;
};

export default function TelaTV() {
  const [agora, setAgora] = useState(null);
  const [online, setOnline] = useState(true);
  const [salvoEm, setSalvoEm] = useState(null);
  const [ativo, setAtivo] = useState(null);
  const [segundos, setSegundos] = useState(0);
  const [somOk, setSomOk] = useState(false);
  const ultimoBip = useRef(null);

  useEffect(() => {
    setAgora(new Date());
    const t = setInterval(() => setAgora(new Date()), 15000);
    return () => clearInterval(t);
  }, []);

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

  // O painel manda o bloco que está rodando.
  useEffect(() => {
    setAtivo(lerAtivo());
    return assinar(setAtivo);
  }, []);

  // Cronômetro do bloco em execução.
  useEffect(() => {
    if (!ativo || !ativo.inicioEm) {
      setSegundos(0);
      return;
    }
    const calcula = () => setSegundos((Date.now() - new Date(ativo.inicioEm).getTime()) / 1000);
    calcula();
    const t = setInterval(calcula, 250);
    return () => clearInterval(t);
  }, [ativo]);

  const modalidade =
    modalidades.find((m) => m.id === (ativo ? ativo.modalidadeId : PADRAO)) || modalidades[0];
  const treino = modalidade.treino;
  const bloco = ativo ? treino.blocos.find((b) => b.id === ativo.blocoId) : null;

  // segundos < 0 significa que o bloco ainda está na contagem de largada
  const emLargada = bloco && segundos < 0;
  const faltam = Math.ceil(-segundos);
  const largadaTotal = (ativo && ativo.largadaSeg) || 0;
  const vai = bloco && segundos >= 0 && segundos < 1.2;

  const regressivo = bloco && bloco.minutos > 0;
  const restante = regressivo ? bloco.minutos * 60 - segundos : 0;
  const acabou = regressivo && restante <= 0;

  // Bipe da largada, do VAI e do fim do tempo.
  useEffect(() => {
    if (!bloco) {
      ultimoBip.current = null;
      return;
    }
    if (emLargada) {
      const marca = `c${faltam}`;
      if (ultimoBip.current !== marca) {
        ultimoBip.current = marca;
        bip({ freq: 880, dur: 0.1 });
      }
    } else if (vai) {
      if (ultimoBip.current !== "vai") {
        ultimoBip.current = "vai";
        bip({ freq: 1320, dur: 0.5, vol: 0.3 });
      }
    } else if (acabou) {
      if (ultimoBip.current !== "fim") {
        ultimoBip.current = "fim";
        [0, 220, 440].forEach((atraso) => setTimeout(() => bip({ freq: 660, dur: 0.18 }), atraso));
      }
    }
  }, [bloco, emLargada, faltam, vai, acabou]);

  useEffect(() => {
    setSomOk(pronto());
  }, []);

  const botaoSom = !somOk && (
    <button type="button" className="som-btn" onClick={() => { const ok = destravar(); setSomOk(ok); if (ok) bip({ freq: 990, dur: 0.14 }); }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M11 5 6 9H3v6h3l5 4V5z" />
        <path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12" />
      </svg>
      Ativar o som da largada
    </button>
  );

  const cabecalho = (
    <header className="tv-head">
      <div className="tv-brand">
        <div className="tv-logo">
          <Icone size={28} />
        </div>
        <div>
          <div className="tv-nome">{academia.nome}</div>
          <div className="tv-sub">
            {bloco ? `${modalidade.nome} · ${treino.nome}` : "Treinos publicados pelo professor"}
          </div>
        </div>
      </div>
      <div>
        <div className="tv-hora">{agora ? hora(agora) : "--:--"}</div>
        <div className="tv-data">{agora ? data(agora) : ""}</div>
      </div>
    </header>
  );

  const rodape = (
    <footer className="tv-recado">
      <span className="tag-recado">Recado</span>
      <span className="recado-txt">{academia.recado}</span>
      <span className="recado-hora">Atualizado às {agora ? hora(agora) : "--:--"}</span>
    </footer>
  );

  const selo = !online && (
    <div className="offline-selo">
      <span className="ponto" />
      Offline · exibindo o conteúdo salvo{salvoEm ? ` às ${hora(new Date(salvoEm))}` : ""}
    </div>
  );

  // ---- Largada ----
  if (bloco && (emLargada || vai)) {
    const passado = largadaTotal > 0 ? Math.min(1, (largadaTotal + segundos) / largadaTotal) : 1;
    return (
      <div className="tv">
        {cabecalho}
        <div className="largada">
          <div className="largada-k">
            {bloco.nome} · {bloco.formato}
          </div>
          <div className={"largada-n" + (vai ? " vai" : "")} key={vai ? "vai" : faltam}>
            {vai ? "VAI!" : faltam}
          </div>
          {!vai && <div className="largada-s">Prepara</div>}
          {!vai && (
            <div className="largada-barra">
              <i style={{ width: `${Math.round(passado * 100)}%` }} />
            </div>
          )}
        </div>
        {rodape}
        {selo}
        {botaoSom}
      </div>
    );
  }

  // ---- Bloco em execução ----
  if (bloco) {
    const indice = treino.blocos.findIndex((b) => b.id === bloco.id) + 1;
    return (
      <div className="tv">
        {cabecalho}
        <div className="rodando">
          <div className="rodando-head">
            <h1 className="rodando-nome">{bloco.nome}</h1>
            <div style={{ display: "flex", alignItems: "center", gap: "1.2vw" }}>
              <span style={{ fontSize: "1.3vw", fontWeight: 600, color: "#8a8f98" }}>
                Bloco {indice} de {treino.blocos.length}
              </span>
              <span className="rodando-fmt">{bloco.formato}</span>
            </div>
          </div>

          <div className={"crono" + (acabou ? " neutro" : "")}>
            <div className="crono-k">
              {acabou ? "Tempo encerrado" : regressivo ? "Tempo restante" : "Tempo decorrido"}
            </div>
            <div className="crono-v">{relogio(regressivo ? restante : segundos)}</div>
          </div>

          <div className="rodando-itens">
            {bloco.itens.map((e) => (
              <div className="rodando-item" key={e.id}>
                <b>{e.nome}</b>
                <span>{e.prescricao}</span>
              </div>
            ))}
          </div>
        </div>
        {rodape}
        {selo}
        {botaoSom}
      </div>
    );
  }

  // ---- Visão geral: todos os blocos do treino ----
  return (
    <div className="tv">
      {cabecalho}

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
          {treino.blocos.length} blocos · {treino.duracao} · aguardando o professor iniciar
        </span>
      </div>

      <div className="tv-grid">
        {treino.blocos.map((b, bi) => (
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
            {bi === treino.blocos.length - 1 && <div className="card-obs">{treino.obs}</div>}
          </section>
        ))}
      </div>

      {rodape}
      {selo}
      {botaoSom}
    </div>
  );
}
