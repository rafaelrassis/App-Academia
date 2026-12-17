"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Icone from "../icone";
import { PAPEIS, lerPerfil, gravarPerfil, lerPin } from "../../lib/perfil";

export default function Entrar() {
  const router = useRouter();
  const [atual, setAtual] = useState(null);
  const [pedindoPin, setPedindoPin] = useState(false);
  const [pin, setPin] = useState("");
  const [erro, setErro] = useState("");
  const campo = useRef(null);

  useEffect(() => {
    setAtual(lerPerfil());
  }, []);

  useEffect(() => {
    if (pedindoPin && campo.current) campo.current.focus();
  }, [pedindoPin]);

  function entraProfessor() {
    gravarPerfil("professor");
    router.push(PAPEIS.professor.inicio);
  }

  function confirmaPin(e) {
    e.preventDefault();
    if (pin.trim() === lerPin()) {
      gravarPerfil("gestao");
      router.push(PAPEIS.gestao.inicio);
    } else {
      setErro("PIN incorreto.");
      setPin("");
    }
  }

  return (
    <main className="entrar">
      <div className="entrar-marca">
        <span className="side-logo" style={{ width: 44, height: 44, borderRadius: 13 }}>
          <Icone size={24} />
        </span>
        <span className="cond" style={{ fontSize: 26, fontWeight: 700, letterSpacing: "0.04em" }}>
          Treino na TV
        </span>
      </div>

      <h1 className="entrar-h1">Quem está usando?</h1>
      <p className="entrar-sub">
        O perfil decide o que aparece. Dá para trocar a qualquer momento.
        {atual ? ` Agora: ${PAPEIS[atual.papel] ? PAPEIS[atual.papel].nome : atual.papel}.` : ""}
      </p>

      <div className="entrar-grid">
        <button type="button" className="entrar-card" onClick={entraProfessor}>
          <span className="entrar-ico">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6.5 7v10M17.5 7v10M3 9.5v5M21 9.5v5M6.5 12h11" />
            </svg>
          </span>
          <b>{PAPEIS.professor.nome}</b>
          <span>{PAPEIS.professor.desc}</span>
          <em>Entrada direta</em>
        </button>

        <button type="button" className="entrar-card" onClick={() => { setPedindoPin(true); setErro(""); }}>
          <span className="entrar-ico">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="11" width="18" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
          </span>
          <b>{PAPEIS.gestao.nome}</b>
          <span>{PAPEIS.gestao.desc}</span>
          <em>Pede PIN</em>
        </button>
      </div>

      {pedindoPin && (
        <form className="entrar-pin" onSubmit={confirmaPin}>
          <label style={{ flex: "1 1 160px" }}>
            <span className="k">PIN do gerenciamento</span>
            <input
              ref={campo}
              className="fld"
              style={{ marginTop: 6 }}
              type="password"
              inputMode="numeric"
              autoComplete="off"
              value={pin}
              onChange={(e) => { setPin(e.target.value); setErro(""); }}
              placeholder="••••"
            />
          </label>
          <button type="submit" className="btn btn-primary">Entrar</button>
          <button type="button" className="btn" onClick={() => { setPedindoPin(false); setPin(""); setErro(""); }}>
            Cancelar
          </button>
          {erro && <div className="entrar-erro">{erro}</div>}
        </form>
      )}

      <p className="entrar-nota">
        No protótipo o perfil fica guardado neste aparelho e o PIN é só de fachada. Na versão real
        isso é login de verdade, com papel por usuário no servidor.
      </p>
    </main>
  );
}
