"use client";

import Inicio from "../inicio";
import Protegido from "../protegido";

const ATALHOS = [
  { href: "/painel", nome: "Montar e disparar o treino", desc: "Blocos, modalidades, largada, pausar e encerrar" },
  { href: "/painel/telas", nome: "Telas da TV ao vivo", desc: "Veja o que está em cada tela sem sair da sala" },
  { href: "/tv", nome: "Abrir a TV", desc: "Tela cheia para projetar na televisão" },
  { href: "/tv/foco", nome: "Abrir o modo foco", desc: "Um exercício por vez, com cronômetro" },
];

export default function PaginaProfessor() {
  return (
    <Protegido nivel="qualquer">
      <Inicio
      papel="professor"
      titulo="Bom treino"
      sub="Tudo que você precisa durante a aula"
        atalhos={ATALHOS}
      />
    </Protegido>
  );
}
