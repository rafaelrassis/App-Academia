"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { FORMAS, dataBR, reais } from "../../../../lib/cobranca.js";
import { chaveBusca } from "../../../../lib/treino.js";
import { usePedido } from "../pedido";
import { apagarPlano, guardarPix, guardarPlano, marcar, matricular } from "./acoes";
import e from "../../sistema.module.css";

const dadosDe = (form) => Object.fromEntries(new FormData(form));
const POR_VEZ = 30;

// Um botão que abre uma janela com formulário. Fecha e atualiza quando dá certo.
function Janela({ botao, classe = e.btn, rotulo, titulo, enviar = "Salvar", mandar, extra, children }) {
  const dlg = useRef(null), router = useRouter(), { pede, erro, indo } = usePedido(), [n, setN] = useState(0);
  const foi = () => { dlg.current.close(); router.refresh(); };
  return (
    <>
      <button type="button" className={classe} aria-label={rotulo} onClick={() => { setN(n + 1); dlg.current.showModal(); }}>{botao}</button>
      <dialog ref={dlg} className={e.dlg} aria-label={titulo}>
        <form key={n} onSubmit={(ev) => { ev.preventDefault(); const d = dadosDe(ev.currentTarget); pede(() => mandar(d), foi); }}>
          <h2>{titulo}</h2>
          {children}
          <p className={e.erro} role="alert">{erro}</p>
          <div className={e.lin}>{extra?.(pede, foi, indo)}<button type="button" className={e.btn} onClick={() => dlg.current.close()}>Cancelar</button><button className={e.pri} disabled={indo}>{indo ? "Aguarde…" : enviar}</button></div>
        </form>
      </dialog>
    </>
  );
}

// MEN-02
export function Plano({ plano }) {
  return (
    <Janela botao={plano ? "Mudar" : "Novo plano"} rotulo={plano && `Mudar: ${plano.nome}`} titulo={plano ? "Mudar plano" : "Novo plano"} mandar={(d) => guardarPlano({ ...d, id: plano?.id })}
      extra={(pede, foi, indo) => plano && !plano.alunos && <button type="button" className={e.perigo} disabled={indo} onClick={() => pede(() => apagarPlano({ id: plano.id }), foi)}>Tirar plano</button>}>
      {plano && <p className={e.mut}>O valor novo vale para as próximas mensalidades.</p>}
      <label className={e.campo}>Nome<input className={e.fld} name="nome" required maxLength={40} autoComplete="off" placeholder="Mensal" defaultValue={plano?.nome} /></label>
      <label className={e.campo}>Valor por mês, em reais<input className={e.fld} name="valor" required inputMode="decimal" autoComplete="off" placeholder="99,90" defaultValue={plano && (plano.centavos / 100).toFixed(2).replace(".", ",")} /></label>
    </Janela>
  );
}

// MEN-03
function Matricula({ aluno, planos }) {
  const tem = !!aluno.planoId;
  return (
    <Janela botao={tem ? "Mudar" : "Matricular"} rotulo={`${tem ? "Mudar plano" : "Matricular"}: ${aluno.nome}`} titulo={`${tem ? "Plano" : "Matrícula"} de ${aluno.nome}`} mandar={(d) => matricular({ ...d, aluno: aluno.id })}
      extra={(pede, foi, indo) => tem && <button type="button" className={e.perigo} disabled={indo} onClick={() => pede(() => matricular({ aluno: aluno.id, plano: "", dia: aluno.venceDia }), foi)}>Tirar do plano</button>}>
      <label className={e.campo}>Plano<select className={e.fld} name="plano" defaultValue={aluno.planoId ?? planos[0]?.id}>{planos.map((p) => <option key={p.id} value={p.id}>{p.nome}, {reais(p.centavos)}</option>)}</select></label>
      <label className={e.campo}>Vence todo dia<input className={e.fld} name="dia" type="number" min="1" max="28" required defaultValue={aluno.venceDia} /></label>
      {!tem && <label className={e.campo}>Taxa de matrícula (opcional)<input className={e.fld} name="taxa" inputMode="decimal" autoComplete="off" placeholder="50,00" /></label>}
      <p className={`${e.mut} ${e.peq}`}>{tem ? "Vale para as próximas cobranças. As que já existem ficam como estão." : "A primeira mensalidade é a do próximo vencimento. A taxa vence hoje."}</p>
    </Janela>
  );
}
export function Alunos({ alunos, planos }) {
  const [busca, setBusca] = useState(""), [ate, setAte] = useState(POR_VEZ), nomes = new Map(planos.map((p) => [p.id, p.nome]));
  const vistos = alunos.filter((a) => chaveBusca(a.nome).includes(chaveBusca(busca.trim()))).sort((a, b) => !!a.planoId - !!b.planoId);
  return (
    <section className={e.cx}>
      <h2>Matrículas</h2>
      {!planos.length && <p className={e.mut} style={{ marginTop: 8 }}>Crie um plano primeiro para matricular alguém.</p>}
      {alunos.length > 8 && <label className={e.campo} style={{ marginTop: 10 }}>Buscar aluno<input className={e.fld} type="search" value={busca} onChange={(ev) => { setBusca(ev.target.value); setAte(POR_VEZ); }} /></label>}
      {vistos.slice(0, ate).map((a) => <div key={a.id} className={e.linha}><div className={e.quem}><b>{a.nome}</b><span className={`${e.mut} ${e.peq}`}>{a.planoId ? `${nomes.get(a.planoId)}, vence no dia ${a.venceDia}` : "Sem plano, não é cobrado"}</span></div>{planos.length > 0 && <Matricula aluno={a} planos={planos} />}</div>)}
      {vistos.length > ate && <button type="button" className={e.btn} onClick={() => setAte(ate + POR_VEZ)}>Mostrar mais</button>}
      {!alunos.length && <p className={e.mut} style={{ marginTop: 8 }}>Nenhum aluno ativo. Cadastre em Alunos.</p>}
    </section>
  );
}

