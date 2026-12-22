import Link from "next/link";
import Icone from "../icone";
import telas from "../../lib/telas.json";

export const metadata = { title: "Telas · Treino na TV" };

const grupos = [
  { nome: "Nova jornada", arquivos: ["App.html", "JornadaNova.html", "MenuOpcoes.html"] },
  { nome: "Telas da TV", arquivos: ["Main.html", "Foco.html", "Largada.html", "Rodando.html", "Parear.html"] },
  { nome: "Painel do professor", arquivos: ["Painel.html", "Blocos.html", "Programacao.html", "TelasTVs.html"] },
  { nome: "Produto", arquivos: ["Jornada.html", "Offline.html"] },
];

const LARGURA = 560;

function Cartao({ tela }) {
  const escala = LARGURA / tela.w;
  const altura = Math.round(tela.h * escala);
  return (
    <a className="tela-card" href={`/telas/${tela.arquivo}`} target="_blank" rel="noreferrer">
      <div className="tela-moldura" style={{ height: altura }}>
        <iframe
          src={`/telas/${tela.arquivo}`}
          title={tela.titulo}
          loading="lazy"
          tabIndex={-1}
          style={{
            width: tela.w,
            height: tela.h,
            transform: `scale(${escala})`,
            transformOrigin: "top left",
          }}
        />
      </div>
      <div className="tela-pe">
        <b>{tela.titulo}</b>
        <span>
          {tela.w} × {tela.h}
          {tela.fluida ? " · página fluida" : ""}
        </span>
      </div>
    </a>
  );
}

export default function Telas() {
  return (
    <main className="home" style={{ maxWidth: 1280 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div className="side-logo" style={{ width: 44, height: 44 }}>
          <Icone size={24} />
        </div>
        <h1 className="cond" style={{ margin: 0, fontSize: 38, fontWeight: 700 }}>
          Telas do produto
        </h1>
      </div>
      <p style={{ color: "#8a8f98", fontSize: 17, lineHeight: 1.6, marginTop: 16 }}>
        Desenhos de referência. Clique para abrir em tamanho real.{" "}
        <Link href="/" style={{ color: "#ff5c1a" }}>
          Voltar ao protótipo navegável
        </Link>
        .
      </p>

      {grupos.map((g) => (
        <section key={g.nome} style={{ marginTop: 44 }}>
          <h2 className="cond" style={{ fontSize: 24, fontWeight: 700, color: "#8a8f98", letterSpacing: "0.06em", margin: "0 0 18px" }}>
            {g.nome}
          </h2>
          <div className="telas-grid">
            {g.arquivos
              .map((a) => telas.find((t) => t.arquivo === a))
              .filter(Boolean)
              .map((t) => (
                <Cartao key={t.arquivo} tela={t} />
              ))}
          </div>
        </section>
      ))}
    </main>
  );
}
