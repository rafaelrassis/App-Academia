"use client";

import { useRef } from "react";
import { limparPartes, PARTES } from "../../../../lib/aparencia.js";
import e from "../../sistema.module.css";

// APA-19: as caixas por cima da prévia. O que se move aqui é a mesma porcentagem que a TV usa.
export default function Partes({ partes, aparecem, mudar }) {
  const palco = useRef(null), pega = useRef(null);
  const poe = (id, caixa) => mudar(limparPartes({ ...partes, [id]: caixa }));
  const mexe = (caixa, tamanho, dx, dy) => { const [x, y, l, a] = caixa; return tamanho ? [x, y, Math.min(100 - x, l + dx), Math.min(100 - y, a + dy)] : [x + dx, y + dy, l, a]; };
  const comeca = (id, tamanho) => (ev) => {
    ev.stopPropagation();
    ev.currentTarget.setPointerCapture(ev.pointerId);
    pega.current = { id, tamanho, x: ev.clientX, y: ev.clientY, caixa: partes[id] };
  };
  const anda = (ev) => {
    const p = pega.current;
    if (!p) return;
    const r = palco.current.getBoundingClientRect();
    poe(p.id, mexe(p.caixa, p.tamanho, ((ev.clientX - p.x) / r.width) * 100, ((ev.clientY - p.y) / r.height) * 100));
  };
  const solta = () => { pega.current = null; };
  const teclas = (id) => (ev) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
    if (!d) return;
    ev.preventDefault();
    poe(id, mexe(partes[id], ev.shiftKey, ...d));
  };
  return (
    <div ref={palco} className={e.partes} onPointerMove={anda} onPointerUp={solta} onPointerCancel={solta}>
      {PARTES.filter(([id]) => aparecem[id]).map(([id, nome]) => {
        const [x, y, l, a] = partes[id];
        return (
          <button key={id} type="button" className={e.solta} aria-label={`Mover: ${nome}`} style={{ left: `${x}%`, top: `${y}%`, width: `${l}%`, height: `${a}%` }} onPointerDown={comeca(id, false)} onKeyDown={teclas(id)}>
            <span>{nome}</span><i onPointerDown={comeca(id, true)} aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
