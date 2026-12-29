import { obterBanco } from "../../../lib/servidor/banco.js";
import { treinoNoCelular } from "../../../lib/servidor/tvs.js";
import Treino from "./treino";
import a from "./aluno.module.css";

export const metadata = { title: "Treino de hoje", robots: { index: false }, referrer: "no-referrer" };

// ALU-02 a 05. Aberta, sem conta: só o treino, sem nome de professor nem de aluno.
export default async function NoCelular({ params }) {
  const r = await treinoNoCelular(obterBanco(), (await params).codigo);
  return (
    <main className={a.pg} style={{ "--acc": r?.cor ?? "#ff5c1a" }}>
      {r?.treinos.length
        ? <Treino academia={r.academia} treinos={r.treinos} />
        : <><h1>{r ? "Nenhum treino nesta TV agora" : "Este endereço não vale mais"}</h1><p className={a.mut}>{r ? "Quando a TV mostrar um treino, abra de novo pelo QR code." : "Aponte a câmera para o QR code da TV."}</p></>}
    </main>
  );
}
