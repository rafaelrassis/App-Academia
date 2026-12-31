import Link from "next/link";
import { exigirConta } from "../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../lib/servidor/banco.js";
import { contarPedidos, SO_GESTAO } from "../../../lib/servidor/contas.js";
import { listarTreinos } from "../../../lib/servidor/treinos.js";
import { chamarTVs } from "../../../lib/servidor/aviso.js";
import { listarTVs } from "../../../lib/servidor/tvs.js";
import { ondeEsta } from "../../../lib/servidor/envios.js";
import { hojeNasTVs } from "../../../lib/servidor/programacao.js";
import { proximoDia, treinosDoDia } from "../../../lib/servidor/meses.js";
import { feriadoPerto } from "../../../lib/servidor/calendario.js";
import { contarDocumentos } from "../../../lib/servidor/documentos.js";
import { novidadeDeIndicacao } from "../../../lib/servidor/indicacao.js";
import { aVencer, avisoDeTeste, contarAtrasadas, contarAVencer, testesNoFim } from "../../../lib/servidor/cobranca.js";
import { contarPedidosDeTeste } from "../../../lib/servidor/vendas.js";
import { contarAlunosAtrasados, contarAlunosAVencer } from "../../../lib/servidor/mensalidades.js";
import { listarDominios } from "../../../lib/servidor/site.js";
import { recadoAgora } from "../../../lib/servidor/recado.js";
import { lerBackups } from "../../../lib/servidor/backup.js";
import { lerErros } from "../../../lib/servidor/erros.js";
import { listarAulas } from "../../../lib/servidor/aulas.js";
import { listarAnuncios } from "../../../lib/servidor/anuncios.js";
import { contarInteressados } from "../../../lib/servidor/interessados.js";
import { pertoDoFim, soAds } from "../../../lib/anuncio.js";
import { juntar } from "../../../lib/treino.js";
import { casaDa } from "../../../lib/servidor/noar.js";
import { dataBR, fimDoTeste, reais } from "../../../lib/cobranca.js";
import { aberta, dataCurta, faixa, noFuso } from "../../../lib/horario.js";
import { contarMudancas, estadoTreino, paraConferir } from "../../../lib/treino.js";
import { papelDe } from "../papeis";
import { NAO_ENVIA, soEdita } from "../../../lib/servidor/permissao.js";
import Quadro from "../quadro";
import Recado from "./tvs/recado";
import e from "../sistema.module.css";

const FUSO = { timeZone: "America/Sao_Paulo" };

