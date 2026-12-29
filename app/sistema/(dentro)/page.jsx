import Link from "next/link";
import { exigirConta } from "../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../lib/servidor/banco.js";
import { contarPedidos, SO_GESTAO } from "../../../lib/servidor/contas.js";
import { listarTreinos } from "../../../lib/servidor/treinos.js";
import { listarTVs } from "../../../lib/servidor/tvs.js";
import { ondeEsta } from "../../../lib/servidor/envios.js";
import { hojeNasTVs } from "../../../lib/servidor/programacao.js";
import { faixa } from "../../../lib/horario.js";
import { estadoTreino } from "../../../lib/treino.js";
import { PAPEL } from "../papeis";
import e from "../sistema.module.css";

const FUSO = { timeZone: "America/Sao_Paulo" };

export default async function Inicio({ searchParams }) {
  const conta = await exigirConta();
  const { aviso } = await searchParams;
  const banco = obterBanco();
  const gestao = conta.papel === "GESTAO";
  const [pedidos, todos, onde, tvs, hoje] = await Promise.all([contarPedidos(banco, conta), listarTreinos(banco, conta), ondeEsta(banco, conta), listarTVs(banco, conta), hojeNasTVs(banco, conta)]);
  const treinos = todos.map((t) => ({ id: t.id, nome: t.nome.trim() || "Sem nome", estado: estadoTreino(t, onde.get(t.id)), meu: t.mudadoPorId === conta.id }));
  // INI-03, 08 e 10
  const deTreino = (estado, texto, so = () => true) => treinos.filter((t) => t.estado === estado && so(t)).slice(0, 3)
    .map((t) => ({ chave: t.id, titulo: t.nome, texto, href: `/sistema/treinos/${t.id}` }));
  const atencao = [
    ...(pedidos ? [{ chave: "pedidos", titulo: pedidos === 1 ? "1 pedido de acesso" : `${pedidos} pedidos de acesso`, texto: "Esperando a sua resposta", href: "/sistema/contas" }] : []),
    ...tvs.filter((t) => !t.conectada).map((t) => ({ chave: t.id, titulo: `TV ${t.nome}`, texto: "Sem conexão", href: "/sistema/tvs" })),
    ...deTreino("Mudanças não enviadas", "Mudanças não enviadas para a TV"),
    ...deTreino("Rascunho", "Rascunho seu, ainda não enviado", (t) => t.meu),
  ];
  const agora = new Date();
  const h = Number(agora.toLocaleString("en-US", { ...FUSO, hour: "numeric", hourCycle: "h23" }));
  return (
    <>
      {aviso === "gestao" && <p className={e.aviso} role="status">{SO_GESTAO}</p>}
      <div className={e.cab}>
        <h1>{h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"}, {conta.nome.split(" ")[0]}</h1>
        <p>{agora.toLocaleDateString("pt-BR", { ...FUSO, weekday: "long", day: "numeric", month: "long" })}<br />{PAPEL[conta.papel]}, {conta.academia.nome}</p>
      </div>
      <div className={e.pilha}>
        {hoje.length > 0 && (
          <section className={e.cx}>
            <h2>Hoje nas TVs</h2>
            {hoje.map((h) => (
              <div key={`${h.tv}-${h.ini}`} className={e.linha}>
                <div className={e.quem}><b>{h.nome}</b><span className={`${e.mut} ${e.peq}`}>{faixa(h)}, {h.tv}</span></div>
                {h.agora && <span className={e.ok}>Agora</span>}
              </div>
            ))}
          </section>
        )}
        <section className={e.cx}>
          <div className={e.entre} style={{ alignItems: "center", marginBottom: 8 }}>
            <h2>Treinos</h2>
            <Link className={e.pri} href="/sistema/treinos?novo=1">Novo treino</Link>
          </div>
          {treinos.slice(0, 5).map((t) => (
            <div key={t.id} className={e.linha}>
              <div className={e.quem}><b>{t.nome}</b><span className={`${e.mut} ${e.peq}`}>{t.estado}</span></div>
              <div className={e.lin}>
                <Link className={e.btn} href={`/sistema/treinos/${t.id}`} aria-label={`Abrir: ${t.nome}`}>Abrir</Link>
                <Link className={e.btn} href={`/sistema/treinos/${t.id}/revisar`} aria-label={`Enviar para a TV: ${t.nome}`}>Enviar para a TV</Link>
              </div>
            </div>
          ))}
          {!treinos.length && <p className={e.mut}>Nenhum treino ainda. Crie o primeiro.</p>}
          {treinos.length > 5 && <p style={{ marginTop: 8 }}><Link className={e.lk} href="/sistema/treinos">Ver todos os treinos</Link></p>}
        </section>
        <section className={e.cx}>
          <h2>Precisa de atenção</h2>
          {atencao.map((i) => (
            <div key={i.chave} className={e.linha}>
              <div className={e.quem}><b>{i.titulo}</b><span className={`${e.mut} ${e.peq}`}>{i.texto}</span></div>
              <Link className={e.btn} href={i.href} aria-label={`Ver: ${i.titulo}`}>Ver</Link>
            </div>
          ))}
          {!atencao.length && <p className={e.mut} style={{ marginTop: 8 }}>Tudo em ordem.</p>}
        </section>
        {gestao && (
          <section className={e.cx}>
            <h2>Gestão</h2>
            <div className={e.lin} style={{ marginTop: 12 }}>
              <Link className={e.btn} href="/sistema/programacao">Programação</Link>
              <Link className={e.btn} href="/sistema/contas">Contas</Link>
              <Link className={e.btn} href="/sistema/tvs">TVs</Link>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
