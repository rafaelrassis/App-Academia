"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// A hora do servidor neste aparelho, que pode estar com o relógio errado (AUL-10).
export function useHora(inicial) {
  const ajuste = useRef(0);
  const melhor = useRef(Infinity);
  const [agora, setAgora] = useState(inicial);
  // A resposta mais rápida é a que melhor diz a hora.
  const acertar = useCallback((servidor, saiu) => {
    const volta = Date.now() - saiu;
    melhor.current += 20;
    if (volta > melhor.current) return;
    melhor.current = volta;
    ajuste.current = servidor + volta / 2 - Date.now();
  }, []);
  useEffect(() => {
    ajuste.current = inicial - Date.now(); // até a primeira resposta
    const t = setInterval(() => setAgora(Date.now() + ajuste.current), 200);
    return () => clearInterval(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return [agora, acertar];
}

// Pergunta agora, a cada `segundos` e sempre que a pessoa volta para a tela.
export function useConsulta(endereco, segundos, receber) {
  const fn = useRef(receber);
  useEffect(() => { fn.current = receber; });
  useEffect(() => {
    if (!endereco) return;
    let vivo = true, t;
    const pedir = async () => {
      clearTimeout(t);
      if (!document.hidden) {
        const saiu = Date.now();
        let r = null;
        try { const x = await fetch(endereco, { cache: "no-store" }); if (x.ok) r = await x.json(); } catch { /* sem internet: fica como está */ }
        if (vivo) fn.current(r, saiu);
      }
      if (vivo) { clearTimeout(t); t = setTimeout(pedir, segundos * 1000); }
    };
    const voltou = () => { if (!document.hidden) pedir(); };
    pedir();
    document.addEventListener("visibilitychange", voltou);
    return () => { vivo = false; clearTimeout(t); document.removeEventListener("visibilitychange", voltou); };
  }, [endereco, segundos]);
}
