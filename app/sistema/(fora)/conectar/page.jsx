import Link from "next/link";
import e from "../../sistema.module.css";

export default function Conectar() {
  return (
    <>
      <div><h1>Conectar esta TV</h1><p className={e.mut}>A conexão da TV ainda está em construção.</p></div>
      <Link className={e.lk} href="/sistema/entrar">Voltar para entrar</Link>
    </>
  );
}
