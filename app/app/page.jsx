"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Icone from "../icone";
import { lerPerfil, PAPEIS } from "../../lib/perfil";

export default function Abertura() {
  const [perfil, setPerfil] = useState(null);

  useEffect(() => {
    setPerfil(lerPerfil());
  }, []);

  return (
    <main className="abertura">
      <div className="abertura-marca">
        <span className="side-logo" style={{ width: 64, height: 64, borderRadius: 18 }}>
          <Icone size={34} />
        </span>
        <h1 className="cond">Treino na TV</h1>
      </div>

      <p className="abertura-frase">
        O professor monta o treino no celular.<br />A televisão da academia mostra para todo mundo.
      </p>

      <div className="abertura-botoes">
        {perfil ? (
          <>
            <Link className="btn btn-primary" href={PAPEIS[perfil.papel] ? PAPEIS[perfil.papel].inicio : "/professor"}>
              Continuar como {PAPEIS[perfil.papel] ? PAPEIS[perfil.papel].nome : perfil.papel}
            </Link>
            <Link className="btn" href="/login">Entrar com outra conta</Link>
          </>
        ) : (
          <>
            <Link className="btn btn-primary" href="/login">Entrar</Link>
            <Link className="btn" href="/entrar">Usar sem conta</Link>
          </>
        )}
      </div>

      <div className="abertura-itens">
        <div>
          <b>Treino em blocos</b>
          <span>Aquecimento, força, metcon. Cada bloco com seu formato e cronômetro.</span>
        </div>
        <div>
          <b>Programação por horário</b>
          <span>A TV sabe sozinha o que exibir em cada faixa da semana.</span>
        </div>
        <div>
          <b>Nunca fica preta</b>
          <span>Sem internet, a tela segue com o último conteúdo salvo.</span>
        </div>
      </div>

      <p className="entrar-nota" style={{ textAlign: "center" }}>
        Protótipo · <Link href="/prototipo" style={{ color: "var(--accent)" }}>ver todas as telas</Link>
      </p>
    </main>
  );
}