export default async function Inicio({ searchParams }) {
  const conta = await exigirConta();
  const { aviso } = await searchParams;
  const banco = obterBanco();
  await chamarTVs(banco, conta);
  const gestao = conta.papel === "GESTAO", envia = !soEdita(conta);
  const [pedidos, todos, onde, tvs, hoje, aulas, casa] = await Promise.all([contarPedidos(banco, conta), listarTreinos(banco, conta), ondeEsta(banco, conta), listarTVs(banco, conta), hojeNasTVs(banco, conta), listarAulas(banco, conta), casaDa(banco, conta.academiaId)]);
  // PDF-17
  const dataDeHoje = noFuso(new Date(), casa.fuso).data;
  const [dominios, devendo, interessados, anuncios, atrasadas, feriado, novos, doDia, proximo] = await Promise.all([listarDominios(banco, conta), contarAlunosAtrasados(banco, conta, dataDeHoje), contarInteressados(banco, conta), gestao ? listarAnuncios(banco, conta) : [], contarAtrasadas(banco, conta, dataDeHoje), feriadoPerto(banco, conta, dataDeHoje), contarDocumentos(banco, conta), treinosDoDia(banco, conta, dataDeHoje), proximoDia(banco, conta, dataDeHoje)]);
  const [semBackup, falhas] = conta.equipe ? [(await lerBackups(banco, conta)).atrasado, (await lerErros(banco, conta)).length] : [false, 0];
  const [{ guardados, ganhou }, vence, vencem, vencendo, pedidosDeTeste, enviou, teste, testes] = await Promise.all([novidadeDeIndicacao(banco, conta), aVencer(banco, conta, dataDeHoje), contarAVencer(banco, conta, dataDeHoje), contarAlunosAVencer(banco, conta, dataDeHoje), contarPedidosDeTeste(banco, conta), gestao ? banco.envio.findFirst({ where: { treino: { academiaId: conta.academiaId } }, select: { id: true } }) : true, avisoDeTeste(banco, conta, dataDeHoje), testesNoFim(banco, conta)]);
  const amanha = proximo && Date.parse(proximo.data) - Date.parse(dataDeHoje) === 86_400_000;
  const funcionando = aberta(casa.funcionamento, noFuso(new Date(), casa.fuso));
  // INI-01 e 09
  const [aula, ...outras] = aulas;
  const prox = !aula && hoje[0];
  // INI-01: a TV da aula, o treino que vem a seguir ou o que a primeira TV mostra.
  const seu = !aula && !prox && doDia[0];
  const restoDoDia = doDia.filter((t) => t.id !== seu?.id && !hoje.some((h) => h.treinoId === t.id || h.mais.includes(t.id)));
  const naAula = aula && tvs.find((t) => t.aula === aula.id);
  const vitrine = tvs.find((t) => !soAds(t)) ?? tvs[0];
  const previa = naAula ? `tv=${naAula.id}&v=${naAula.envioId}` : prox ? `treino=${prox.treinoId}&enviado=1` : seu ? `treino=${seu.id}` : !aula && tvs.length ? `tv=${vitrine.id}&v=${vitrine.envioId ?? ""}` : null;
  const treinos = todos.filter((t) => !t.importacaoId).map((t) => ({ id: t.id, nome: t.nome.trim() || "Sem nome", estado: estadoTreino(t, onde.get(t.id)), meu: t.mudadoPorId === conta.id, de: gestao && soEdita(t.mudadoPor) ? t.mudadoPor.nome : "", conferir: gestao ? contarMudancas(t.blocos) : 0 }));
  // INI-03, 08 e 10
  const deTreino = (estado, texto, so = () => true) => treinos.filter((t) => t.estado === estado && so(t)).slice(0, 3)
    .map((t) => ({ chave: t.id, titulo: t.nome, texto: typeof texto === "string" ? texto : texto(t), href: `/sistema/treinos/${t.id}` }));
  const atencao = [
    ...(pedidos ? [{ chave: "pedidos", titulo: pedidos === 1 ? "1 pedido de acesso" : `${pedidos} pedidos de acesso`, texto: "Esperando a sua resposta", href: "/sistema/contas" }] : []),
    ...(atrasadas ? [{ chave: "plano", titulo: atrasadas === 1 ? "1 mensalidade vencida" : `${atrasadas} mensalidades vencidas`, texto: "O sistema continua funcionando. Veja como pagar", href: "/sistema/plano" }] : []), // COB-08
    ...(teste ? [{ chave: "teste", titulo: teste.tipo === "teste" ? fimDoTeste(teste.faltam) : "O teste grátis acabou", texto: teste.pausaEm ? `Escolha um plano. Sem ele, o sistema pausa em ${dataBR(teste.pausaEm)}` : "Escolha um plano para continuar", href: "/sistema/plano" }] : []), // COB-12
    ...(vence ? [{ chave: "vence", titulo: `Mensalidade vence ${vence.venceEm === dataDeHoje ? "hoje" : `em ${dataBR(vence.venceEm)}`}`, texto: `${reais(vence.centavos)}. Veja como pagar`, href: "/sistema/plano" }] : []), // COB-17
    ...(guardados ? [{ chave: "gratis", titulo: guardados === 1 ? "Você ganhou um mês grátis" : `Você tem ${guardados} meses grátis`, texto: "Pela sua indicação. Veja como usar", href: "/sistema/plano" }] : ganhou ? [{ chave: "gratis", titulo: "Você ganhou um mês grátis", texto: "Uma academia que você indicou assinou. Indique outra", href: "/sistema/plano" }] : []), // IND-04 e 07
    ...(pedidosDeTeste ? [{ chave: "pedidos-teste", titulo: pedidosDeTeste === 1 ? "1 academia quer testar" : `${pedidosDeTeste} academias querem testar`, texto: "Pedido pela página de venda, esperando resposta", href: "/sistema/equipe/vendas" }] : []), // VEN-04
    ...(vencem ? [{ chave: "vencem", titulo: vencem === 1 ? "1 academia com mensalidade para vencer" : `${vencem} academias com mensalidade para vencer`, texto: "Nos próximos 3 dias. Avise pelo WhatsApp", href: "/sistema/equipe/planos" }] : []), // COB-17
    ...testes.map((t) => ({ chave: `t-${t.id}`, titulo: `Teste da ${t.nome}`, texto: t.tipo === "teste" ? `Acaba em ${dataBR(t.ate)}. Boa hora para falar com a gestão` : t.tipo === "pausada" ? `Pausada desde ${dataBR(t.pausaEm)}, sem plano` : `Acabou em ${dataBR(t.ate)}${t.pausaEm ? `. Pausa em ${dataBR(t.pausaEm)}` : ""}`, href: "/sistema/equipe/academias" })),
    ...(devendo ? [{ chave: "alunos", titulo: devendo === 1 ? "1 aluno com mensalidade vencida" : `${devendo} alunos com mensalidade vencida`, texto: "Veja quem é e mande o link para pagar", href: "/sistema/mensalidades" }] : []), // MEN-08
    ...(vencendo ? [{ chave: "vencendo", titulo: vencendo === 1 ? "1 aluno com mensalidade para vencer" : `${vencendo} alunos com mensalidade para vencer`, texto: "Nos próximos 3 dias. Mande o lembrete", href: "/sistema/mensalidades" }] : []), // MEN-10
    ...(interessados ? [{ chave: "site", titulo: interessados === 1 ? "1 pessoa quer treinar aqui" : `${interessados} pessoas querem treinar aqui`, texto: "Pedido pelo site, esperando resposta", href: "/sistema/interessados" }] : []), // SIT-08
    ...anuncios.map((a) => [a, a.ativo ? pertoDoFim(a, dataDeHoje) : null]).filter(([, n]) => n !== null).slice(0, 3).map(([a, n]) => ({ chave: `a-${a.id}`, titulo: `Anúncio ${a.anunciante || a.titulo}`, texto: `${n < 0 ? `Venceu ${n === -1 ? "ontem" : `há ${-n} dias`}` : n === 0 ? "Último dia hoje" : n === 1 ? "Vence amanhã" : `Vence em ${n} dias`}. Mande o comprovante e combine a renovação`, href: "/sistema/propaganda" })), // INI-13
    ...dominios.filter((s) => !s.dominioNoAr && !s.dominioDns).map((s) => ({ chave: `d-${s.academiaId}`, titulo: `Domínio ${s.dominio}`, texto: `A ${s.academia.nome} pediu para ligar`, href: "/sistema/equipe/academias" })), // SIT-09
    ...(novos ? [{ chave: "equipe", titulo: novos === 1 ? "1 formato novo" : `${novos} formatos novos`, texto: "Documento de academia esperando a equipe liberar", href: "/sistema/equipe" }] : []),
    ...(semBackup ? [{ chave: "backup", titulo: "Sem backup recente", texto: "A última cópia do banco tem mais de 36 horas", href: "/sistema/equipe/saude" }] : []), // BKP-05
    ...(falhas ? [{ chave: "falhas", titulo: falhas === 1 ? "1 falha no sistema" : `${falhas} falhas no sistema`, texto: "Veja o que quebrou e marque como resolvido", href: "/sistema/equipe/saude" }] : []), // ERR-03
    ...(feriado ? [{ chave: "feriado", titulo: `${feriado.nome}, ${feriado.data === dataDeHoje ? "hoje" : dataCurta(feriado.data).toLowerCase()}`, texto: `${feriado.facultativo ? "Ponto facultativo" : "Feriado nacional"}. A academia abre?`, href: `/sistema/calendario?mes=${feriado.data.slice(0, 7)}&feriado=${feriado.data}` }] : []), // CAL-13
    // INI-04
    ...treinos.filter((t) => t.conferir).map((t) => ({ chave: `c-${t.id}`, titulo: t.nome, texto: `O professor deixou ${paraConferir(t.conferir)}`, href: `/sistema/treinos/${t.id}` })),
    ...doDia.filter((t) => t.pdfResumo).map((t) => ({ chave: `p-${t.id}`, titulo: t.nome, texto: "Treino de hoje, lido do arquivo. Confira antes da aula", href: `/sistema/treinos/${t.id}` })),
    // TV desligada com a academia fechada é o normal.
    ...tvs.filter((t) => !t.conectada && funcionando).map((t) => ({ chave: t.id, titulo: `TV ${t.nome}`, texto: "Sem conexão", href: "/sistema/tvs" })),
    // INI-12. "Sem som" foi escolha de alguém na TV: não avisa.
    ...tvs.filter((t) => t.conectada && !soAds(t) && t.som === "NAO_ATIVADO").map((t) => ({ chave: `s-${t.id}`, titulo: `TV ${t.nome}`, texto: "Som não ativado: o fim do descanso não apita. Na TV, toque em Ativar o som", href: "/sistema/tvs" })),
    ...deTreino("Mudanças não enviadas", "Mudanças não enviadas para a TV", (t) => !t.conferir),
    ...deTreino("Rascunho", (t) => (t.de ? `Feito por ${t.de.split(" ")[0]}, que só edita. Falta enviar` : "Rascunho seu, ainda não enviado"), (t) => t.meu || t.de),
  ];
  // INI-14: some sozinho no primeiro envio.
  const passos = !enviou && [
    ["Conectar a TV", "Abra o endereço na televisão e digite o código que aparecer.", "/sistema/tvs", tvs.length > 0],
    ["Criar um treino", "Monte do zero ou importe um PDF.", "/sistema/treinos?novo=1", todos.length > 0],
    ["Enviar para a TV", "Abra o treino, confira a prévia e envie.", todos[0] ? `/sistema/treinos/${todos[0].id}/revisar` : "/sistema/treinos", false],
  ];
  const agora = new Date();
  const h = Number(agora.toLocaleString("en-US", { ...FUSO, hour: "numeric", hourCycle: "h23" }));
  return (
    <>
      {aviso === "gestao" && <p className={e.aviso} role="status">{SO_GESTAO}</p>}
      {aviso === "edita" && !envia && <p className={e.aviso} role="status">{NAO_ENVIA}</p>}
      <div className={e.cab}>
        <h1>{h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"}, {conta.nome.split(" ")[0]}</h1>
        <p>{agora.toLocaleDateString("pt-BR", { ...FUSO, weekday: "long", day: "numeric", month: "long" })}<br />{papelDe(conta)}, {conta.academia.nome}</p>
      </div>
      <div className={e.pilha}>
        {passos && (
          <section className={`${e.cx} ${e.destaque}`} aria-labelledby="passos-t">
            <div className={e.quem}>
              <h2 id="passos-t">Primeiros passos</h2>
              {passos.map(([nome, texto, href, feito], i) => {
                const vez = i === passos.findIndex((x) => !x[3]);
                return <div key={nome} className={e.linha}><div className={e.quem}><b>{i + 1}. {nome}</b><span className={`${e.mut} ${e.peq}`}>{texto}</span></div>{feito ? <span className={e.ok}>Feito</span> : <Link className={vez ? e.pri : e.btn} href={href} aria-label={`Fazer: ${nome}`}>Fazer</Link>}</div>;
              })}
            </div>
          </section>
        )}
        <section className={`${e.cx} ${passos ? "" : e.destaque}`}>
          <div className={e.quem}>
          <div>
            {aula ? <><span className={e.ok}>Em aula{aula.minha ? "" : `, com ${aula.por.split(" ")[0]}`}</span><h2>{aula.nome}</h2><p className={e.mut}>{aula.bloco}{aula.tvs.length ? `, ${juntar(aula.tvs)}` : ""}</p></>
              : prox ? <><span className={prox.agora ? e.ok : e.selo}>{prox.agora ? "Agora" : "Próxima"}, {faixa(prox)}</span><h2>{prox.nome}</h2><p className={e.mut}>{prox.tv}</p></>
                : seu ? <><span className={e.selo}>Treino de hoje</span><h2>{seu.nome}</h2><p className={e.mut}>Já está pronto para a aula.</p></>
                : <><h2>Nenhuma aula programada até o fim do dia</h2><p className={e.mut}>Escolha um treino para começar.</p></>}
          </div>
          <div className={e.lin} style={{ marginTop: 16 }}>
            {!envia ? <Link className={e.pri} href={prox ? `/sistema/treinos/${prox.treinoId}` : seu ? `/sistema/treinos/${seu.id}` : "/sistema/treinos"}>{prox || seu ? "Ver treino" : "Abrir treinos"}</Link>
              : aula ? <Link className={e.pri} href={`/sistema/aulas/${aula.id}`}>Controlar a aula</Link>
              : prox ? <><Link className={e.pri} href={`/sistema/aulas/nova?treino=${prox.treinoId}`}>Iniciar aula</Link><Link className={e.btn} href={`/sistema/treinos/${prox.treinoId}`}>Ver treino</Link></>
                : seu ? <><Link className={e.pri} href={`/sistema/aulas/nova?treino=${seu.id}`}>Iniciar aula</Link><Link className={e.btn} href={`/sistema/treinos/${seu.id}`}>Ver treino</Link></>
                : <Link className={e.pri} href="/sistema/treinos">Escolher treino</Link>}
          </div>
          </div>
          {previa && <Quadro src={previa} titulo={seu ? `Prévia de ${seu.nome}` : naAula || !prox ? `Agora na TV ${(naAula || vitrine).nome}` : `Prévia de ${prox.nome}`} />}
        </section>
        {envia && tvs.length > 0 && <Recado atual={recadoAgora(conta.academia, new Date())} />}
        {hoje.length + outras.length > 0 && (
          <section className={e.cx}>
            <h2>Hoje nas TVs</h2>
            {outras.map((a) => (
              <div key={a.id} className={e.linha}>
                <div className={e.quem}><b>{a.nome}</b><span className={`${e.mut} ${e.peq}`}>Em aula com {a.por.split(" ")[0]}, {juntar(a.tvs)}</span></div>
                {envia && <Link className={e.btn} href={`/sistema/aulas/${a.id}`} aria-label={`Controlar a aula: ${a.nome}`}>Controlar</Link>}
              </div>
            ))}
            {hoje.map((h) => (
              <div key={`${h.tv}-${h.ini}`} className={e.linha}>
                <div className={e.quem}><b>{h.nome}</b><span className={`${e.mut} ${e.peq}`}>{faixa(h)}, {h.tv}</span></div>
                {h.agora && <span className={e.ok}>Agora</span>}
              </div>
            ))}
          </section>
        )}
        {restoDoDia.length > 0 && (
          <section className={e.cx}>
            <h2>Treinos de hoje</h2>
            {restoDoDia.map((t) => (
              <div key={t.id} className={e.linha}>
                <div className={e.quem}><b>{t.nome}</b></div>
                <div className={e.lin}><Link className={e.btn} href={`/sistema/treinos/${t.id}`} aria-label={`Ver treino: ${t.nome}`}>Ver treino</Link>{envia && <Link className={e.btn} href={`/sistema/aulas/nova?treino=${t.id}`} aria-label={`Iniciar aula: ${t.nome}`}>Iniciar aula</Link>}</div>
              </div>
            ))}
          </section>
        )}
        {proximo && (
          <section className={e.cx}>
            <h2>{amanha ? "Amanhã" : "Próximo treino"}, {dataCurta(proximo.data).toLowerCase()}</h2>
            {proximo.treinos.map((t) => (
              <div key={t.id} className={e.linha}>
                <div className={e.quem}><b>{t.nome}</b>{t.pdfResumo && <span className={`${e.mut} ${e.peq}`}>Lido do arquivo, ainda não conferido</span>}</div>
                <Link className={e.btn} href={`/sistema/treinos/${t.id}`} aria-label={`Conferir: ${t.nome}`}>{t.pdfResumo ? "Conferir" : "Ver treino"}</Link>
              </div>
            ))}
          </section>
        )}
        <section className={e.cx}>
          <div className={e.entre} style={{ alignItems: "center", marginBottom: 8 }}>
            <h2>Treinos</h2>
            <Link className={e.btn} href="/sistema/treinos?novo=1">Novo treino</Link>
          </div>
          {treinos.slice(0, 5).map((t) => (
            <div key={t.id} className={e.linha}>
              <div className={e.quem}><b>{t.nome}</b><span className={`${e.mut} ${e.peq}`}>{t.estado}</span></div>
              <div className={e.lin}>
                <Link className={e.btn} href={`/sistema/treinos/${t.id}`} aria-label={`Abrir: ${t.nome}`}>Abrir</Link>
                {envia && <Link className={e.btn} href={`/sistema/treinos/${t.id}/revisar`} aria-label={`Enviar para a TV: ${t.nome}`}>Enviar para a TV</Link>}
                {envia && <Link className={e.btn} href={`/sistema/aulas/nova?treino=${t.id}`} aria-label={`Iniciar aula: ${t.nome}`}>Iniciar aula</Link>}
              </div>
            </div>
          ))}
          {!treinos.length && <p className={e.mut}>{todos.length ? "Os treinos importados aparecem no dia deles e em Treinos." : "Nenhum treino ainda. Crie o primeiro."}</p>}
          {(treinos.length > 5 || todos.length > treinos.length) && <p style={{ marginTop: 8 }}><Link className={e.lk} href="/sistema/treinos">Ver todos os treinos</Link></p>}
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
              <Link className={e.btn} href="/sistema/propaganda">Propaganda</Link>
              <Link className={e.btn} href="/sistema/aparencia">Aparência</Link>
              <Link className={e.btn} href="/sistema/equipamentos">Equipamentos</Link>
              <Link className={e.btn} href="/sistema/funcionamento">Horário de funcionamento</Link>
              <Link className={e.btn} href="/sistema/relatorio">Relatório de uso</Link>
              <Link className={e.btn} href="/sistema/contas">Contas</Link>
              <Link className={e.btn} href="/sistema/tvs">TVs</Link>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
