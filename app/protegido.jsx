"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Icone from "./icone";
import { lerPerfil, assinarPerfil, podeGerenciar } from "../lib/perfil";

export default function Protegido({ children, nivel }) {
  const [perfil, setPerfil] = useState(undefined);

  useEffect(() => {
    setPerfil(lerPerfil());
    return assinarPerfil(setPerfil);
  }, []);

  if (perfil === undefined) return null;

  const exigeGestao = nivel !== "qualquer";
  const liberado = exigeGestao ? podeGerenciar(perfil) : !!perfil;

  if (!liberado) {
    return (
      <div className="bloqueio">
        <div className="side-logo" style={{ width: 52, height: 52, borderRadius: 14 }}>
          <Icone size={28} />
        </div>
        <h1>{perfil ? "Acesso de gerenciamento" : "Entre para continuar"}</h1>
        <p>
          {perfil
            ? "Este aparelho está no perfil Professor. Esta tela é do perfil Gerenciamento."
            : "Esta tela pede uma conta. Entre com a sua ou use uma conta de demonstração."}
        </p>
        <Link className="btn btn-primary" href={perfil ? "/entrar" : "/login"}>
          {perfil ? "Trocar de perfil" : "Ir para o login"}
        </Link>
        {perfil && (
          <Link className="btn" href="/professor">
            Ir para o painel do professor
          </Link>
        )}
      </div>
    );
  }

  return children;
}
