"use client";

import { useEffect, useState } from "react";
import Icone from "../../icone";
import { academia } from "../../../lib/data";
import { lerPropaganda, assinarPropaganda } from "../../../lib/propaganda";

export default function TVPropaganda() {
  const [dados, setDados] = useState({ intervalo: 10, pecas: [] });
  const [i, setI] = useState(0);
  const [progresso, setProgresso] = useState(0);

  useEffect(() => {
    setDados(lerPropaganda());
    return assinarPropaganda(setDados);
  }, []);

  const ativas = dados.pecas.filter((p) => p.ativo);
  const peca = ativas.length ? ativas[i % ativas.length] : null;

  useEffect(() => {
    if (!peca) return;
    const dur = (Number(peca.duracao) || 10) * 1000;
    const comeco = Date.now();
    const passo = setInterval(() => setProgresso(Math.min(1, (Date.now() - comeco) / dur)), 200);
    const vira = setTimeout(() => {
      setProgresso(0);
      setI((v) => v + 1);
    }, dur);
    return () => {
      clearInterval(passo);
      clearTimeout(vira);
    };
  }, [peca, i]);

  if (!peca) {
    return (
      <div className="tv pub-tv">
        <div className="pub-vazio">
          <Icone size={40} cor="#ff5c1a" />
          <b>Nenhuma peça no ar</b>
          <span>Cadastre e ative as peças no painel, em Propaganda.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="tv pub-tv">
      <div className="pub-palco" style={{ background: peca.tipo === "imagem" ? "#000" : peca.cor }}>
        {peca.tipo === "imagem" && peca.midia ? (
          <img className="pub-img" src={peca.midia} alt={peca.nome} />
        ) : (
          <div className="pub-cartaz">
            <h1>{peca.titulo}</h1>
            <p>{peca.texto}</p>
          </div>
        )}

        <div className="pub-rodape">
          <span className="pub-marca">
            <Icone size={22} cor={peca.tipo === "imagem" ? "#0c0d10" : "#0c0d10"} />
            {academia.nome}
          </span>
          {peca.anunciante ? <span className="pub-anunciante">{peca.anunciante}</span> : null}
        </div>

        <div className="pub-barra">
          <i style={{ width: `${Math.round(progresso * 100)}%` }} />
        </div>
      </div>
    </div>
  );
}
