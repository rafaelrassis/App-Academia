"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Icone from "./icone";
import { lerPerfil, assinarPerfil, podeGerenciar } from "../lib/perfil";

export default function Protegido({ children }) {
  const [perfil, setPerfil] = useState(undefined);

  useEffect(() => {
    setPerfil(lerPerfil());
    return assinarPerfil(setPerfil);
  }, []);

  if (perfil === undefined) return null;

  if (!podeGerenciar(perfil)) {
    return (
      <div className="bloqueio">
        <div className="side-logo" style={{ width: 52, height: 52, borderRadius: 14 }}>
          <Icone size={28} />
        </div>
        <h1>Acesso de gerenciamento</h1>
        <p>
          {perfil
            ? "Este aparelho está no perfil Professor. Esta tela é do perfil Gerenciamento."
            : "Escolha um perfil para continuar."}
        </p>
        <Link className="btn btn-primary" href="/entrar">
          Trocar de perfil
        </Link>
        <Link className="btn" href="/professor">
          Ir para o painel do professor
        </Link>
      </div>
    );
  }

  return children;
}
