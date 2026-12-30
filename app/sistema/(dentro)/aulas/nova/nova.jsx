"use client";

import { useState } from "react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { CONTAGENS } from "../../../../../lib/aula.js";
import { juntar } from "../../../../../lib/treino.js";
import { iniciar } from "../acoes";
import e from "../../../sistema.module.css";

const SOM = { SEM_SOM: "Sem som", NAO_ATIVADO: "Som não ativado" };

// AUL-02 a 04
export default function Nova({ treino, so: soInicial, versao, tvs, blocos, enviar, mostram, gestao, endereco }) {
  const [marcadas, setMarcadas] = useState(() => tvs.filter((t) => t.marcada).map((t) => t.id));
  const [contagem, setContagem] = useState(10);
  const [auto, setAuto] = useState(false); // AUL-33
  const [so, setSo] = useState(soInicial); // AUL-36: id do bloco, ou vazio para o treino inteiro
  const [indo, setIndo] = useState(false);
  const [erro, setErro] = useState("");
  const livre = (t) => t.conectada && !t.aula;
  const escolhidas = tvs.filter((t) => livre(t) && marcadas.includes(t.id));
  const mudas = escolhidas.filter((t) => SOM[t.som]);

  async function comecar() {
    setIndo(true);
    setErro("");
    try {
      const r = await iniciar({ treino, versao, tvs: escolhidas.map((t) => t.id), contagem, auto: auto && !so, bloco: so || undefined });
      if (r?.erro) { setErro(r.erro); setIndo(false); }
    } catch (x) {
      unstable_rethrow(x);
      setErro("Sem resposta do servidor. Confira a internet e tente de novo.");
      setIndo(false);
    }
  }
  return (
    <div className={`${e.pilha} ${e.estreita}`}>
      <section className={`${e.cx} ${e.pilha}`} style={{ gap: 14 }}>
        <h2 id="onde">Em quais TVs?</h2>
        {!tvs.length && <p className={e.mut}>{gestao ? "Conecte uma TV primeiro." : "A gestão precisa conectar uma TV primeiro."}</p>}
        {!tvs.length && gestao && <Link className={e.pri} href="/sistema/tvs">Conectar TV</Link>}
        {tvs.length > 0 && !tvs.some((t) => t.conectada) && <p className={e.alerta}>Nenhuma TV está ligada agora. No navegador da TV, abra {endereco}/tv1 e ela aparece aqui sozinha.</p>}
        <div className={e.opcoes} role="group" aria-labelledby="onde">
          {tvs.map((t) => (
            <label key={t.id} className={e.op} style={livre(t) ? undefined : { opacity: 0.6, cursor: "default" }}>
              <input
                type="checkbox" disabled={!livre(t)} checked={livre(t) && marcadas.includes(t.id)}
                onChange={(ev) => { const sim = ev.target.checked; setErro(""); setMarcadas((l) => (sim ? [...l, t.id] : l.filter((x) => x !== t.id))); }}
              />
              <span className={e.quem} style={{ flexBasis: 0 }}><b>{t.nome}</b><span className={`${e.mut} ${e.peq}`}>{t.aula ? t.motivo : `Agora: ${t.conteudo}`}</span></span>
              {!t.conectada ? <span className={e.ruim}>Sem conexão</span> : t.aula ? <span className={e.atento}>Em aula</span> : SOM[t.som] && <span className={e.atento}>{SOM[t.som]}</span>}
            </label>
          ))}
        </div>
        {mudas.length > 0 && <p className={e.alerta}>{mudas.length > 1 ? "As TVs" : "A TV"} {juntar(mudas.map((t) => t.nome))} não {mudas.length > 1 ? "tocam" : "toca"} o fim do descanso. Ative o som na própria TV.</p>}
        <fieldset className={`${e.quando} ${e.tres}`}>
          <legend>Contagem para começar</legend>
          {CONTAGENS.map((c) => <label key={c} className={e.op}><input type="radio" name="contagem" checked={contagem === c} onChange={() => setContagem(c)} />{c ? `${c} s` : "Sem"}</label>)}
        </fieldset>
        {blocos.length > 1 && (
          <label className={e.campo}>Começar com<select className={e.fld} value={so} onChange={(ev) => { setErro(""); setSo(ev.target.value); }}><option value="">Treino inteiro</option>{blocos.map((b) => <option key={b.id} value={b.id}>Só {b.nome}</option>)}</select></label>
        )}
        {blocos.length > 1 && !so && (
          <label className={e.op}><input type="checkbox" checked={auto} onChange={(ev) => setAuto(ev.target.checked)} /><span className={e.quem} style={{ flexBasis: 0 }}><b>Avançar sozinha</b><span className={`${e.mut} ${e.peq}`}>Vai para o próximo bloco 10 segundos depois que o tempo acaba. Bloco sem minutos espera você</span></span></label>
        )}
        {enviar && (
          <p className={e.peq}>
            {enviar === "primeiro" ? "Este treino ainda não foi enviado. Iniciar a aula também envia." : "Iniciar a aula também envia as mudanças deste treino."}
            {mostram.length > 0 && ` ${juntar(mostram)} já ${mostram.length > 1 ? "mostram" : "mostra"} o treino e também ${mostram.length > 1 ? "mudam" : "muda"}.`}
          </p>
        )}
        <p className={e.erro} role="alert">{erro}</p>
        {tvs.length > 0 && <button type="button" className={e.pri} disabled={indo || !escolhidas.length} onClick={comecar}>{indo ? "Iniciando…" : "Iniciar"}</button>}
      </section>
      <section className={e.cx}>
        <h2>{so ? "Bloco" : "Blocos"}</h2>
        {blocos.filter((b) => !so || b.id === so).map((b) => <div key={b.id} className={e.linha}><div className={e.quem}><b>{b.nome}</b><span className={`${e.mut} ${e.peq}`}>{b.resumo}</span></div></div>)}
      </section>
    </div>
  );
}
