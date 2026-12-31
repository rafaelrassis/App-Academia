import { cache } from "react";
import { notFound } from "next/navigation";
import { obterBanco } from "../../lib/servidor/banco.js";
import { contaAtual } from "../../lib/servidor/sessao.js";
import { abrirPagina } from "../../lib/servidor/vendas.js";
import { reais, zap } from "../../lib/cobranca.js";
import Marca from "../sistema/marca";
import Quadro from "../sistema/quadro";
import Rodape from "../termos/rodape";
import Pedir from "./pedir";
import p from "./planos.module.css";

export const dynamic = "force-dynamic";
const ler = cache(async (de) => abrirPagina(obterBanco(), await contaAtual(), de));

export async function generateMetadata({ searchParams }) {
  const r = await ler((await searchParams).de);
  const title = "Treino na TV para academias", description = "O professor monta o treino no celular, e ele aparece na TV da academia, com cronômetro.";
  return r ? { title, description, openGraph: { title, description, locale: "pt_BR", type: "website" }, ...(!r.noAr && { robots: { index: false } }) } : { title: "Página não encontrada", robots: { index: false } };
}

const TEM = [
  ["Aula com cronômetro", "AMRAP, EMOM, Tabata e séries. O professor comanda do celular, e a TV apita na troca."],
  ["Mês inteiro de treinos", "Importe um PDF ou uma planilha, e cada treino cai no dia certo."],
  ["Propaganda na TV", "Venda espaço para parceiros e mande o comprovante de exibição."],
  ["Aluno no celular", "Ficha, cargas e histórico, sem instalar aplicativo."],
  ["Mensalidades", "Cobre por Pix ou Mercado Pago. O dinheiro cai direto na conta da academia."],
  ["Site da academia", "Horário, professores e um botão para quem quer treinar aí."],
];

// VEN-01
export default async function Planos({ searchParams }) {
  const { de } = await searchParams, r = await ler(de);
  if (!r) notFound();
  const { planos, dias } = r;
  return (
    <div className={p.pg}>
      {!r.noAr && <p className={p.previa} role="status">Prévia. Só a equipe vê esta página até você colocar no ar.</p>}
      <header className={p.topo}><Marca /><a href="/sistema/entrar">Entrar</a></header>
      <main>
        <section className={p.capa}>
          <div>
            {r.indicadaPor && <p className={p.veio}>Indicação da {r.indicadaPor}</p>}
            <h1>O treino da aula na TV da sua academia</h1>
            <p>O professor monta no celular e envia. A turma acompanha na TV, com exercícios, cargas e cronômetro.</p>
            <div className={p.botoes}><a className={p.pri} href="#testar">Testar grátis por {dias} dias</a>{planos.length > 0 && <a className={p.sec} href="#planos">Ver planos</a>}</div>
          </div>
          <div className={p.tv}><Quadro src="modelo=1" titulo="Exemplo de treino na TV" /></div>
        </section>
        <section className={p.faixa}>
          <h2>Para começar, basta uma TV com internet</h2>
          <ol className={p.passos}><li><b>Conecte a TV</b>Abra o endereço no navegador dela e digite o código no celular.</li><li><b>Monte ou importe o treino</b>Do zero, de um bloco salvo ou de um PDF.</li><li><b>Envie</b>Ele aparece na hora, em uma TV ou em todas.</li></ol>
        </section>
        <section className={p.faixa}>
          <h2>O que vem junto</h2>
          <dl className={p.tem}>{TEM.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        </section>
        {planos.length > 0 && (
          <section className={p.faixa} id="planos">
            <h2>Planos</h2>
            <div className={p.planos}>{planos.map((x) => <div key={x.id}><h3>{x.nome}</h3><p className={p.preco}>{reais(x.centavos)}<small> por mês</small></p><p>Até {x.tvs} {x.tvs === 1 ? "TV" : "TVs"}</p><p>{x.professores ? `Até ${x.professores} ${x.professores === 1 ? "professor" : "professores"}` : "Professores sem limite"}</p></div>)}</div>
            <p className={p.mut}>Tudo o que está nesta página entra em todos os planos. Sem multa para cancelar.</p>
          </section>
        )}
        <section className={`${p.faixa} ${p.fim}`} id="testar">
          <div>
            <h2>Teste grátis por {dias} dias</h2>
            <p>Sem cartão. Os dias só começam a contar quando você conectar a primeira TV, em até 30 dias. No fim, você escolhe um plano se quiser continuar.</p>
            {r.whatsapp && <p><a className={p.sec} href={zap(r.whatsapp, "Olá! Vi a página do Treino na TV e quero saber mais.")}>Tirar dúvida no WhatsApp</a></p>}
          </div>
          <Pedir de={r.indicadaPor ? de : undefined} noAr={r.noAr} politica={r.politica} />
        </section>
      </main>
      <div className={p.pe}><Rodape /></div>
    </div>
  );
}
