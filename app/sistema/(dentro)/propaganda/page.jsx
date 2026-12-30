import Link from "next/link";
import { duracao, noCiclo, pertoDoFim, venceu } from "../../../../lib/anuncio.js";
import { noFuso } from "../../../../lib/horario.js";
import { hexDa } from "../../../../lib/aparencia.js";
import { listarAnuncios, ondeMais } from "../../../../lib/servidor/anuncios.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import { listarTVs } from "../../../../lib/servidor/tvs.js";
import Uso from "../tvs/uso";
import Anuncios from "./anuncios";
import Tempo from "./tempo";
import e from "../../sistema.module.css";

const dia = (d) => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

export default async function Propaganda() {
  const conta = await exigirGestao();
  const [todos, tvs] = await Promise.all([listarAnuncios(obterBanco(), conta), listarTVs(obterBanco(), conta)]);
  // ADS-25
  const unidades = conta.unidades.filter((u) => u.papel === "GESTAO" && u.id !== conta.academiaId).map(({ id, nome }) => ({ id, nome }));
  const mais = await ondeMais(obterBanco(), todos, unidades.map((u) => u.id));
  const hoje = noFuso(new Date(), conta.academia.fuso).data;
  const ciclo = noCiclo(todos, hoje);
  return (
    <>
      <div className={e.cab}>
        <h1>Propaganda</h1>
        <p>{ciclo.length ? `${ciclo.length} ${ciclo.length === 1 ? "anúncio ativo" : "anúncios ativos"}, ciclo de ${duracao(ciclo.reduce((n, a) => n + a.segundos, 0))}` : "Nenhum anúncio ativo. A TV mostra o nome da academia"}</p>
      </div>
      <div className={e.revisar}>
        <Anuncios hoje={hoje} unidades={unidades} aqui={conta.academia.nome} cor={hexDa(conta.academia.cor)} tvs={tvs.map((t) => ({ id: t.id, nome: t.nome }))} lista={todos.map((a) => ({ id: a.id, unidades: mais.get(a.grupo) ?? [], fim: pertoDoFim(a, hoje), titulo: a.titulo, texto: a.texto, menosTvs: a.menosTvs, link: a.link, anunciante: a.anunciante, video: !!a.video, segundos: a.segundos, ativo: a.ativo, imagem: a.imagem?.id ?? null, validade: a.validade ?? "", prazo: a.validade && (venceu(a, hoje) ? `Venceu em ${dia(a.validade)}` : `Até ${dia(a.validade)}`), vencido: venceu(a, hoje) }))} />
        <div className={e.pilha}>
        {tvs.length > 0 && (
          <section className={`${e.cx} ${e.pilha}`} style={{ gap: 14 }}>
            <h2>O que cada TV passa</h2>
            {tvs.map((t) => <Uso key={t.id} id={t.id} nome={t.nome} uso={t.uso} rotulo={t.nome} />)}
          </section>
        )}
        <section className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }}>
          <h2>Prévia do primeiro</h2>
          <div className={e.quadro}><iframe title="Prévia da TV" src={`/sistema/tv/previa?anuncio=1&v=${encodeURIComponent(JSON.stringify([ciclo[0]?.titulo, ciclo[0]?.texto, ciclo[0]?.imagem?.id, ciclo[0]?.link, conta.academia.cor]))}`} /></div>
          <p className={`${e.mut} ${e.peq}`}>Em uma TV com treino e propaganda, escolha Propaganda em um horário ou no conteúdo padrão da <Link href="/sistema/programacao">Programação</Link>, ou em Trocar conteúdo, na tela <Link href="/sistema/tvs">TVs</Link>.</p>
        </section>
        <Tempo inicial={conta.academia.treinoNaTela} />
        </div>
      </div>
    </>
  );
}
