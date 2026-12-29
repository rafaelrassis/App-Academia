import Link from "next/link";
import Icone from "../icone";

export default function Nav({ atual }) {
  const grupos = [
    { nome: null, itens: [{ href: "/painel", nome: "Treinos" }] },
    {
      nome: "Gerenciamento",
      itens: [
        { href: "/painel/programacao", nome: "Programação por horário" },
        { href: "/painel/propaganda", nome: "Propaganda" },
        { href: "/painel/importar", nome: "Importar PDF" },
        { href: "/painel/layout", nome: "Layout das telas" },
      ],
    },
    { nome: null, itens: [{ href: "/tv", nome: "Telas e TVs" }] },
  ];

  return (
    <nav className="side">
      <Link href="/prototipo" className="side-brand" style={{ textDecoration: "none" }}>
        <span className="side-logo">
          <Icone size={20} />
        </span>
        <span className="cond" style={{ fontSize: 22, fontWeight: 700, letterSpacing: "0.04em" }}>
          Treino na TV
        </span>
      </Link>
      {grupos.map((g, gi) => (
        <div key={g.nome || gi} className={g.nome ? "nav-grupo" : undefined}>
          {g.nome && <div className="nav-k">{g.nome}</div>}
          {g.itens.map((i) => (
            <Link key={i.href} href={i.href} className={"nav" + (i.href === atual ? " on" : "")}>
              {i.nome}
            </Link>
          ))}
        </div>
      ))}
      <div className="side-tvs">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#58d68d" }} />
          <span style={{ fontSize: 14, fontWeight: 600, color: "#c9cdd3" }}>2 TVs online</span>
        </div>
        <div style={{ fontSize: 13, color: "#8a8f98", marginTop: 6, lineHeight: 1.5 }}>
          Sala de musculação e área funcional
        </div>
      </div>
    </nav>
  );
}
