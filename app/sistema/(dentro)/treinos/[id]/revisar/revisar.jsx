"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { frase } from "../../../../../../lib/treino.js";
import { enviar } from "../../acoes";
import e from "../../../../sistema.module.css";

const SOM = { SEM_SOM: "Sem som", NAO_ATIVADO: "Som não ativado" };

// ENV-04 a 06, 09, 12 e 14
export default function Revisar({ id, nome, versao, tvs, gestao }) {
  const [marcadas, setMarcadas] = useState(() => tvs.filter((t) => t.mostra).map((t) => t.id));
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [feito, setFeito] = useState(null);
  const [pronto, setPronto] = useState(false); // o quadro só carrega com o ouvinte já ligado
  const [cabe, setCabe] = useState(true);
  const quadro = useRef(null);
  const titulo = useRef(null);

  useEffect(() => {
    const ouvir = (ev) => {
      if (ev.source === quadro.current?.contentWindow && typeof ev.data?.tvCabe === "boolean") setCabe(ev.data.tvCabe);
    };
    window.addEventListener("message", ouvir);
    setPronto(true);
    return () => window.removeEventListener("message", ouvir);
  }, []);
  useEffect(() => { if (feito) titulo.current?.focus(); }, [feito]);

  const escolhidas = tvs.filter((t) => t.conectada && marcadas.includes(t.id));
  const tambem = tvs.filter((t) => t.mostra && !escolhidas.includes(t)); // ENV-02

  async function mandar() {
    setEnviando(true);
    setErro("");
    let r;
    try { r = await enviar({ id, versao, tvs: escolhidas.map((t) => t.id) }); } catch { r = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    setEnviando(false);
    if (r.erro) setErro(r.erro); else setFeito(r);
  }

  if (feito) {
    return (
      <div className={`${e.pilha} ${e.estreita}`}>
        <div className={e.cab} style={{ marginBottom: 0 }} role="status">
          <h1 ref={titulo} tabIndex={-1}>Enviado para a TV</h1>
          <p>{frase(feito.tvs, "mostra", "mostram")} {nome.trim()} até o fim do dia.</p>
        </div>
        <div className={e.lin}>
          <Link className={e.pri} href="/sistema/tvs">Ver as TVs</Link>
          <Link className={e.btn} href="/sistema">Início</Link>
          <Link className={e.lk} href={`/sistema/treinos/${id}`}>Voltar para o treino</Link>
        </div>
      </div>
    );
  }
  return (
    <>
      <p><Link className={e.lk} href={`/sistema/treinos/${id}`}>Voltar para a edição</Link></p>
      <div className={e.cab}><h1>Revisar {nome.trim()}</h1><p>É assim que o treino fica na TV</p></div>
      <div className={e.revisar}>
        <div className={e.pilha} style={{ gap: 10 }}>
          <div className={e.quadro}>{pronto && <iframe ref={quadro} key={versao} title="Prévia da TV" src={`/sistema/tv/previa?treino=${id}&v=${versao}`} />}</div>
          {!cabe && <p className={e.erro} role="alert">Tem conteúdo demais: uma parte não aparece na TV. Volte para a edição e tire blocos ou exercícios.</p>}
        </div>
        <section className={`${e.cx} ${e.pilha}`} style={{ gap: 14 }}>
          <h2 id="onde">Em quais TVs?</h2>
          {!tvs.length && <p className={e.mut}>{gestao ? <>Nenhuma TV conectada ainda. <Link className={e.lk} href="/sistema/tvs">Conectar TV</Link></> : "A gestão ainda não conectou nenhuma TV."}</p>}
          <div className={e.opcoes} role="group" aria-labelledby="onde">
            {tvs.map((t) => (
              <label key={t.id} className={e.op} style={t.conectada ? undefined : { opacity: 0.6, cursor: "default" }}>
                <input
                  type="checkbox" disabled={!t.conectada} checked={t.conectada && marcadas.includes(t.id)}
                  onChange={(ev) => { const sim = ev.target.checked; setErro(""); setMarcadas((l) => (sim ? [...l, t.id] : l.filter((x) => x !== t.id))); }}
                />
                <span className={e.quem} style={{ flexBasis: 0 }}>
                  <b>{t.nome}</b>
                  <span className={`${e.mut} ${e.peq}`}>{t.mostra ? "Já mostra este treino" : `Agora: ${t.conteudo}`}</span>
                </span>
                {!t.conectada ? <span className={e.ruim}>Sem conexão</span> : SOM[t.som] && <span className={e.atento}>{SOM[t.som]}</span>}
              </label>
            ))}
          </div>
          {tambem.length > 0 && <p className={e.peq}>{frase(tambem.map((t) => t.nome), "também muda", "também mudam")}, porque já {tambem.length > 1 ? "mostram" : "mostra"} este treino.</p>}
          <p className={`${e.mut} ${e.peq}`}>O treino fica na TV até o fim do dia.</p>
          <p className={e.erro} role="alert">{erro}</p>
          <button type="button" className={e.pri} disabled={enviando || !(escolhidas.length || tambem.length)} onClick={mandar}>
            {enviando ? "Enviando…" : "Enviar para a TV"}
          </button>
        </section>
      </div>
    </>
  );
}
