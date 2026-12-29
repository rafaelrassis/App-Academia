import Link from "next/link";
import { exigirConta } from "../../../lib/servidor/sessao.js";
import Marca from "../marca";
import Menu from "./menu";
import { iniciais, PAPEL } from "../papeis";
import e from "../sistema.module.css";

export default async function Dentro({ children }) {
  const conta = await exigirConta();
  return (
    <>
      <header className={e.topo}>
        <Menu nome={conta.nome} papel={PAPEL[conta.papel]} gestao={conta.papel === "GESTAO"} />
        <Link href="/sistema" className={e.marca} aria-label="Treino na TV, início"><Marca /></Link>
        <Link href="/sistema/conta" className={e.ini} aria-label="Minha conta">{iniciais(conta.nome)}</Link>
      </header>
      <main className={e.main}>{children}</main>
    </>
  );
}
