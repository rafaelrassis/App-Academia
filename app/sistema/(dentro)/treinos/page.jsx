import Link from "next/link";
import { exigirConta } from "../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { listarTreinos } from "../../../../lib/servidor/treinos.js";
import { ondeEsta } from "../../../../lib/servidor/envios.js";
import { estadoTreino } from "../../../../lib/treino.js";
import { quandoMudou } from "./quando";
import Lista from "./lista";
import Novo from "./novo";
import e from "../../sistema.module.css";

export default async function Treinos({ searchParams }) {
  const conta = await exigirConta();
  const { aviso, novo } = await searchParams;
  const banco = obterBanco();
  const [todos, onde] = await Promise.all([listarTreinos(banco, conta), ondeEsta(banco, conta)]);
  const treinos = todos.map((t) => ({
    id: t.id, nome: t.nome.trim() || "Sem nome", modalidade: t.modalidade, blocos: t.blocos.length, mudou: quandoMudou(t.mudadoPor.nome, t.mudadoEm),
    estado: estadoTreino(t, onde.get(t.id)),
  }));
  const modalidades = [...new Set(treinos.map((t) => t.modalidade))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  return (
    <>
      {aviso === "arquivado" && <p className={e.aviso} role="status">Treino arquivado. Ele fica em Arquivados.</p>}
      <div className={`${e.cab} ${e.entre}`}>
        <div><h1>Treinos</h1><p>Monte e ajuste os treinos da academia</p></div>
        <Novo treinos={treinos} modalidades={modalidades} abrir={novo === "1"} />
      </div>
      <Lista treinos={treinos} modalidades={modalidades} />
      <p style={{ marginTop: 16 }}><Link className={e.lk} href="/sistema/treinos/arquivados">Arquivados</Link></p>
    </>
  );
}
