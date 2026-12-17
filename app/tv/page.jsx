"use client";

import { useEffect, useRef, useState } from "react";
import Icone from "../icone";
import { academia, modalidades } from "../../lib/data";
import { lerAtivo, assinar } from "../../lib/estado";
import { destravar, pronto, bip } from "../../lib/som";
import { Personalizacao, useMovivel, useConfig } from "../personalizacao";
import { gravarAtivo } from "../../lib/estado";
import { lerImportado, assinarImportado } from "../../lib/importado";
import { lerGrade, assinarGrade, noAr } from "../../lib/grade";
import Playlist from "./playlist";

const CHAVE = "treino-na-tv:cache";
const PADRAO = "musculacao";

const hora = (d) => d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const data = (d) => d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
const relogio = (s) => {
  const v = Math.max(0, Math.floor(s));
  const m = String(Math.floor(v / 60)).padStart(2, "0");
  return `${m}:${String(v % 60).padStart(2, "0")}`;
};

function Tela() {
  const [agora, setAgora] = useState(null);
  const [online, setOnline] = useState(true);
  const [salvoEm, setSalvoEm] = useState(null);
  const [ativo, setAtivo] = useState(null);
  const [segundos, setSegundos] = useState(0);
  const [somOk, setSomOk] = useState(false);
  const [importado, setImportado] = useState(null);
  const [grade, setGrade] = useState(null);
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

  useEffect(() => {
    setImportado(lerImportado());
    return assinarImportado(setImportado);
  }, []);

  useEffect(() => {
    setGrade(lerGrade());
    return assinarGrade(setGrade);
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
    const calcula = () => {
      const agora = ativo.pausadoEm ? new Date(ativo.pausadoEm).getTime() : Date.now();
      setSegundos((agora - new Date(ativo.inicioEm).getTime()) / 1000);
    };
    calcula();
    if (ativo.pausadoEm) return;
    const t = setInterval(calcula, 250);
    return () => clearInterval(t);
  }, [ativo]);

  const daFranquia = importado
    ? { id: "importado", nome: "Treino da franquia", treino: importado }
    : null;

  // O bloco iniciado pelo professor manda em tudo. Sem ele, quem decide é a grade.
  const programado = !ativo && agora ? noAr(agora, grade) : null;
  const padrao = daFranquia ? "importado" : PADRAO;
  const alvo = ativo
    ? ativo.modalidadeId
    : programado
    ? programado.alvo === "padrao"
      ? padrao
      : programado.alvo
    : padrao;

  const modalidade =
    (alvo === "importado" && daFranquia) ||
    modalidades.find((m) => m.id === alvo) ||
    daFranquia ||
    modalidades[0];
  const treino = modalidade.treino;
  const bloco = ativo ? treino.blocos.find((b) => b.id === ativo.blocoId) : null;

  // segundos < 0 significa que o bloco ainda está na contagem de largada
  const emLargada = bloco && segundos < 0;
  const faltam = Math.ceil(-segundos);
  const largadaTotal = (ativo && ativo.largadaSeg) || 0;
  const vai = bloco && segundos >= 0 && segundos < 1.2;

  const pausado = !!(ativo && ativo.pausadoEm);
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

  // Acabou o tempo do bloco: mostra o aviso por 5s e volta aos blocos.
  useEffect(() => {
    if (!acabou || pausado) return;
    const t = setTimeout(() => gravarAtivo(null), 5000);
    return () => clearTimeout(t);
  }, [acabou, pausado]);

  const botaoSom = !somOk && (
    <button type="button" className="som-btn" onClick={() => { const ok = destravar(); setSomOk(ok); if (ok) bip({ freq: 990, dur: 0.14 }); }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M11 5 6 9H3v6h3l5 4V5z" />
        <path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12" />
      </svg>
      Ativar o som da largada
    </button>
  );

  const { visual } = useConfig();
  const ver = visual.mostrar;
  const posRelogio = visual.relogioPos || "sup-dir";
  const mostraRelogio = ver.relogio && posRelogio !== "oculto";

  const mHeader = useMovivel("header");
  const mTitulo = useMovivel("titulo");
  const mGrid = useMovivel("grid");
  const mRecado = useMovivel("recado");
  const mBloco = useMovivel("blocoNome");
  const mCrono = useMovivel("crono");
  const mItens = useMovivel("itens");
  const mLargada = useMovivel("largada");

  const cabecalho = (
    <header className="tv-head" {...mHeader.props} style={mHeader.style}>
      {ver.marca ? (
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
      ) : (
        <span />
      )}
      {mostraRelogio && posRelogio === "sup-dir" && (
        <div>
          <div className="tv-hora">{agora ? hora(agora) : "--:--"}</div>
          <div className="tv-data">{agora ? data(agora) : ""}</div>
        </div>
      )}
    </header>
  );

  const relogioSolto = mostraRelogio && posRelogio !== "sup-dir" && (
    <div className={"tv-relogio " + posRelogio}>
      <div className="tv-hora">{agora ? hora(agora) : "--:--"}</div>
      <div className="tv-data">{agora ? data(agora) : ""}</div>
    </div>
  );

  const rodape = !ver.recado ? null : (
    <footer className="tv-recado" {...mRecado.props} style={mRecado.style}>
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

  // ---- A grade mandou propaganda ----
  if (!ativo && alvo === "propaganda") {
    return (
      <div className="tv pub-tv">
        <Playlist />
      </div>
    );
  }

  // ---- A grade mandou tela de marca ou tela apagada ----
  if (!ativo && (alvo === "marca" || alvo === "desligar")) {
    if (alvo === "desligar") {
      return (
        <div className="tv tv-apagada">
          <span>{agora ? hora(agora) : ""}</span>
        </div>
      );
    }
    return (
      <div className="tv tv-marca">
        <div className="tv-logo" style={{ width: "7vw", height: "7vw", borderRadius: "1.6vw" }}>
          <Icone size={56} />
        </div>
        <h1>{academia.nome}</h1>
        <p>Horários na recepção · bom treino</p>
        <span>{agora ? `${hora(agora)} · ${data(agora)}` : ""}</span>
        {selo}
        {botaoSom}
      </div>
    );
  }

  // ---- Largada ----
  if (bloco && (emLargada || vai)) {
    const passado = largadaTotal > 0 ? Math.min(1, (largadaTotal + segundos) / largadaTotal) : 1;
    return (
      <div className="tv">
        {cabecalho}
        <div className="largada" {...mLargada.props} style={mLargada.style}>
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
        {relogioSolto}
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
        <div className={"rodando crono-" + (visual.cronometro || "lado")}>
          <div className="rodando-head" {...mBloco.props} style={mBloco.style}>
            <h1 className="rodando-nome">{bloco.nome}</h1>
            <div style={{ display: "flex", alignItems: "center", gap: "1.2vw" }}>
              <span style={{ fontSize: "1.3vw", fontWeight: 600, color: "#8a8f98" }}>
                Bloco {indice} de {treino.blocos.length}
              </span>
              <span className="rodando-fmt">{bloco.formato}</span>
            </div>
          </div>

          <div className={"crono" + (acabou || pausado ? " neutro" : "")} {...mCrono.props} style={mCrono.style}>
            <div className="crono-k">
              {pausado
                ? "Treino pausado"
                : acabou
                ? "Tempo encerrado · voltando aos blocos"
                : regressivo
                ? "Tempo restante"
                : "Tempo decorrido"}
            </div>
            <div className="crono-v">{relogio(regressivo ? restante : segundos)}</div>
          </div>

          {visual.cronometro !== "cheio" && (
          <div className="rodando-itens" {...mItens.props} style={mItens.style}>
            {bloco.itens.map((e) => (
              <div className="rodando-item" key={e.id}>
                <b>{e.nome}</b>
                <span>{e.prescricao}</span>
              </div>
            ))}
          </div>
          )}
        </div>
        {rodape}
        {relogioSolto}
        {selo}
        {botaoSom}
      </div>
    );
  }

  // ---- Visão geral: todos os blocos do treino ----
  return (
    <div className="tv">
      {cabecalho}

      <div className="tv-treino" {...mTitulo.props} style={mTitulo.style}>
        <span className="tv-modalidade">{modalidade.nome}</span>
        {programado && programado.faixa && (
          <span className="tv-faixa">
            programado · {programado.faixa.ini} às {programado.faixa.fim}
          </span>
        )}
        <h2>{treino.nome}</h2>
        <span>
          {treino.blocos.length} blocos · {treino.duracao} · aguardando o professor iniciar
        </span>
      </div>

      <div
        className="tv-grid"
        {...mGrid.props}
        style={{
          ...(mGrid.style || {}),
          gridTemplateColumns: `repeat(${visual.colunas || 3}, minmax(0, 1fr))`,
        }}
      >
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
            {ver.obs && bi === treino.blocos.length - 1 && <div className="card-obs">{treino.obs}</div>}
          </section>
        ))}
      </div>

      {rodape}
      {relogioSolto}
      {selo}
      {botaoSom}
    </div>
  );
}

export default function TelaTV() {
  return (
    <Personalizacao telaId="tv">
      <Tela />
    </Personalizacao>
  );
}
