import Link from "next/link";
import { exigirConta } from "../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { lerMes } from "../../../../lib/servidor/calendario.js";
import { fusoDa } from "../../../../lib/servidor/noar.js";
import { listarTreinos } from "../../../../lib/servidor/treinos.js";
import { noFuso } from "../../../../lib/horario.js";
import { soEdita } from "../../../../lib/servidor/permissao.js";
import Mes from "./mes";
import e from "../../sistema.module.css";

const outro = (mes, n) => { const [a, m] = mes.split("-").map(Number); return new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7); };
const nome = (mes) => new Date(`${mes}-01T00:00:00Z`).toLocaleDateString("pt-BR", { timeZone: "UTC", month: "long", year: "numeric" });

export default async function Calendario({ searchParams }) {
  const conta = await exigirConta();
  const banco = obterBanco();
  const hoje = noFuso(new Date(), await fusoDa(banco, conta.academiaId)).data;
  const { mes: q, feriado } = await searchParams;
  const mes = /^20\d\d-(0[1-9]|1[0-2])$/.test(q) ? q : hoje.slice(0, 7);
  const [dias, treinos] = await Promise.all([lerMes(banco, conta, mes), listarTreinos(banco, conta)]);
  const vai = (n) => `/sistema/calendario?mes=${outro(mes, n)}`;
  return (
    <>
      <div className={e.cab}><h1>Calendário</h1><p>O treino de cada dia da academia</p></div>
      <nav className={e.meses} aria-label="Mês">
        <Link className={e.btn} href={vai(-1)} scroll={false} aria-label={`Mês anterior, ${nome(outro(mes, -1))}`}>Anterior</Link>
        <h2 aria-live="polite">{nome(mes)}</h2>
        <Link className={e.btn} href={vai(1)} scroll={false} aria-label={`Próximo mês, ${nome(outro(mes, 1))}`}>Próximo</Link>
      </nav>
      <Mes key={mes} dias={dias} marcar={dias.some((d) => d.data === feriado && d.nacional && !d.feriado && d.data >= hoje) ? feriado : null} hoje={hoje} envia={!soEdita(conta)} gestao={conta.papel === "GESTAO"} treinos={treinos.map((t) => ({ id: t.id, nome: t.nome.trim() || "Sem nome" }))} />
    </>
  );
}
