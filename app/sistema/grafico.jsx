"use client";

import { useId, useState } from "react";
import { mostraPeso } from "../../lib/aluno.js";
import g from "./grafico.module.css";

const dia = (d) => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(2, 4)}`;

// ALN-12 e ARE-09. `pontos` são [dia, valor em décimos], do mais antigo ao mais novo. Uma linha só, por isso sem legenda.
export default function Grafico({ nome, pontos, un = "kg" }) {
  const [qual, setQual] = useState(null), t = useId();
  if (pontos.length < 2) return null;
  const v = pontos.map(([, n]) => n), menor = Math.min(...v), maior = Math.max(...v), folga = Math.max((maior - menor) * 0.15, 10);
  const de = Date.parse(pontos[0][0]), ate = Date.parse(pontos.at(-1)[0]);
  const x = pontos.map(([d]) => ((Date.parse(d) - de) / (ate - de)) * 100), y = v.map((n) => 100 - ((n - menor + folga) / (maior - menor + 2 * folga)) * 100);
  const i = Math.min(qual ?? pontos.length - 1, pontos.length - 1);
  const mira = (ev) => {
    const c = ev.currentTarget.getBoundingClientRect(), p = ((ev.clientX - c.left) / c.width) * 100;
    setQual(x.reduce((m, n, k) => (Math.abs(n - p) < Math.abs(x[m] - p) ? k : m), 0));
  };
  const tecla = (ev) => { const passo = { ArrowLeft: -1, ArrowRight: 1 }[ev.key]; if (passo) { ev.preventDefault(); setQual(Math.max(0, Math.min(pontos.length - 1, i + passo))); } };
  const texto = `${mostraPeso(v[i])} ${un} em ${dia(pontos[i][0])}`;
  return (
    <div className={g.gr}>
      <p className={g.leitura} id={t}><b>{mostraPeso(v[i])} {un}</b>{dia(pontos[i][0])}</p>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="slider" tabIndex={0} aria-label={`Evolução: ${nome}`} aria-valuemin={0} aria-valuemax={pontos.length - 1} aria-valuenow={i} aria-valuetext={texto} onPointerMove={mira} onPointerDown={mira} onPointerLeave={() => setQual(null)} onKeyDown={tecla}>
        <path d="M0 100H100" stroke="#2b2e35" vectorEffect="non-scaling-stroke" />
        <path d={`M${x[i]} 0V100`} stroke="#6d737d" vectorEffect="non-scaling-stroke" />
        <path d={`M${x.map((n, k) => `${n} ${y[k]}`).join("L")}`} fill="none" stroke="var(--acc, #ff5c1a)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <path d={`M${x[i]} ${y[i]}h0`} stroke="#15171c" strokeWidth="14" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <path d={`M${x[i]} ${y[i]}h0`} stroke="var(--acc, #ff5c1a)" strokeWidth="10" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <p className={g.eixo}><span>{dia(pontos[0][0])}</span><span>de {mostraPeso(menor)} a {mostraPeso(maior)} {un}</span><span>{dia(pontos.at(-1)[0])}</span></p>
      <details><summary>Ver em lista</summary><ul>{[...pontos].reverse().map(([d, n]) => <li key={d}><span>{dia(d)}</span><b>{mostraPeso(n)} {un}</b></li>)}</ul></details>
    </div>
  );
}
