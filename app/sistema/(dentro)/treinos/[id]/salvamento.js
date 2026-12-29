"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { mesmoDocumento } from "../../../../../lib/treino.js";
import { salvar } from "../acoes";

const conteudo = ({ nome, modalidade, blocos }) => ({ nome, modalidade, blocos });

// Salva sozinho, uma gravação por vez (TRE-07, 13, 18). Estados: carregando, salvo, salvando, falha, erro, conflito.
export function useSalvamento(inicial, contaId, mudouInicial) {
  const [doc, setDoc] = useState(() => conteudo(inicial));
  const [status, setStatus] = useState({ tipo: "carregando" }); // até o script rodar, nada seria salvo
  const [mudou, setMudou] = useState(mudouInicial);
  const chave = `treino:${contaId}:${inicial.id}`;
  const m = useRef({ doc, versao: inicial.versao, sujo: false, enviando: false, pendente: null, conflito: null, timer: 0, vivo: true }).current;

  // Cópia no aparelho do que ainda não foi salvo.
  const guardar = () => { try { localStorage.setItem(chave, JSON.stringify({ versao: m.versao, doc: m.doc })); } catch { /* sem espaço ou bloqueado */ } };
  const esquecer = () => { try { localStorage.removeItem(chave); } catch { /* idem */ } };
  const aplicar = (d) => { m.doc = d; if (m.vivo) setDoc(d); };
  const mostrar = (s) => { if (m.vivo) setStatus(s); };
  const agendar = (ms) => { clearTimeout(m.timer); m.timer = setTimeout(gravar, ms); };

  async function gravar() {
    clearTimeout(m.timer);
    if (m.enviando || m.conflito || !m.sujo) return;
    m.enviando = true;
    // Sem resposta na última vez: repete igual, porque o servidor pode já ter gravado.
    const envio = (m.pendente ??= { ...m.doc, id: inicial.id, versao: m.versao });
    mostrar({ tipo: "salvando" });
    let r;
    try { r = await salvar(envio); } catch { r = null; }
    m.enviando = false;
    if (!r) {
      mostrar({ tipo: "falha" });
      if (m.vivo) agendar(4000);
      return;
    }
    m.pendente = null;
    if (r.erro) return mostrar({ tipo: "erro", texto: r.erro });
    if (r.conflito) {
      m.conflito = r.conflito;
      return mostrar({ tipo: "conflito", ...r.conflito });
    }
    m.versao = r.versao;
    if (m.vivo && !r.blocos) setMudou(r.mudou);
    m.sujo = !mesmoDocumento(m.doc, envio);
    if (m.doc.modalidade === envio.modalidade) aplicar({ ...m.doc, modalidade: r.modalidade });
    if (!m.sujo && r.blocos) aplicar({ ...m.doc, blocos: r.blocos }); // a trava da gestão prevaleceu (BLO-08)
    if (m.sujo) { guardar(); if (m.vivo) agendar(300); else gravar(); return; }
    esquecer();
    mostrar({ tipo: "salvo", travado: !!r.blocos });
  }

  const mudar = useCallback((fn) => {
    aplicar(fn(m.doc));
    m.sujo = true;
    guardar();
    if (m.conflito) return;
    setStatus((s) => (s.tipo === "salvo" ? { tipo: "salvando" } : s)); // "salvo" só vale sem nada pendente
    agendar(700);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function escolher(minha) {
    const c = m.conflito;
    m.conflito = null;
    m.versao = c.versao;
    if (minha) { guardar(); gravar(); return; }
    m.sujo = false;
    esquecer();
    aplicar(conteudo(c));
    setMudou(null);
    setStatus({ tipo: "salvo" });
  }

  useEffect(() => {
    m.vivo = true;
    setStatus({ tipo: "salvo" });
    try {
      const g = JSON.parse(localStorage.getItem(chave));
      if (g && !mesmoDocumento(g.doc, m.doc)) { m.versao = g.versao; m.sujo = true; aplicar(g.doc); setStatus({ tipo: "salvando" }); agendar(0); } else if (g) esquecer();
    } catch { esquecer(); }
    const saindo = (ev) => { if (m.sujo) ev.preventDefault(); };
    const voltou = () => gravar();
    window.addEventListener("beforeunload", saindo);
    window.addEventListener("online", voltou);
    return () => {
      m.vivo = false;
      window.removeEventListener("beforeunload", saindo);
      window.removeEventListener("online", voltou);
      gravar(); // saiu da tela antes do prazo: salva já
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { doc, mudar, status, mudou, escolher, tentarJa: gravar, versao: () => m.versao };
}
