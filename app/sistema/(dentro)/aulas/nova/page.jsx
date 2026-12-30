import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { exigirQuemEnvia } from "../../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../../lib/servidor/banco.js";
import { lerTreino } from "../../../../../lib/servidor/treinos.js";
import { chamarTVs } from "../../../../../lib/servidor/aviso.js";
import { listarTVs } from "../../../../../lib/servidor/tvs.js";
import { tvsParaAula } from "../../../../../lib/servidor/aulas.js";
import { limparBlocos, mesmoConteudo, problema, resumoBloco } from "../../../../../lib/treino.js";
import Atualiza from "../../../atualiza";
import Nova from "./nova";
import e from "../../../sistema.module.css";

export default async function NovaAula({ searchParams }) {
  const conta = await exigirQuemEnvia();
  const banco = obterBanco();
  const q = await searchParams, t = await lerTreino(banco, conta, q.treino);
  if (!t) notFound();
  if (t.arquivadoEm) redirect(`/sistema/treinos/${t.id}`);
  const blocos = limparBlocos(t.blocos);
  if (problema({ nome: t.nome, blocos })) redirect(`/sistema/treinos/${t.id}?falta=1`);
  await chamarTVs(banco, conta);
  const lista = await listarTVs(banco, conta);
  const mudou = !t.envioAtual || !mesmoConteudo(t, t.envioAtual);
  return (
    <>
      <Atualiza segundos={5} />
      <p><Link className={e.lk} href={`/sistema/treinos/${t.id}`}>Ver ou editar o treino</Link></p>
      <div className={e.cab}><h1>Iniciar aula</h1><p>{t.nome.trim()}</p></div>
      <Nova
        key={t.id} treino={t.id} so={blocos.some((b) => b.id === q.bloco) ? q.bloco : ""} versao={t.versao} gestao={conta.papel === "GESTAO"} endereco={(await headers()).get("host")}
        tvs={await tvsParaAula(banco, conta, lista, t.id)}
        enviar={mudou ? (t.envioAtual ? "mudancas" : "primeiro") : null}
        mostram={mudou ? lista.filter((v) => !v.aula && v.treinoIds.includes(t.id)).map((v) => v.nome) : []}
        blocos={blocos.map((b) => ({ id: b.id, nome: b.nome, resumo: resumoBloco(b) }))}
      />
    </>
  );
}
