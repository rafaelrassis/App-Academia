import { obterBanco } from "../../../lib/servidor/banco.js";
import { fichaDoAluno } from "../../../lib/servidor/alunos.js";
import Treino from "../../t/[codigo]/treino";
import a from "../../t/[codigo]/aluno.module.css";

export const metadata = { title: "Minha ficha de treino", robots: { index: false }, referrer: "no-referrer" };

// ALN-04. Aberta, sem conta.
export default async function Ficha({ params }) {
  const r = await fichaDoAluno(obterBanco(), (await params).codigo);
  return (
    <main className={a.pg} style={{ "--acc": r?.cor ?? "#ff5c1a" }}>
      {r?.treinos.length
        ? <Treino academia={`${r.academia}, ficha de ${r.nome}`} treinos={r.treinos} rodape="As marcas ficam só neste celular. Seu professor pode mudar a ficha: abra de novo para ver a mais nova." limpar />
        : <><h1>{r ? "Sua ficha ainda está vazia" : "Este link não vale mais"}</h1><p className={a.mut}>{r ? "Quando o professor puser um treino, ele aparece aqui." : "Peça outro para o seu professor."}</p></>}
    </main>
  );
}
