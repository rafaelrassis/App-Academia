import { lerAcesso } from "../../../lib/servidor/area.js";
import { obterBanco } from "../../../lib/servidor/banco.js";
import { legalNoAr } from "../../../lib/servidor/legal.js";
import Formulario from "../formulario";
import a from "../../t/[codigo]/aluno.module.css";

export const metadata = { title: "Criar senha", robots: { index: false }, referrer: "no-referrer" };

// ARE-01
export default async function Acesso({ searchParams }) {
  const { codigo } = await searchParams, r = typeof codigo === "string" ? await lerAcesso(obterBanco(), codigo) : null;
  return (
    <main className={a.pg} style={{ "--acc": "#ff5c1a" }}>
      {r
        ? <><p className={a.mut}>{r.academia}</p><h1>Oi, {r.nome}. {r.email ? "Crie outra senha" : "Crie seu login"}</h1><Formulario codigo={codigo} email={r.email} aceite={!!(await legalNoAr(obterBanco()))} /><p className={a.mut}>Com ele você vê ficha, histórico de treinos e mensalidades. A equipe da academia vê suas cargas e os dias em que treinou. Medidas do corpo só são guardadas se você autorizar.</p></>
        : <><h1>Este link não vale mais</h1><p className={a.mut}>Ele tem prazo e vale uma vez. Peça outro.</p><a className={a.pri} href="/aluno/entrar">Já tenho senha</a></>}
    </main>
  );
}