// MEN-05 e 06
export function Cobrancas({ titulo, lista, academia, vazio }) {
  const [ate, setAte] = useState(POR_VEZ);
  return (
    <section className={e.cx}>
      <h2>{titulo}</h2>
      {lista.slice(0, ate).map((c) => <Cobranca key={c.id} c={c} academia={academia} />)}
      {lista.length > ate && <button type="button" className={e.btn} onClick={() => setAte(ate + POR_VEZ)}>Mostrar mais</button>}
      {!lista.length && <p className={e.mut} style={{ marginTop: 8 }}>{vazio}</p>}
    </section>
  );
}
function Cobranca({ c, academia }) {
  const paga = c.situacao === "paga", router = useRouter(), { pede, erro, indo } = usePedido(), qual = `${c.aluno}, ${c.titulo}`;
  const recado = encodeURIComponent(`Oi, ${c.aluno.split(" ")[0]}! ${c.titulo} da ${academia}: ${reais(c.centavos)}, ${c.situacao === "atrasada" ? "venceu" : "vence"} em ${dataBR(c.venceEm)}. Para pagar: ${c.link}`);
  return (
    <div className={e.linha}>
      <div className={e.quem}><b>{c.aluno}</b><span className={`${e.mut} ${e.peq}`}>{c.titulo}, {reais(c.centavos)}{c.dobro && <><br /><b className={e.ruim}>Também há um pagamento no Mercado Pago. Confira se pagou duas vezes.</b></>}</span></div>
      <span className={paga ? e.ok : c.situacao === "atrasada" ? e.ruim : e.selo}>{paga ? `Paga em ${dataBR(c.pagaNo)}, ${FORMAS[c.forma] ?? ""}` : `${c.situacao === "atrasada" ? "Venceu" : "Vence"} em ${dataBR(c.venceEm)}`}</span>
      <div className={e.lin}>
        {paga
          ? <button type="button" className={e.btn} disabled={indo} aria-label={`Desfazer: ${qual}`} onClick={() => pede(() => marcar({ id: c.id, acao: "desfazer" }), () => router.refresh())}>Desfazer</button>
          : <><a className={e.btn} href={`https://wa.me/${c.telefone}?text=${recado}`} target="_blank" rel="noreferrer" aria-label={`Cobrar: ${qual}`}>Cobrar</a>
            <Janela botao="Recebi" classe={e.pri} rotulo={`Recebi: ${qual}`} titulo={`${c.aluno}, ${reais(c.centavos)}`} enviar="Marcar como paga" mandar={(d) => marcar({ id: c.id, acao: "pagar", forma: d.forma })}
              extra={(ped, foi, i) => <button type="button" className={e.btn} disabled={i} onClick={() => ped(() => marcar({ id: c.id, acao: "dispensar" }), foi)}>Dispensar cobrança</button>}>
              <label className={e.campo}>Como foi pago<select className={e.fld} name="forma">{Object.entries(FORMAS).filter(([k]) => k !== "online").map(([k, n]) => <option key={k} value={k}>{n[0].toUpperCase() + n.slice(1)}</option>)}</select></label>
              <p className={`${e.mut} ${e.peq}`}>Dispensar tira a cobrança da lista, sem contar como recebida.</p>
            </Janela></>}
      </div>
      {erro && <p className={e.erro} role="alert">{erro}</p>}
    </div>
  );
}

// MEN-07
export function Pix({ atual }) {
  const router = useRouter(), { pede, erro, indo } = usePedido();
  return (
    <form key={atual?.chave ?? ""} className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }} onSubmit={(ev) => { ev.preventDefault(); const d = dadosDe(ev.currentTarget); pede(() => guardarPix(d), () => router.refresh()); }}>
      <div><h2>Pix direto</h2><p className={`${e.mut} ${e.peq}`}>{atual ? "Sem taxa do sistema. Você confere no banco e marca como paga. Pague um valor pequeno antes, para testar." : "Sem isto, a página da cobrança não mostra código para pagar."}</p></div>
      <label className={e.campo}>Chave Pix da academia<input className={e.fld} name="chave" required maxLength={80} autoComplete="off" placeholder="E-mail, celular com DDD, CPF, CNPJ ou aleatória" defaultValue={atual?.chave} /></label>
      <div className={e.agendar}>
        <label className={e.campo}>Nome de quem recebe<input className={e.fld} name="nome" required maxLength={25} autoComplete="off" defaultValue={atual?.nome} /></label>
        <label className={e.campo}>Cidade<input className={e.fld} name="cidade" required maxLength={15} autoComplete="off" defaultValue={atual?.cidade} /></label>
      </div>
      <p className={e.erro} role="alert">{erro}</p>
      <div><button className={e.btn} disabled={indo}>{indo ? "Aguarde…" : "Salvar"}</button></div>
    </form>
  );
}
