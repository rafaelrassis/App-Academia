"use client";

import { useEffect, useState } from "react";
import IconeEquip from "../../sistema/(dentro)/treinos/equip";
import { rotuloFormato } from "../../../lib/treino.js";
import { mostraPeso } from "../../../lib/aluno.js";
import Carga from "../../a/[codigo]/carga";
import Terminei from "../../a/[codigo]/terminei";
import a from "./aluno.module.css";

const CHAVE = "treino-feitos";
const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) ?? {}; } catch { return {}; } };

export default function Treino({ academia, treinos, limpar, publico, cargas = {}, feitosHoje, rodape = "As marcas ficam só neste celular. Se a TV mudar de treino, este continua aqui até você recarregar." }) {
  const [qual, setQual] = useState(treinos[0].id);
  const [feitos, setFeitos] = useState({}); // ALU-05: só neste aparelho, e só do treino aberto
  const [pesos, setPesos] = useState(() => Object.fromEntries(Object.entries(cargas).map(([k, c]) => [k, c.hoje ? mostraPeso(c.hoje) : ""])));
  const t = treinos.find((x) => x.id === qual) ?? treinos[0];
  useEffect(() => {
    const g = ler(), abertos = treinos.filter((x) => g[x.id]);
    setFeitos(Object.fromEntries(abertos.map((x) => [x.id, g[x.id]])));
    if (abertos[0]) setQual(abertos[0].id);
  }, [treinos]);
  const marcar = (id, sim) => {
    const novo = { ...feitos, [t.id]: sim ? [...(feitos[t.id] ?? []), id] : (feitos[t.id] ?? []).filter((x) => x !== id) };
    setFeitos(novo);
    try { localStorage.setItem(CHAVE, JSON.stringify(novo)); } catch { /* sem armazenamento: vale até fechar */ }
  };
  // A ficha é a mesma toda semana: dá para começar de novo (ALN-04).
  const zerar = () => { const { [t.id]: _, ...resto } = feitos; setFeitos(resto); try { localStorage.setItem(CHAVE, JSON.stringify(resto)); } catch { /* idem */ } };
  return (
    <>
      <p className={a.mut}>{academia}</p>
      {treinos.length > 1 && <nav className={a.abas} aria-label="Treino">{treinos.map((x) => <button key={x.id} type="button" aria-pressed={x.id === t.id} onClick={() => setQual(x.id)}>{x.nome}</button>)}</nav>}
      <h1>{t.nome}</h1>
      {t.blocos.map((b, i) => (
        <section key={i} className={a.bloco}>
          <h2>{b.nome}</h2>
          <p className={a.mut}>{rotuloFormato(b)}{b.minutos ? `, ${b.minutos} min` : ""}</p>
          {b.exercicios.map((x, k) => (
            <div key={`${t.id}-${k}`} className={a.item}>
            <label className={a.ex}>
              <input type="checkbox" checked={(feitos[t.id] ?? []).includes(`${i}-${k}`)} onChange={(ev) => marcar(`${i}-${k}`, ev.target.checked)} />
              <span className={a.nome}>{x.nome}{x.prescricao && <b>{x.prescricao}</b>}</span>
              {x.foto ? <img src={`/sistema/tv/imagem/${x.foto}`} alt="" loading="lazy" /> : x.ic && <i><IconeEquip k={x.ic} /></i>}
            </label>
            {publico && x.carga && <Carga publico={publico} chave={x.carga} nome={x.nome} valor={pesos[x.carga] ?? ""} mudar={(v) => setPesos((p) => ({ ...p, [x.carga]: v }))} ultima={cargas[x.carga]?.ultima} pontos={cargas[x.carga]?.pontos} />}
            </div>
          ))}
        </section>
      ))}
      {feitosHoje && <Terminei key={t.id} publico={publico} treino={t.id} feitos={feitosHoje} />}
      {limpar && (feitos[t.id] ?? []).length > 0 && <button type="button" className={a.zerar} onClick={zerar}>Desmarcar tudo</button>}
      <p className={a.mut}>{rodape}</p>
    </>
  );
}
