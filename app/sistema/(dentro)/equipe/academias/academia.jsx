"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { abrir, darPlano, gerarGestao, gerarSenha, guardarDadosDa } from "../acoes";
import { dataBR, zap } from "../../../../../lib/cobranca.js";
import { usePedido } from "../../pedido";
import Janela from "../../janela";
import { CamposDeDados } from "../../plano/dados";
import MostrarLink from "../../contas/link";
import e from "../../../sistema.module.css";

export const GESTAO = { titulo: "Link da gestão", mensagem: "Abra para cuidar da sua academia no Treino na TV:", texto: "Mande para quem vai cuidar da academia. Quem já tem conta entra com ela. Vale 7 dias e uma única vez, e o link anterior deixa de valer." };

const Indicada = ({ academias, atual = "", mudou }) => <label className={e.campo}>Indicada por (opcional)<select className={e.fld} name="indicadaPor" defaultValue={atual} onChange={mudou && ((ev) => mudou(!!ev.target.value))}><option value="">Ninguém</option>{academias.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></label>; // IND-05

export function Abrir({ planos, dias, diasIndicada, academias }) {
  const dlg = useRef(null), router = useRouter();
  const [link, setLink] = useState(""), [comeca, setComeca] = useState("teste"), [indicada, setIndicada] = useState(false);
  const { pede, erro, indo } = usePedido();
  const mandar = (ev) => { ev.preventDefault(); const d = Object.fromEntries(new FormData(ev.currentTarget)); pede(() => abrir(d), (r) => { dlg.current.close(); setLink(r.link); router.refresh(); }); };
  return (
    <>
      <button type="button" className={e.pri} onClick={() => dlg.current.showModal()}>Abrir academia</button>
      <dialog ref={dlg} className={e.dlg} aria-labelledby="abrir-t">
        <form onSubmit={mandar}>
          <h2 id="abrir-t">Abrir academia ou unidade</h2>
          <p className={e.mut}>Depois aparece um link para a gestão dela. O dono de uma rede abre o link com a conta que já tem.</p>
          <label className={e.campo}>Nome<input className={e.fld} name="nome" required maxLength={60} autoComplete="off" placeholder="Academia Força, Centro" /></label>
          <label className={e.campo}>WhatsApp de quem contrata (opcional)<input className={e.fld} name="contato" type="tel" maxLength={25} autoComplete="off" placeholder="(11) 99999-8888" /></label>
          {academias.length > 0 && <Indicada academias={academias} mudou={setIndicada} />}
          <div className={e.agendar}>
            <label className={e.campo}>Começa com<select className={e.fld} name="plano" value={comeca} onChange={(ev) => setComeca(ev.target.value)}><option value="teste">Teste grátis</option><option value="isenta">Isenta</option>{planos.filter((p) => !p.reservadoId).map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>
            {comeca === "teste" && <label className={e.campo}>Dias de teste<input key={String(indicada)} className={e.fld} name="dias" type="number" min="1" max="365" required defaultValue={indicada ? diasIndicada : dias} /></label>}
          </div>
          {comeca === "teste" && <p className={`${e.mut} ${e.peq}`}>Os dias contam da primeira TV conectada. Sem TV em 30 dias, começam sozinhos.</p>}
          <p className={e.erro} role="alert">{erro}</p>
          <div className={e.lin}><button type="button" className={e.btn} onClick={() => dlg.current.close()}>Cancelar</button><button className={e.pri} disabled={indo}>{indo ? "Aguarde…" : "Abrir"}</button></div>
        </form>
      </dialog>
      <MostrarLink link={link} {...GESTAO} />
    </>
  );
}

export function Academia({ a, academias, planos, aula, recado }) {
  const router = useRouter();
  const [link, setLink] = useState("");
  const { pede, erro, indo } = usePedido();
  const plano = (mudou) => pede(() => darPlano({ academia: a.id, dia: a.venceDia, ...mudou }), () => router.refresh());
  const s = a.situacao;
  return (
    <div className={e.linha}>
      <div className={e.quem}><b>{a.nome}</b><span className={`${e.mut} ${e.peq}`}>{a.tvs} {a.tvs === 1 ? "TV" : "TVs"}, {a.contas} {a.contas === 1 ? "conta" : "contas"}<br />{aula}</span>{!a.gestao && <><br /><span className={e.atento}>Esperando a gestão abrir o link</span></>}{s.espera && <><br /><span className={e.atento}>{s.espera} dias de teste, esperando a primeira TV</span></>}{(s.tipo === "acabou" || s.tipo === "pausada") && <><br /><b className={e.ruim}>{s.tipo === "pausada" ? "Pausada: o teste acabou" : `Teste acabou${s.pausaEm ? `. Pausa em ${dataBR(s.pausaEm)}` : ""}`}</b></>}</div>
      <div className={e.agendar}>
        <label className={e.campo}>Plano<select className={e.fld} value={a.planoId || (s.ate ? "teste" : "isenta")} disabled={indo} aria-label={`Plano: ${a.nome}`} onChange={(ev) => plano({ plano: ev.target.value })}><option value="teste">Teste grátis</option><option value="isenta">Isenta</option>{planos.filter((p) => !p.reservadoId || p.reservadoId === a.id).map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>
        {s.ate && <label className={e.campo}>Teste até<input key={s.ate} className={e.fld} type="date" defaultValue={s.ate} disabled={indo} aria-label={`Teste até: ${a.nome}`} onBlur={(ev) => ev.target.value && ev.target.value !== s.ate && plano({ plano: "teste", ate: ev.target.value })} /></label>}
        {a.planoId && <label className={e.campo}>Vence no dia<select className={e.fld} value={a.venceDia} disabled={indo} aria-label={`Vencimento: ${a.nome}`} onChange={(ev) => plano({ plano: a.planoId, dia: ev.target.value })}>{Array.from({ length: 28 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label>}
      </div>
      <button type="button" className={e.btn} disabled={indo} aria-label={`Link da gestão: ${a.nome}`} onClick={() => pede(() => gerarGestao({ id: a.id }), (r) => setLink(r.link))}>Link da gestão</button>
      <Janela botao="Dados" rotulo={`Dados: ${a.nome}`} titulo={`Dados da ${a.nome}`} mandar={(d) => guardarDadosDa({ ...d, academia: a.id })}><CamposDeDados atual={a.dados} /><Indicada academias={academias.filter((x) => x.id !== a.id)} atual={a.indicadaPor} /></Janela>
      {recado && <a className={e.pri} href={zap(a.dados.contato, recado)} target="_blank" rel="noreferrer" aria-label={`Chamar no WhatsApp: ${a.nome}`}>Chamar no WhatsApp</a>}
      <p className={e.erro} role="alert">{erro}</p>
      <MostrarLink link={link} {...GESTAO} />
    </div>
  );
}

// UNI-09
export function Senha() {
  const [link, setLink] = useState("");
  const { pede, erro, indo } = usePedido();
  const mandar = (ev) => { ev.preventDefault(); const email = new FormData(ev.currentTarget).get("email"); pede(() => gerarSenha({ email }), (r) => setLink(r.link)); };
  return (
    <form className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }} onSubmit={mandar}>
      <div><h2>Nova senha para quem está em mais de uma unidade</h2><p className={`${e.mut} ${e.peq}`}>A gestão de uma unidade não gera esse link sozinha, para não entrar na outra. Confirme com a pessoa antes de mandar.</p></div>
      <div className={e.duplo} style={{ alignItems: "end" }}>
        <label className={e.campo}>E-mail da conta<input className={e.fld} type="email" name="email" required autoComplete="off" /></label>
        <button className={e.btn} disabled={indo}>{indo ? "Aguarde…" : "Gerar link"}</button>
      </div>
      <p className={e.erro} role="alert">{erro}</p>
      <MostrarLink link={link} titulo="Link de nova senha" mensagem="Crie sua nova senha:" texto="Mande só para essa pessoa: quem abrir troca a senha da conta. Vale 24 horas e uma única vez." />
    </form>
  );
}
