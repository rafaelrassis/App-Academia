import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { lerCobranca } from "../../../../lib/servidor/cobranca.js";
import Cartao from "./cartao";
import Indicar from "./indicar";
import Dados from "./dados";
import { guardarDados } from "./acoes";
import Contratar from "./contratar";
import { dataBR, fimDoTeste, nomeDoMes, reais } from "../../../../lib/cobranca.js";
import Pagar, { Online, Volta } from "./pagar";
import e from "../../sistema.module.css";

// COB-05
export default async function Plano({ searchParams }) {
  const q = await searchParams;
  const c = await lerCobranca(obterBanco(), await exigirGestao());
  const s = c.situacao, noCartao = (m) => c.cartao?.situacao === "authorized" && !c.cartao.falhou && m.venceEm >= c.folga; // PAG-10
  const uso = (n, limite) => `${n}${limite ? ` de ${limite}` : ", sem limite"}`;
  return (
    <>
      <div className={e.cab}><h1>Plano e cobrança</h1><p>{c.plano ? `${c.plano.nome}, ${reais(c.plano.centavos)} por mês, vence no dia ${c.venceDia}` : s.tipo === "teste" && s.espera ? `Seu teste de ${s.espera} dias começa quando a primeira TV conectar` : s.tipo === "teste" ? `${fimDoTeste(s.faltam)}, ${dataBR(s.ate)}` : s.ate ? `O teste grátis acabou em ${dataBR(s.ate)}` : "Academia isenta. Nada é cobrado"}</p></div>
      <div className={e.pilha}>
        {s.ate && <Contratar planos={c.planos} situacao={s} />}
        <section className={e.cx}>
          <h2>Uso</h2>
          <div className={e.linha}><div className={e.quem}><b>TVs</b></div><span>{uso(c.tvs, c.limiteTVs)}</span></div>
          <div className={e.linha}><div className={e.quem}><b>Professores</b></div><span>{uso(c.professores, c.plano?.professores)}</span></div>
        </section>
        {c.plano && (c.online || c.cartao) && <Cartao cartao={c.cartao} voltou={q.cartao === "1"} confere={c.mensalidades.some((m) => !m.paga && m.venceEm <= c.hoje)} valor={reais(c.plano.centavos)} dia={c.venceDia} online={c.online} />}
        <section className={e.cx}>
          <h2>Mensalidades</h2>
          {typeof q.pago === "string" && c.mensalidades.some((m) => m.id === q.pago && !m.paga) && <Volta id={q.pago} pagamento={String(q.payment_id ?? "")} />}
          {c.mensalidades.map((m) => (
            <div key={m.id} className={e.linha}>
              <div className={e.quem}><b>{nomeDoMes(m.mes)}</b><span className={`${e.mut} ${e.peq}`}>{m.gratis ? "Grátis, por indicação" : reais(m.centavos)}, plano {m.plano}</span></div>
              <span className={m.paga ? e.ok : m.atrasada ? e.ruim : e.selo}>{m.gratis ? "Grátis" : m.paga ? "Paga" : noCartao(m) ? `No cartão, em ${dataBR(m.venceEm)}` : `${m.atrasada ? "Venceu" : "Vence"} em ${dataBR(m.venceEm)}`}</span>
              {m.nota?.url && <a className={e.btn} href={m.nota.url} target="_blank" rel="noreferrer" aria-label={`Nota fiscal: ${nomeDoMes(m.mes)}`}>Nota fiscal</a>}
              {c.online && !m.paga && !noCartao(m) && <Online id={m.id} mes={nomeDoMes(m.mes)} />}
              {m.pix && !noCartao(m) && <Pagar mes={nomeDoMes(m.mes)} valor={reais(m.centavos)} pix={m.pix} qr={m.qr} />}
            </div>
          ))}
          {!c.mensalidades.length && <p className={e.mut} style={{ marginTop: 8 }}>{c.plano ? "A primeira aparece aqui no começo do mês em que vence." : "Nenhuma mensalidade."}</p>}
        </section>
        {(c.indicacao.link || c.indicacao.indicadas > 0) && <Indicar i={c.indicacao} cartao={!!c.cartao} temPlano={!!c.plano} />}
        <Dados atual={c.dados} guardar={guardarDados} />
        {c.plano && <p className={`${e.mut} ${e.peq}`}>{c.temPix ? "Depois do Pix, a equipe confere e marca como paga. Isso não é na hora. " : c.online ? "O pagamento online se confirma sozinho. " : "Para pagar, fale com a equipe do Treino na TV. "}Se atrasar, o sistema avisa, mas as TVs continuam funcionando.</p>}
      </div>
    </>
  );
}
