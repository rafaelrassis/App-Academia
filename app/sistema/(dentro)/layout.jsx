import Link from "next/link";
import { exigirConta } from "../../../lib/servidor/sessao.js";
import Marca from "../marca";
import { obterBanco } from "../../../lib/servidor/banco.js";
import { listarAulas } from "../../../lib/servidor/aulas.js";
import Menu from "./menu";
import Faixa from "./aulas/faixa";
import { iniciais, PAPEL } from "../papeis";
import e from "../sistema.module.css";

export default async function Dentro({ children }) {
  const conta = await exigirConta();
  const minhas = (await listarAulas(obterBanco(), conta)).filter((a) => a.minha);
  return (
    <>
      <header className={e.topo}>
        <Menu nome={conta.nome} papel={PAPEL[conta.papel]} gestao={conta.papel === "GESTAO"} equipe={conta.equipe} />
        <Link href="/sistema" className={e.marca} aria-label="Treino na TV, início"><Marca /></Link>
        <Link href="/sistema/conta" className={e.ini} aria-label="Minha conta">{iniciais(conta.nome)}</Link>
        <Faixa inicial={minhas} agora={Date.now()} />
      </header>
      <main className={e.main}>{children}</main>
    </>
  );
}
