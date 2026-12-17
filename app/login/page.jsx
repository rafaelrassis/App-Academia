"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Icone from "../icone";
import { CONTAS, PAPEIS, autentica, gravarPerfil } from "../../lib/perfil";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");

  function entra(e) {
    e.preventDefault();
    const conta = autentica(email, senha);
    if (!conta) {
      setErro("E-mail ou senha não conferem.");
      return;
    }
    gravarPerfil(conta.papel, conta.nome, { autenticado: true, papelConta: conta.papel, email: conta.email });
    router.push("/entrar");
  }

  function usaDemo(c) {
    setEmail(c.email);
    setSenha(c.senha);
    setErro("");
  }

  return (
    <main className="login">
      <Link href="/app" className="entrar-marca" style={{ textDecoration: "none", color: "inherit" }}>
        <span className="side-logo" style={{ width: 44, height: 44, borderRadius: 13 }}>
          <Icone size={24} />
        </span>
        <span className="cond" style={{ fontSize: 26, fontWeight: 700, letterSpacing: "0.04em" }}>
          Treino na TV
        </span>
      </Link>

      <form className="login-card" onSubmit={entra}>
        <h1 className="entrar-h1" style={{ fontSize: 30 }}>Entrar</h1>
        <p className="entrar-sub" style={{ margin: "8px 0 20px" }}>
          Use a conta da academia. O que você vê depois depende do seu papel.
        </p>

        <label className="login-campo">
          <span className="k">E-mail</span>
          <input
            className="fld"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setErro(""); }}
            placeholder="voce@academia.com.br"
          />
        </label>

        <label className="login-campo">
          <span className="k">Senha</span>
          <input
            className="fld"
            type="password"
            autoComplete="current-password"
            value={senha}
            onChange={(e) => { setSenha(e.target.value); setErro(""); }}
            placeholder="••••"
          />
        </label>

        {erro && <div className="entrar-erro" style={{ marginBottom: 14 }}>{erro}</div>}

        <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>
          Entrar
        </button>

        <Link className="btn" href="/entrar" style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 10, textAlign: "center", textDecoration: "none" }}>
          Entrar sem conta
        </Link>
      </form>

      <div className="login-demo">
        <div className="k" style={{ display: "block", paddingBottom: 10 }}>Contas de demonstração</div>
        {CONTAS.map((c) => (
          <button type="button" className="login-conta" key={c.email} onClick={() => usaDemo(c)}>
            <b>{PAPEIS[c.papel].nome}</b>
            <span>{c.email} · senha {c.senha}</span>
          </button>
        ))}
        <div style={{ fontSize: 12, color: "var(--muted-2)", marginTop: 12, lineHeight: 1.5 }}>
          O protótipo confere isso no próprio navegador. Não é autenticação de verdade e não
          protege dado nenhum: isso é trabalho do servidor.
        </div>
      </div>
    </main>
  );
}
