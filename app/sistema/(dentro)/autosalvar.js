"use client";

import { useEffect, useRef, useState } from "react";

// Salva sozinho, uma gravação por vez; vale sempre o último valor (GER-02).
export function useAutoSalvar(inicial, salvar) {
  const [valor, setValor] = useState(inicial);
  const [status, setStatus] = useState({ tipo: "salvo" });
  const m = useRef({ valor: inicial, sujo: false, indo: false, timer: 0, vivo: true }).current;
  const mostrar = (s) => { if (m.vivo) setStatus(s); };

  async function gravar() {
    clearTimeout(m.timer);
    if (m.indo || !m.sujo) return;
    m.indo = true;
    m.sujo = false;
    mostrar({ tipo: "salvando" });
    let r;
    try { r = await salvar(m.valor); } catch { r = null; }
    m.indo = false;
    if (m.sujo) { gravar(); return; } // mudou no meio
    if (r) { mostrar(r.erro ? { tipo: "erro", texto: r.erro } : { tipo: "salvo" }); return; }
    m.sujo = true;
    mostrar({ tipo: "erro", texto: "Não salvou. Confira a internet: vamos tentar de novo." });
    if (m.vivo) m.timer = setTimeout(gravar, 4000);
  }
  // `espera`: 1000 enquanto a pessoa digita (APA-05), 0 em um toque.
  function mudar(parte, espera = 0) {
    m.valor = { ...m.valor, ...parte };
    m.sujo = true;
    setValor(m.valor);
    setStatus({ tipo: "salvando" });
    clearTimeout(m.timer);
    m.timer = setTimeout(gravar, espera);
  }
  useEffect(() => {
    m.vivo = true;
    const saindo = (ev) => { if (m.sujo) ev.preventDefault(); };
    window.addEventListener("beforeunload", saindo);
    return () => { m.vivo = false; window.removeEventListener("beforeunload", saindo); gravar(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { valor, mudar, status };
}
export const textoStatus = (s) => ({ salvo: "Salvo automaticamente", salvando: "Salvando…", erro: s.texto })[s.tipo];
