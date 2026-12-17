"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Icone from "../icone";
import { PAPEIS, lerPerfil, gravarPerfil, lerPin, contaLiberaGestao } from "../../lib/perfil";

const VANTAGENS = {
  professor: ["Montar e disparar os blocos", "Largada, pausa e cronômetro", "Conferir as telas da sala"],
  gestao: ["Programação por horário", "Propaganda e playlist", "Layout, PDFs e TVs pareadas"],
};

function Marca() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.5 7v10M17.5 7v10M3 9.5v5M21 9.5v5M6.5 12h11" />
    </svg>
  );
}

function Cadeado() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="11" width="18" height="10" rx="2.2" />
      <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
    </svg>
  );
}

export default function Entrar() {
  const router = useRouter();
  const [perfil, setPerfil] = useState(null);
  const [pedindoPin, setPedindoPin] = useState(false);
  const [pin, setPin] = useState("");
  const [erro, setErro] = useState("");
  const campo = useRef(null);

  useEffect(() => {
    setPerfil(lerPerfil());
  }, []);

  useEffect(() => {
    if (pedindoPin && campo.current) campo.current.focus();
  }, [pedindoPin]);

  const semPin = contaLiberaGestao(perfil);

  function vai(papel) {
    gravarPerfil(papel, perfil && perfil.nome, {
      autenticado: !!(perfil && perfil.autenticado),
      papelConta: perfil && perfil.papelConta,
      email: perfil && perfil.email,
    });
    router.push(PAPEIS[papel].inicio);
  }

  function clicouGestao() {
    if (semPin) vai("gestao");
    else {
      setPedindoPin(true);
      setErro("");
    }
  }

  function confirmaPin(e) {
    e.preventDefault();
    if (pin.trim() === lerPin()) vai("gestao");
    else {
      setErro("PIN incorreto. Peça para a gestão da unidade.");
      setPin("");
    }
  }

  return (
    <main className="esc">
      <div className="esc-fundo" aria-hidden="true" />

      <header className="esc-topo">
        <Link href="/app" className="esc-marca">
          <span className="side-logo" style={{ width: 36, height: 36, borderRadius: 11 }}>
            <Icone size={20} />
          </span>
          <span className="cond">Treino na TV</span>
        </Link>
        {perfil && perfil.autenticado ? (
          <button
            type="button"
            className="esc-sair"
            onClick={() => {
              gravarPerfil(null);
              router.push("/login");
            }}
          >
            Sair
          </button>
        ) : (
          <Link className="esc-sair" href="/login">Entrar com conta</Link>
        )}
      </header>

      <section className="esc-corpo">
        <div className="esc-texto">
          <span className="esc-etiqueta">Acesso</span>
          <h1>
            Como você vai<br />usar agora?
          </h1>
          <p>
            {perfil && perfil.nome
              ? `${perfil.nome}, escolha o modo de trabalho deste aparelho.`
              : "Escolha o modo de trabalho deste aparelho."}{" "}
            Dá para trocar quando quiser.
          </p>
          {perfil && perfil.email && <div className="esc-conta">{perfil.email}</div>}
        </div>

        <div className="esc-cards">
          <button type="button" className="esc-card" onClick={() => vai("professor")}>
            <span className="esc-ico"><Marca /></span>
            <span className="esc-tag">Entrada direta</span>
            <b>{PAPEIS.professor.nome}</b>
            <p>{PAPEIS.professor.desc}</p>
            <ul>
              {VANTAGENS.professor.map((v) => (
                <li key={v}>{v}</li>
              ))}
            </ul>
            <span className="esc-seta">Entrar</span>
          </button>

          <div className={"esc-card esc-card-gestao" + (pedindoPin ? " aberto" : "")}>
            {!pedindoPin ? (
              <button type="button" className="esc-dentro" onClick={clicouGestao}>
                <span className="esc-ico"><Cadeado /></span>
                <span className="esc-tag">{semPin ? "Liberado pela sua conta" : "Pede PIN"}</span>
                <b>{PAPEIS.gestao.nome}</b>
                <p>{PAPEIS.gestao.desc}</p>
                <ul>
                  {VANTAGENS.gestao.map((v) => (
                    <li key={v}>{v}</li>
                  ))}
                </ul>
                <span className="esc-seta">Entrar</span>
              </button>
            ) : (
              <form className="esc-pin" onSubmit={confirmaPin}>
                <span className="esc-ico"><Cadeado /></span>
                <b>PIN do gerenciamento</b>
                <p>Peça para quem administra a unidade. No protótipo: 123.</p>
                <label>
                  <span className="sr">PIN</span>
                  <input
                    ref={campo}
                    className="esc-campo"
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    value={pin}
                    onChange={(e) => {
                      setPin(e.target.value);
                      setErro("");
                    }}
                    placeholder="••••"
                  />
                </label>
                {erro && <div className="esc-erro">{erro}</div>}
                <div className="esc-acoes">
                  <button type="submit" className="btn btn-primary">Entrar</button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setPedindoPin(false);
                      setPin("");
                      setErro("");
                    }}
                  >
                    Voltar
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      <p className="esc-nota">
        O modo fica guardado neste aparelho. Na versão real o papel vem da conta, conferido no servidor.
      </p>
    </main>
  );
}
