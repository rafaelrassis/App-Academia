import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { obterBanco } from "../../../lib/servidor/banco.js";
import { contaAtual } from "../../../lib/servidor/sessao.js";
import { legalNoAr } from "../../../lib/servidor/legal.js";
import { abrirSite } from "../../../lib/servidor/site.js";
import { iniciais } from "../../sistema/papeis";
import { rotuloFormato } from "../../../lib/treino.js";
import Interesse from "./interesse";
import p from "./site.module.css";

const ler = cache(async (endereco) => abrirSite(obterBanco(), endereco, { previaDe: await contaAtual() }));

export async function generateMetadata({ params }) {
  const s = await ler((await params).endereco);
  if (!s) return { title: "Página não encontrada", robots: { index: false } };
  const descricao = s.frase || s.sobre.slice(0, 150) || `Conheça a ${s.nome}.`;
  return { title: s.nome, description: descricao, openGraph: { title: s.nome, description: descricao, locale: "pt_BR", type: "website" }, ...(!s.noAr && { robots: { index: false } }) };
}

// Spec 20. Aberta a todos quando está no ar.
export default async function Site({ params }) {
  const { endereco } = await params, s = await ler(endereco);
  if (!s && endereco.includes(".")) redirect("/sistema"); // domínio que não é de site: abre o sistema
  if (!s) notFound();
  const politica = await legalNoAr(obterBanco());
  const zap = s.whatsapp && `https://wa.me/${s.whatsapp}?text=${encodeURIComponent(`Olá! Vi o site da ${s.nome} e quero saber mais.`)}`;
  const mapa = s.onde && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.onde)}`;
  return (
    <div className={p.pg} style={{ "--cor": s.cor, "--sobre": s.sobreCor, "--letra": s.letra }}>
      {!s.noAr && <p className={p.previa} role="status">Prévia. Só a gestão vê esta página até você colocar no ar.</p>}
      <header className={s.capa ? `${p.capa} ${p.comFoto}` : p.capa}>
        {s.capa && <img className={p.foto} src={`/sistema/tv/imagem/${s.capa}`} alt="" />}
        <div className={p.dentro}>
          {s.logo ? <h1 className={p.comLogo}><img className={s.placa ? `${p.logo} ${p.placa}` : p.logo} src={`/sistema/tv/imagem/${s.logo}`} alt={s.nome} /></h1> : <h1>{s.nome}</h1>}
          {s.frase && <p className={p.frase}>{s.frase}</p>}
          <div className={p.botoes}>{zap && <a className={p.pri} href={zap}>Falar no WhatsApp</a>}{s.interesse && <a className={zap ? p.sec : p.pri} href="#quero">Quero treinar aqui</a>}{mapa && <a className={p.sec} href={mapa}>Como chegar</a>}</div>
        </div>
      </header>
      <main className={p.main}>
        {s.sobre && <section><h2>Sobre</h2>{s.sobre.split(/\n+/).map((t, i) => <p key={i}>{t}</p>)}</section>}
        {s.horario.length > 0 && <section><h2>Horário</h2><dl className={p.horas}>{s.horario.map(([dia, h]) => <div key={dia}><dt>{dia}</dt><dd>{h}</dd></div>)}</dl></section>}
        {s.treinos.length > 0 && (
          <section className={p.larga}>
            <h2>Treino de hoje</h2>
            {s.treinos.map((t) => (
              <div key={t.id}>
                <h3>{t.nome}</h3>
                <div className={p.blocos}>{t.blocos.map((b, i) => <div key={i}><h4>{b.nome}</h4><p className={p.mut}>{rotuloFormato(b)}{b.minutos ? `, ${b.minutos} min` : ""}</p><ul>{b.exercicios.filter((x) => x.nome.trim()).map((x, k) => <li key={k}>{x.nome}{x.prescricao && <b>{x.prescricao}</b>}</li>)}</ul></div>)}</div>
              </div>
            ))}
          </section>
        )}
        {s.professores.length > 0 && (
          <section className={p.larga}>
            <h2>Professores</h2>
            <ul className={p.gente}>{s.professores.map((c) => <li key={c.id}>{c.foto ? <img src={s.noAr ? `/s/foto/${c.foto.id}` : `/sistema/foto/${c.foto.id}`} alt="" /> : <span aria-hidden="true">{iniciais(c.nome)}</span>}<div><b>{c.nome}</b>{c.cref && <small>CREF {c.cref}</small>}</div></li>)}</ul>
          </section>
        )}
        {s.interesse && <Interesse endereco={s.endereco} academia={s.nome} noAr={s.noAr} politica={!!politica} />}
      </main>
      <footer className={p.pe}>
        <b>{s.nome}</b>
        {s.onde && <a href={mapa}>{s.onde}</a>}
        {s.instagram && <a href={`https://instagram.com/${s.instagram}`}>@{s.instagram}</a>}
        {politica && <a href="/privacidade">Privacidade</a>}
      </footer>
    </div>
  );
}
