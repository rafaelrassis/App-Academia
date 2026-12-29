"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { soAds } from "../../../../../../lib/anuncio.js";
import { frase, juntar } from "../../../../../../lib/treino.js";
import { resumoSepare, separar } from "../../../../../../lib/equipamento.js";
import { DIAS, texto } from "../../../../../../lib/horario.js";
import { agendar, enviar } from "../../acoes";
import Separe from "./separe";
import { Alternar, Revezar } from "../../../escolha";
import Passos from "../../../passos";
import Quadro from "../../../../quadro";
import e from "../../../../sistema.module.css";

const SOM = { SEM_SOM: "Sem som", NAO_ATIVADO: "Som não ativado" };

const PEQUENA = 1.5; // % da largura da tela; abaixo disso é difícil ler de longe

// ENV-07: até quando vale o que for enviado agora para estas TVs.
const prazo = (tvs) => (new Set(tvs.map((t) => t.ate)).size === 1 ? tvs[0].ate : "até a próxima troca da programação");

// ENV-04 a 09, 12, 14 e 19
export default function Revisar({ id, nome, versao, tvs, outros, blocos, exercicios, tem, telasInicial, porBloco, mudou, hoje, gestao, endereco }) {
  const [marcadas, setMarcadas] = useState(() => {
    const mostram = tvs.filter((t) => t.mostra);
    if (mostram.some((t) => t.reveza)) return []; // já está no rodízio: enviar só atualiza (PRO-20)
    const ligadas = tvs.filter((t) => t.conectada && !t.aula && !soAds(t));
    return (mostram.length ? mostram : ligadas.length === 1 ? ligadas : []).map((t) => t.id); // ENV-05
  });
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [feito, setFeito] = useState(null);
  const [pronto, setPronto] = useState(false); // o quadro só carrega com o ouvinte já ligado
  const [letra, setLetra] = useState(null); // 0 quando nem tudo cabe
  const [escolha, setTelas] = useState(telasInicial); // ENV-19 e 22
  const [ads, setAds] = useState(() => tvs.some((t) => t.mostra && t.comAds)); // ADS-13
  const [mais, setMais] = useState([]); // PRO-20
  const [depois, setDepois] = useState(false); // ENV-08
  const [hora, setHora] = useState(() => {
    const ini = Math.min((Math.floor(hoje.min / 60) + 1) * 60, 23 * 60);
    return { quando: "data", data: hoje.data, dia: hoje.dia, ini: texto(ini), fim: texto(ini + 60) };
  });
  const muda = (campo) => (ev) => { const v = ev.target.value; setErro(""); setHora((h) => ({ ...h, [campo]: campo === "dia" ? Number(v) : v })); };
  const [alunos, setAlunos] = useState(0); // EQP-07
  const [ajustes, setAjustes] = useState({});
  const lista = separar(exercicios, { alunos, ajustes, tem });
  const separe = resumoSepare(lista.itens, alunos);
  const podeDividir = blocos > 1, telas = podeDividir ? escolha : "";
  const quadro = useRef(null);
  const titulo = useRef(null);

  useEffect(() => {
    const ouvir = (ev) => {
      if (ev.source === quadro.current?.contentWindow && typeof ev.data?.tvLetra === "number") setLetra(ev.data.tvLetra);
    };
    window.addEventListener("message", ouvir);
    setPronto(true);
    return () => window.removeEventListener("message", ouvir);
  }, []);
  useEffect(() => { if (feito) titulo.current?.focus(); }, [feito]);

  const livre = (t) => depois || (t.conectada && !t.aula); // ENV-06
  const escolhidas = tvs.filter((t) => livre(t) && marcadas.includes(t.id));
  const tambem = depois
    ? tvs.filter((t) => t.mostra && (mudou || telas !== telasInicial))
    : tvs.filter((t) => t.mostra && !escolhidas.includes(t)); // ENV-02
  const posAula = depois ? [] : tvs.filter((t) => t.depoisDaAula); // ENV-03
  const pode = escolhidas.length > 0 || (!depois && tambem.length + posAula.length > 0);

  async function mandar() {
    setEnviando(true);
    setErro("");
    let r;
    const dados = { id, versao, tvs: escolhidas.map((t) => t.id), duasTelas: telas === "duas", umBloco: telas === "um", ads, mais };
    try { r = await (depois ? agendar({ ...dados, ...hora }) : enviar(dados)); } catch { r = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    setEnviando(false);
    if (r.erro) setErro(r.erro); else setFeito({ ...r, prazo: escolhidas.length ? ` ${prazo(escolhidas)}` : "" });
  }

  const caixaSepare = <Separe lista={lista} alunos={alunos} mudarAlunos={(n) => { setAlunos(n); setAjustes({}); }} ajustar={(k, n) => setAjustes((a) => ({ ...a, [k]: n }))} />; // EQP-09
  if (feito) {
    return (
      <div className={`${e.pilha} ${e.estreita}`}>
        <div className={e.cab} style={{ marginBottom: 0 }} role="status">
          <h1 ref={titulo} tabIndex={-1}>{feito.quando ? "Agendado" : "Enviado para a TV"}</h1>
          {feito.tvs.length > 0 && <p>{feito.quando ? `${feito.quando}: ` : ""}{frase(feito.tvs, "mostra", "mostram")} {nome.trim()}{feito.quando ? "" : feito.prazo}.</p>}
          {feito.depois?.length > 0 && <p>{frase(feito.depois, "mostra", "mostram")} a versão nova depois da aula.</p>}
          {feito.substitui?.length > 0 && <p>Nesse período, o treino entra no lugar da programação da semana em {feito.substitui.join(", ")}.</p>}
        </div>
        <Passos em={2} />
        <Quadro src={`treino=${id}&enviado=1`} titulo="O treino na TV" />
        {separe && ( // EQP-11 e 13
          <section className={e.cx}>
            <h2>Separe para a aula</h2>
            <p>{separe[0].toUpperCase() + separe.slice(1)}.</p>
            {lista.itens.filter((i) => i.falta).map((i) => <p key={i.k} className={e.alerta}>{i.nome}: {i.falta[0].toLowerCase() + i.falta.slice(1)}.</p>)}
          </section>
        )}
        <div className={e.lin}>
          {feito.quando ? <Link className={e.pri} href="/sistema/programacao">Ver a programação</Link> : <><Link className={e.pri} href={`/sistema/aulas/nova?treino=${id}`}>Iniciar aula</Link><Link className={e.btn} href="/sistema/tvs">Ver as TVs</Link></>}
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
      <Passos em={1} />
      <div className={e.revisar}>
        <div className={e.pilha} style={{ gap: 10 }}>
          <div className={e.quadro}>{pronto && <iframe ref={quadro} key={`${versao}-${telas}`} title="Prévia da TV" src={`/sistema/tv/previa?treino=${id}&v=${versao}${telas ? `&${telas}=1` : ""}`} />}</div>
          {letra !== null && letra < PEQUENA && (
            <p className={letra ? e.alerta : e.erro} role="alert">
              {letra ? "A letra ficou pequena e pode ser difícil ler de longe." : "Tem conteúdo demais: uma parte não aparece na TV."}
              {podeDividir && telas !== "um" ? " Experimente um bloco por vez." : " Volte para a edição e tire blocos ou exercícios."}
            </p>
          )}
          {podeDividir && (
            <fieldset className={e.quando} style={{ gridTemplateColumns: "1fr" }}>
              <legend>Como mostrar</legend>
              {[["", "Tudo junto", "O treino inteiro em uma tela"], ["um", "Um bloco por vez", `Letra maior, troca a cada ${porBloco} segundos`], ["duas", "Duas telas", "Metade em cada, troca a cada 20 segundos"]].map(([v, t, d]) => (
                <label key={v} className={e.op}><input type="radio" name="telas" checked={telas === v} onChange={() => { setLetra(null); setTelas(v); }} /><span className={e.quem} style={{ flexBasis: 0 }}><b>{t}</b><span className={`${e.mut} ${e.peq}`}>{d}</span></span></label>
              ))}
            </fieldset>
          )}
          <div className={e.soLargo}>{caixaSepare}</div>
        </div>
        <section className={`${e.cx} ${e.pilha}`} style={{ gap: 14 }}>
          <h2 id="onde">Em quais TVs?</h2>
          {!tvs.length && <p className={e.mut}>{gestao ? "Para enviar, conecte uma TV primeiro." : "Para enviar, a gestão precisa conectar uma TV primeiro."}</p>}
          {!tvs.length && gestao && <Link className={e.pri} href="/sistema/tvs">Conectar TV</Link>}
          {!depois && tvs.length > 0 && !tvs.some((t) => t.conectada) && <p className={e.alerta}>Nenhuma TV está ligada agora. No navegador da TV, abra {endereco}/tv1 e ela aparece aqui sozinha.</p>}
          <div className={e.opcoes} role="group" aria-labelledby="onde">
            {tvs.map((t) => (
              <label key={t.id} className={e.op} style={livre(t) ? undefined : { opacity: 0.6, cursor: "default" }}>
                <input
                  type="checkbox" disabled={!livre(t)} checked={livre(t) && marcadas.includes(t.id)}
                  onChange={(ev) => { const sim = ev.target.checked; setErro(""); setMarcadas((l) => (sim ? [...l, t.id] : l.filter((x) => x !== t.id))); }}
                />
                <span className={e.quem} style={{ flexBasis: 0 }}>
                  <b>{t.nome}</b>
                  <span className={`${e.mut} ${e.peq}`}>{t.mostra ? "Já mostra este treino" : `Agora: ${t.conteudo}`}</span>
                </span>
                {!t.conectada ? <span className={e.ruim}>Sem conexão</span> : t.aula ? <span className={e.atento}>Em aula</span> : SOM[t.som] && <span className={e.atento}>{SOM[t.som]}</span>}
              </label>
            ))}
          </div>
          {tambem.length > 0 && <p className={e.peq}>{depois ? frase(tambem.map((t) => t.nome), "muda agora", "mudam agora") : frase(tambem.map((t) => t.nome), "também muda", "também mudam")}, porque já {tambem.length > 1 ? "mostram" : "mostra"} este treino.</p>}
          {posAula.length > 0 && <p className={e.peq}>{frase(posAula.map((t) => t.nome), "mostra", "mostram")} a versão nova depois da aula.</p>}
          {tvs.length > 0 && gestao && (
            <fieldset className={e.quando}>
              <legend>Quando?</legend>
              <label className={e.op}><input type="radio" name="depois" checked={!depois} onChange={() => { setErro(""); setDepois(false); }} />Agora</label>
              <label className={e.op}><input type="radio" name="depois" checked={depois} onChange={() => { setErro(""); setDepois(true); }} />Agendar um horário</label>
            </fieldset>
          )}
          {depois && (
            <div className={e.agendar}>
              <label className={e.campo}>Repetir
                <select className={e.fld} value={hora.quando} onChange={muda("quando")}><option value="data">Só nesta data</option><option value="semana">Toda semana</option></select>
              </label>
              {hora.quando === "data"
                ? <label className={e.campo}>Data<input type="date" className={e.fld} min={hoje.data} value={hora.data} onChange={muda("data")} /></label>
                : <label className={e.campo}>Dia<select className={e.fld} value={hora.dia} onChange={muda("dia")}>{DIAS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></label>}
              <label className={e.campo}>Início<input type="time" className={e.fld} value={hora.ini} onChange={muda("ini")} /></label>
              <label className={e.campo}>Fim<input type="time" className={e.fld} value={hora.fim} onChange={muda("fim")} /></label>
            </div>
          )}
          {escolhidas.length > 0 && <Revezar treinos={outros} mais={mais} mudar={(l) => { setErro(""); setMais(l); }} />}
          {escolhidas.length > 0 && <Alternar checked={ads} onChange={(ev) => setAds(ev.target.checked)} />}
          {tvs.length > 0 && !(depois && pode) && (
            <p className={`${e.mut} ${e.peq}`}>{!pode ? `Escolha uma TV para ${depois ? "agendar" : "enviar"}.` : escolhidas.length ? `O treino fica na TV ${prazo(escolhidas)}.` : "A TV recebe a versão nova e continua na mesma programação."}</p>
          )}
          {depois && escolhidas.some(soAds) && <p className={e.peq}>{juntar(escolhidas.filter(soAds).map((t) => t.nome))}: passa a seguir a programação, e os anúncios ficam no resto do tempo.</p>}
          <p className={e.erro} role="alert">{erro}</p>
          {tvs.length > 0 && <button type="button" className={e.pri} disabled={enviando || !pode} onClick={mandar}>
            {enviando ? "Aguarde…" : depois ? "Agendar" : "Enviar para a TV"}
          </button>}
        </section>
        <div className={e.soCel}>{caixaSepare}</div>
      </div>
    </>
  );
}
