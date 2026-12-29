"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const ESQUECIDA = 10 * 60_000;

// Busca de novo os dados da página enquanto ela está à vista e em uso. Aberta e esquecida, para de gastar.
export default function Atualiza({ segundos }) {
  const router = useRouter();
  useEffect(() => {
    let uso = Date.now();
    const usou = () => { const parada = Date.now() - uso > ESQUECIDA; uso = Date.now(); if (parada) router.refresh(); };
    const eventos = ["pointerdown", "pointermove", "keydown", "scroll", "focus"];
    for (const x of eventos) window.addEventListener(x, usou, { passive: true });
    const t = setInterval(() => { if (!document.hidden && Date.now() - uso < ESQUECIDA) router.refresh(); }, segundos * 1000);
    return () => { clearInterval(t); for (const x of eventos) window.removeEventListener(x, usou); };
  }, [router, segundos]);
  return null;
}
