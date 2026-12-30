import Link from "next/link";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { listarTVs } from "../../../../lib/servidor/tvs.js";
import { listarTreinos } from "../../../../lib/servidor/treinos.js";
import { conteudoDe, lerGrade } from "../../../../lib/servidor/programacao.js";
import { dataCurta, DIAS, doDia, faixa } from "../../../../lib/horario.js";
import { juntar } from "../../../../lib/treino.js";
import { soAds } from "../../../../lib/anuncio.js";
import Juntos from "../tvs/juntos";
import Uso from "../tvs/uso";
import Atualiza from "../../atualiza";
import { Acoes, CopiarTV, Horario, Padrao, Remover, Tempo } from "./partes";
import e from "../../sistema.module.css";

const parte = (min) => `${(min / 1440) * 100}%`;

export default async function Programacao({ searchParams }) {
  const conta = await exigirGestao();
  const banco = obterBanco();
  const q = await searchParams;
  const [tvs, todos] = await Promise.all([listarTVs(banco, conta), listarTreinos(banco, conta)]);
  const cab = <div className={e.cab}><h1>Programação</h1><p>O que cada TV mostra sozinha, toda semana</p></div>;
  const tv = tvs.find((t) => t.id === q.tv) ?? tvs[0];
  const g = tv && await lerGrade(banco, conta, tv.id);
  if (!g) return <>{cab}<section className={`${e.cx} ${e.pilha}`}><p className={e.mut}>Para programar, conecte uma TV primeiro.</p><Link className={e.pri} style={{ justifySelf: "start" }} href="/sistema/tvs">Ir para TVs</Link></section></>;

  const treinos = todos.filter((t) => t.envioAtual).map((t) => ({ id: t.id, nome: t.envioAtual.nome }));
  const nomeDe = (id) => treinos.find((x) => x.id === id)?.nome;
  const nome = (h) => { const t = juntar([h.treinoId, ...h.mais].map(nomeDe).filter(Boolean)); return t ? `${t}${h.propaganda ? ", com propaganda" : ""}` : h.propaganda ? "Propaganda" : "Tela da academia"; };
  const padrao = conteudoDe({ propaganda: g.tv.padraoPropaganda, treinoId: g.tv.padraoTreinoId, mais: g.tv.padraoMais });
  const dia = /^[0-6]$/.test(q.dia) ? Number(q.dia) : g.hoje.dia;
  const eHoje = dia === g.hoje.dia;
  const horarios = g.semana.filter((h) => h.dia === dia);
  const linha = eHoje ? doDia([...g.semana, ...g.datas], g.hoje) : horarios;
  const vai = (t, d) => `/sistema/programacao?tv=${t}&dia=${d}`;
  return (
    <>
      <Atualiza segundos={30} />
      {cab}
      <div className={e.pilha}>
        {tvs.length > 1 && (
          <nav className={e.abas} aria-label="TV">
            {tvs.map((t) => <Link key={t.id} className={e.aba} scroll={false} href={vai(t.id, dia)} aria-current={t.id === tv.id ? "page" : undefined}>{t.nome}</Link>)}
          </nav>
        )}
        <p>{tv.nome} agora: <b>{tv.conteudo}</b> <span className={e.mut}>({tv.motivo})</span></p>
        <section className={e.cx}><Uso key={tv.id} id={tv.id} nome={tv.nome} uso={tv.uso} /></section>
        {soAds(tv) ? <p className={e.mut}>Os horários desta TV ficam guardados e voltam a valer quando ela passar treino.</p> : <>
        <nav className={e.abas} aria-label="Dia da semana">
          {DIAS.map((d, i) => <Link key={d} className={e.aba} scroll={false} href={vai(tv.id, i)} aria-current={i === dia ? "page" : undefined}>{d}</Link>)}
        </nav>
        <section className={e.cx}>
          <h2 style={{ marginBottom: 12 }}>{DIAS[dia]}{eHoje ? ", hoje" : ""}</h2>
          <div aria-hidden="true" style={{ marginBottom: 16 }}>
            <div className={e.tempo}>
              {linha.map((h) => <span key={`${h.id}-${h.ini}`} className={eHoje && h.ini <= g.hoje.min && g.hoje.min < h.fim ? e.vale : undefined} style={{ left: parte(h.ini), width: parte(h.fim - h.ini) }}>{nome(h)}</span>)}
              {eHoje && <i style={{ left: parte(g.hoje.min) }} />}
            </div>
            <div className={e.horas}>{[0, 6, 12, 18, 24].map((h) => <span key={h}>{h}h</span>)}</div>
          </div>
          {horarios.map((h) => <Horario key={`${h.id}-${h.ini}-${h.fim}-${conteudoDe(h)}`} h={{ ...h, conteudo: conteudoDe(h) }} treinos={treinos} semAds={tv.uso === "treino"} agora={eHoje && h.id === g.valendo} />)}
          {!horarios.length && <p className={e.mut} style={{ marginBottom: 16 }}>Sem horários neste dia. A TV mostra o conteúdo padrão.</p>}
          <Acoes key={`${tv.id}-${dia}`} tv={tv.id} dia={dia} nomeDia={DIAS[dia]} copiavel={horarios.length > 0} />
          {!treinos.length && <p className={`${e.mut} ${e.peq}`} style={{ marginTop: 12 }}>Os treinos aparecem aqui depois do primeiro envio para a TV.</p>}
        </section>
        <section className={e.cx}>
          <h2>Em uma data só</h2>
          {g.datas.map((h) => (
            <div key={h.id} className={e.linha}>
              <div className={e.quem}><b>{nome(h)}</b><span className={`${e.mut} ${e.peq}`}>{dataCurta(h.data)}, {faixa(h)}</span></div>
              <Remover id={h.id} rotulo={`${nome(h)}, ${dataCurta(h.data)}`} />
            </div>
          ))}
          <p className={`${e.mut} ${e.peq}`} style={{ marginTop: 8 }}>Para feriado ou aula especial: abra o treino, toque em Enviar para a TV e escolha Agendar um horário. Nesse período, ele vale no lugar da semana.</p>
        </section>
        <section className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }}>
          <h2>Conteúdo padrão</h2>
          <Padrao key={`${tv.id}-${padrao}`} tv={tv.id} atual={padrao} treinos={treinos} semAds={tv.uso === "treino"} />
        </section>
        {treinos.length > 1 && (
          <section className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }}>
            <h2>Vários treinos na mesma TV</h2>
            <p className={`${e.mut} ${e.peq}`}>Vale nas TVs em que você marcar "Revezar com outros treinos".</p>
            <Juntos key={tv.id} id={tv.id} nome={tv.nome} juntos={tv.juntos} />
            <Tempo inicial={conta.academia.rodizio} />
          </section>
        )}
        {tvs.length > 1 && g.semana.length > 0 && (
          <section className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }}>
            <h2>Usar em outra TV</h2>
            <p className={`${e.mut} ${e.peq}`}>Copia a semana inteira e o conteúdo padrão de {tv.nome}.</p>
            <CopiarTV key={tv.id} tv={tv.id} nome={tv.nome} outras={tvs.filter((t) => t.id !== tv.id).map((t) => ({ id: t.id, nome: t.nome }))} />
          </section>
        )}
        </>}
      </div>
    </>
  );
}
