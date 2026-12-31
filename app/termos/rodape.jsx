import { connection } from "next/server";
import { obterBanco } from "../../lib/servidor/banco.js";
import { legalNoAr } from "../../lib/servidor/legal.js";
import t from "./termos.module.css";

// LEG-03
export default async function Rodape({ children }) {
  await connection(); // na hora do pedido: o build não tem banco
  const noAr = await legalNoAr(obterBanco());
  return noAr || children ? <footer className={t.rodape}>{noAr && <><a href="/termos">Termos de uso</a><a href="/privacidade">Privacidade</a></>}{children}</footer> : null;
}
