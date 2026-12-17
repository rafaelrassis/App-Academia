"use client";

import Protegido from "../protegido";
import Inicio from "../inicio";

const ATALHOS = [
  { href: "/painel/programacao", nome: "Programação por horário", desc: "O que cada TV exibe em cada faixa da semana" },
  { href: "/painel/propaganda", nome: "Propaganda", desc: "Peças, playlist, duração e ordem" },
  { href: "/painel/importar", nome: "Importar treino de PDF", desc: "O treino que a matriz enviou vira treino do app" },
  { href: "/painel/layout", nome: "Layout das telas", desc: "Fundo, cores, posições e layouts salvos" },
  { href: "/painel/telas", nome: "Telas da TV ao vivo", desc: "Conferência do que está no ar" },
  { href: "/painel", nome: "Painel do professor", desc: "A tela usada durante a aula" },
];

export default function PaginaGerenciamento() {
  return (
    <Protegido>
      <Inicio
        papel="gestao"
        titulo="Gerenciamento"
        sub="Configuração da academia e das telas"
        atalhos={ATALHOS}
      />
    </Protegido>
  );
}
