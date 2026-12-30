import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { exigirQuemEnvia } from "../../../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../../../lib/servidor/banco.js";
import { lerTreino, listarTreinos } from "../../../../../../lib/servidor/treinos.js";
import { chamarTVs } from "../../../../../../lib/servidor/aviso.js";
import { listarTVs } from "../../../../../../lib/servidor/tvs.js";
import { fusoDa } from "../../../../../../lib/servidor/noar.js";
import { noFuso } from "../../../../../../lib/horario.js";
import { limparBlocos, mesmoConteudo, problema } from "../../../../../../lib/treino.js";
import Atualiza from "../../../../atualiza";
import Revisar from "./revisar";

export default async function RevisarTreino({ params }) {
  const conta = await exigirQuemEnvia();
  const banco = obterBanco();
  const t = await lerTreino(banco, conta, (await params).id);
  if (!t) notFound();
  if (t.arquivadoEm) redirect(`/sistema/treinos/${t.id}`);
  if (problema({ nome: t.nome, blocos: limparBlocos(t.blocos) })) redirect(`/sistema/treinos/${t.id}?falta=1`);
  await chamarTVs(banco, conta);
  const tvs = (await listarTVs(banco, conta)).map((v) => ({
    id: v.id, nome: v.nome, uso: v.uso, som: v.som, conectada: v.conectada, conteudo: v.conteudo, mostra: !v.aula && v.treinoIds.includes(t.id), reveza: !v.aula && v.treinoIds.length > 1, aula: !!v.aula, depoisDaAula: !!v.aula && v.treinoIds.includes(t.id), ate: v.ate, comAds: v.comAds,
  }));
  const outros = (await listarTreinos(banco, conta)).filter((x) => x.envioAtual && x.id !== t.id).map((x) => ({ id: x.id, nome: x.envioAtual.nome }));
  const hoje = noFuso(new Date(), await fusoDa(banco, conta.academiaId));
  return (
    <>
      <Atualiza segundos={5} />
      <Revisar key={t.id} id={t.id} nome={t.nome} versao={t.versao} tvs={tvs} outros={outros} blocos={t.blocos.length} exercicios={limparBlocos(t.blocos).map((b) => ({ formato: b.formato, exercicios: b.exercicios.map(({ nome, eq }) => ({ nome, eq })) }))} tem={conta.academia.equipamentos} telasInicial={t.envioAtual?.duasTelas ? "duas" : t.envioAtual?.umBloco ? "um" : ""} porBloco={conta.academia.porBloco} mudou={!t.envioAtual || !mesmoConteudo(t, t.envioAtual)} hoje={hoje} gestao={conta.papel === "GESTAO"} endereco={(await headers()).get("host")} />
    </>
  );
}
