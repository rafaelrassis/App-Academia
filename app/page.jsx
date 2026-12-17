import Link from "next/link";
import Icone from "./icone";

const telas = [
  { href: "/tv", titulo: "TV · Treino do dia", desc: "Mural com os treinos A, B e C. Abra em tela cheia na TV da academia." },
  { href: "/tv/foco", titulo: "TV · Modo foco", desc: "Um exercício por vez, com cronômetro de descanso." },
  { href: "/painel", titulo: "Painel do professor", desc: "Monta o treino e envia para as telas." },
  { href: "/painel/programacao", titulo: "Programação por horário", desc: "O que cada TV exibe em cada faixa da semana." },
  { href: "/telas", titulo: "Telas do produto", desc: "Todos os desenhos de referência, inclusive os que ainda não viraram código." },
];

export default function Home() {
  return (
    <main className="home">
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div className="side-logo" style={{ width: 44, height: 44 }}>
          <Icone size={24} />
        </div>
        <h1 className="cond" style={{ margin: 0, fontSize: 38, fontWeight: 700 }}>
          Treino na TV
        </h1>
      </div>
      <p style={{ color: "#8a8f98", fontSize: 17, lineHeight: 1.6, marginTop: 16 }}>
        Protótipo navegável. O professor monta o treino no painel e publica nas telas da academia.
      </p>
      <div className="home-grid">
        {telas.map((t) => (
          <Link key={t.href} href={t.href} className="home-card">
            <b>{t.titulo}</b>
            <span>{t.desc}</span>
          </Link>
        ))}
      </div>
    </main>
  );
}
