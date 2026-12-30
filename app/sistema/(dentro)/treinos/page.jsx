import Link from "next/link";
import { exigirConta } from "../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { listarTreinos } from "../../../../lib/servidor/treinos.js";
import { ondeEsta } from "../../../../lib/servidor/envios.js";
import { contarParaConferir } from "../../../../lib/servidor/meses.js";
import { casaDa } from "../../../../lib/servidor/noar.js";
import { dataCurta, noFuso } from "../../../../lib/horario.js";
import { estadoTreino } from "../../../../lib/treino.js";
import { quandoMudou } from "./quando";
import { soEdita } from "../../../../lib/servidor/permissao.js";
import Lista from "./lista";
import Novo from "./novo";
import e from "../../sistema.module.css";

export default async function Treinos({ searchParams }) {
  const conta = await exigirConta();
  const { aviso, novo } = await searchParams;
  const banco = obterBanco();
  const [falta, todos, onde, casa] = await Promise.all([contarParaConferir(banco, conta), listarTreinos(banco, conta), ondeEsta(banco, conta), casaDa(banco, conta.academiaId)]);
  const hoje = noFuso(new Date(), casa.fuso).data;
  // PDF-17: o próximo dia do treino, ou o último que já passou.
  const doDia = (dias) => { const p = dias.find((d) => d.data >= hoje) ?? dias.at(-1); return p ? { data: p.data, dia: `${p.data === hoje ? "Hoje" : dataCurta(p.data)}${dias.length > 1 ? `, ${dias.length} dias` : ""}`, passou: p.data < hoje } : {}; };
  const treinos = todos.map((t) => ({
    id: t.id, nome: t.nome.trim() || "Sem nome", modalidade: t.modalidade, blocos: t.blocos.length, mudou: quandoMudou(t.mudadoPor.nome, t.mudadoEm),
    estado: estadoTreino(t, onde.get(t.id)), ...doDia(t.dias),
  }));
  const modalidades = [...new Set(treinos.map((t) => t.modalidade))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  return (
    <>
      {aviso === "arquivado" && <p className={e.aviso} role="status">Treino arquivado. Ele fica em Arquivados.</p>}
      <div className={`${e.cab} ${e.entre}`}>
        <div><h1>Treinos</h1><p>Monte e ajuste os treinos da academia</p></div>
        <div className={e.lin}><Link className={e.btn} href="/sistema/treinos/importar">Importar meses</Link><Novo hoje={hoje} treinos={treinos} modalidades={modalidades} abrir={novo === "1"} /></div>
      </div>
      {falta > 0 && (
        <section className={`${e.conflito} ${e.entre}`} style={{ marginBottom: 16 }}>
          <div className={e.quem}><b>{falta === 1 ? "1 treino importado para conferir" : `${falta} treinos importados para conferir`}</b></div>
          <Link className={e.btn} href="/sistema/treinos/conferir">Conferir em sequência</Link>
        </section>
      )}
      <Lista envia={!soEdita(conta)} treinos={treinos} modalidades={modalidades} />
      <p style={{ marginTop: 16 }}><Link className={e.lk} href="/sistema/treinos/arquivados">Arquivados</Link>{conta.papel === "GESTAO" && <>{" "}<a className={e.lk} style={{ marginLeft: 20 }} href="/sistema/treinos/copia" download>Baixar cópia em Excel</a></>}</p>
    </>
  );
}
