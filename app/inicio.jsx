"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Icone from "./icone";
import { useRouter } from "next/navigation";
import { PAPEIS, lerPerfil, gravarPerfil, assinarPerfil } from "../lib/perfil";

export default function Inicio({ papel, titulo, sub, atalhos, extra }) {
  const router = useRouter();
  const [perfil, setPerfil] = useState(null);
  const [agora, setAgora] = useState(null);

  useEffect(() => {
    setPerfil(lerPerfil());
    setAgora(new Date());
    const t = setInterval(() => setAgora(new Date()), 30000);
    const fim = assinarPerfil(setPerfil);
    return () => {
      clearInterval(t);
      fim();
    };
  }, []);

  const outro = papel === "professor" ? PAPEIS.gestao : PAPEIS.professor;

  return (
    <main className="inicio">
      <header className="inicio-topo">
        <div className="entrar-marca" style={{ marginBottom: 0 }}>
          <span className="side-logo" style={{ width: 40, height: 40, borderRadius: 12 }}>
            <Icone size={22} />
          </span>
          <span className="cond" style={{ fontSize: 22, fontWeight: 700, letterSpacing: "0.04em" }}>
            Treino na TV
          </span>
        </div>
        <div className="inicio-perfil">
          <span className="proto-vivo" style={{ marginLeft: 0 }}>
            {perfil && perfil.nome ? perfil.nome : PAPEIS[papel].nome}
          </span>
          <Link className="btn" href="/entrar">Trocar perfil</Link>
          <button
            type="button"
            className="btn"
            onClick={() => {
              gravarPerfil(null);
              router.push("/app");
            }}
          >
            Sair
          </button>
        </div>
      </header>

      <h1 className="inicio-h1">{titulo}</h1>
      <p className="inicio-sub">
        {sub}
        {agora
          ? ` · ${agora.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}`
          : ""}
      </p>

      <div className="inicio-grid">
        {atalhos.map((a) => (
          <Link key={a.href} className="inicio-card" href={a.href}>
            <b>{a.nome}</b>
            <span>{a.desc}</span>
          </Link>
        ))}
      </div>

      {extra}

      <p className="entrar-nota">
        O perfil {outro.nome} vê outras telas. Para ir até lá, use Trocar perfil.
      </p>
    </main>
  );
}
