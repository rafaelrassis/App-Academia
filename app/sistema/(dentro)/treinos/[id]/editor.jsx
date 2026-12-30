"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ajustar, completo, contarMudancas, explicaRitmo, FORMATOS, frase, LIMITE, mesmoConteudo, mudouEstrutura, novoBloco, novoExercicio, paraConferir, problema, resumoBloco, RITMO, semMarca, travar, usarSalvos } from "../../../../../lib/treino.js";
import { arquivar, desfazer, enviar, salvarBloco, usosDoBloco } from "../acoes";
import { equipamento, nomeEquip } from "../../../../../lib/equipamento.js";
import { chaveFoto } from "../../../../../lib/foto.js";
import Icone from "../icone";
import IconeEquip from "../equip";
import EscolherIcone from "./escolher-icone";
import Salvos from "./salvos";
import Usos from "./usos";
import { Cadeado, Era, EscolherTrava } from "./travas";
import { useSalvamento } from "./salvamento";
import Passos from "../../passos";
import e from "../../../sistema.module.css";

const trocar = (l, n, d) => { const c = [...l]; c.splice(n + d, 0, ...c.splice(n, 1)); return c; };
const mudarEm = (l, id, dados) => l.map((x) => (x.id === id ? { ...x, ...dados } : x));

export default function Editor({ inicial, contaId, gestao, envia, mudouInicial, enviado, tvs, modalidades, exercicios, pdf, validar, fotosIniciais }) {
  const [fotos, setFotos] = useState(fotosIniciais); // chave do nome → id da imagem (spec 13)
  const { doc, mudar: mudarDoc, status, mudou, escolher, tentarJa, versao } = useSalvamento(inicial, contaId, mudouInicial);
  const router = useRouter();
  const [so, setSo] = useState(null); // iniciar só este bloco, depois de salvar (AUL-36)
  const [indo, setIndo] = useState(false); // clicou em enviar ou revisar: espera salvar e segue
  const [feito, setFeito] = useState(null); // último envio direto, para o Desfazer (ENV-13)
  const [arq, acaoArquivar, arquivando] = useActionState(arquivar, null);
  const [aberto, setAberto] = useState(() => { // TRE-08; a gestão já cai na mudança para conferir (INI-04)
    const b = (gestao && inicial.blocos.find((x) => contarMudancas([x]))) || (inicial.blocos.length === 1 && inicial.blocos[0]);
    return b ? b.id : null;
  });
  const [aviso, setAviso] = useState(null);
  const [tirando, setTirando] = useState(null);
  const [mod, setMod] = useState(null); // texto da modalidade enquanto a pessoa digita
  const focar = useRef(null);
  const dlgTirar = useRef(null);
  const dlgArquivar = useRef(null);
  const [usando, setUsando] = useState(false); // lista de blocos salvos aberta
  const [icone, setIcone] = useState(null); // exercício com a escolha de ícone aberta: { b, x }
  const [guardando, setGuardando] = useState(false);
  const [troca, setTroca] = useState(null); // bloco salvo com o mesmo nome, à espera do sim
  const dlgTroca = useRef(null);
  const [usos, setUsos] = useState(null); // bloco salvo a atualizar nos treinos: { bloco, lista? } (BLO-18)
  const emConflito = status.tipo === "conflito";
  const naTV = enviado && tvs.length > 0;
  const antiga = naTV && !mesmoConteudo(doc, enviado); // ENV-10
  const fotoDe = (x) => fotos[chaveFoto(x.nome)];
  const mudar = (fn) => { setFeito(null); mudarDoc(fn); };

  // ENV-11, 12 e 14: direto só se a TV já mostra o treino e mudaram apenas textos.
  async function seguir() {
    if (so) return router.push(`/sistema/aulas/nova?treino=${inicial.id}&bloco=${encodeURIComponent(so)}`);
    if (!antiga || mudouEstrutura(doc.blocos, enviado.blocos)) return router.push(`/sistema/treinos/${inicial.id}/revisar`);
    let r;
    try { r = await enviar({ id: inicial.id, versao: versao(), tvs: [] }); } catch { r = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    setIndo(false);
    if (r.erro) setAviso({ texto: r.erro }); else setFeito(r);
  }
  async function voltarEnvio() {
    const f = feito;
    setFeito(null);
    let r;
    try { r = await desfazer({ id: inicial.id, envio: f.envio, anterior: f.anterior }); } catch { r = null; }
    if (!r) { setFeito(f); setAviso({ texto: "Não deu para desfazer agora. Tente de novo." }); return; }
    setAviso(r.erro ? { texto: r.erro } : { ok: true, texto: "A versão anterior voltou para a TV. O que você editou continua aqui." });
  }
  const espera = useRef(false);
  useEffect(() => {
    if (!indo) { espera.current = false; return; }
    if (status.tipo === "salvando" || espera.current) return;
    if (status.tipo !== "salvo") { setIndo(false); setSo(null); return; }
    espera.current = true; // uma vez por clique
    seguir();
  });

  // Depois de mover, adicionar ou validar, o foco vai para o lugar certo.
  useEffect(() => {
    if (!focar.current) return;
    const alvos = focar.current.map((id) => document.getElementById(id));
    focar.current = null;
    alvos.find((x) => x && !x.disabled)?.focus();
  });

  const mudarBlocos = (fn) => { setAviso(null); mudar((d) => ({ ...d, blocos: fn(d.blocos) })); };
  const mudarBloco = (id, dados) => mudarBlocos((bs) => mudarEm(bs, id, dados));
  const mudarExs = (id, fn) => mudarBlocos((bs) => bs.map((b) => (b.id === id ? { ...b, exercicios: fn(b.exercicios) } : b)));
  const mudarEx = (b, x, fn) => { focar.current = [`presc-${x.id}`]; mudarExs(b.id, (l) => l.map((y) => (y.id === x.id ? fn(y) : y))); };
  const voltarEra = (b, x) => mudarEx(b, x, (y) => ({ ...semMarca(y), prescricao: y.era }));

  function usar(salvos) {
    const novos = usarSalvos(doc.blocos, salvos);
    mudarBlocos(() => novos);
    setAberto(null);
    focar.current = [`abre-${novos[novos.length - salvos.length].id}`];
    setAviso({ ok: true, texto: salvos.length === 1 ? "Bloco adicionado no fim do treino." : `${salvos.length} blocos adicionados no fim do treino.` });
  }
  // BLO-02, 05 e 06
  async function guardarBloco(b, substituir) {
    if (!completo(b)) return setAviso({ texto: "Dê um nome ao bloco e a todos os exercícios antes de salvar o bloco." });
    setAviso(null);
    setGuardando(true);
    let r;
    try { r = await salvarBloco({ bloco: b, substituir }); } catch { r = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    setGuardando(false);
    if (r.existe) { setTroca({ ...r.existe, bloco: b }); dlgTroca.current.showModal(); return; }
    if (r.trocou) try {
      const u = await usosDoBloco({ id: r.id, menos: inicial.id });
      if (u.usos?.length) setUsos({ bloco: { id: r.id, nome: b.nome.trim() }, lista: u.usos });
    } catch { /* dá para abrir depois, em Usar bloco salvo */ }
    setAviso(r.erro ? { texto: r.erro } : { ok: true, texto: r.trocou ? "Bloco salvo atualizado." : "Bloco salvo. Ele aparece em Usar bloco salvo, para toda a equipe." });
  }
  function mudarTrava(b, nivel) {
    if (nivel && !completo(b)) return setAviso({ texto: "Dê um nome ao bloco e a todos os exercícios antes de travar." });
    mudarBlocos((bs) => bs.map((x) => (x.id === b.id ? travar(x, nivel) : x)));
  }
  const setas = (id, n, total, nome, mover) => [["cima", -1, "Subir"], ["baixo", 1, "Descer"]].map(([icone, d, verbo]) => (
    <button
      key={icone} type="button" id={`${icone}-${id}`} className={e.ico} aria-label={`${verbo} ${nome}`} disabled={d < 0 ? n === 0 : n === total - 1}
      onClick={() => { focar.current = [`${icone}-${id}`, `${d < 0 ? "baixo" : "cima"}-${id}`]; mover((l) => trocar(l, n, d)); }}
    ><Icone nome={icone} /></button>
  ));

  function novoBlocoNoFim() {
    const b = novoBloco();
    mudarBlocos((bs) => [...bs, b]);
    setAberto(b.id);
    focar.current = [`nome-${b.id}`];
  }
  function confirmarTirar() {
    const n = doc.blocos.findIndex((b) => b.id === tirando.id);
    focar.current = [`abre-${doc.blocos[n + 1]?.id}`, `abre-${doc.blocos[n - 1]?.id}`, "novo-bloco"];
    mudarBlocos((bs) => bs.filter((b) => b.id !== tirando.id));
    dlgTirar.current.close();
  }
  // TRE-14 e TRE-15
  function soEste(b) {
    const p = problema(doc);
    if (p) return apontar(p);
    setAviso(null); tentarJa(); setSo(b.id); setIndo(true);
  }
  function revisar() {
    const p = problema(doc);
    if (!p) { setAviso(null); tentarJa(); setIndo(true); return; }
    apontar(p);
  }
  function apontar(p) {
    const b = doc.blocos[p.bloco];
    if (b) setAberto(b.id);
    focar.current = [p.exercicio !== undefined ? `nome-${b.exercicios[p.exercicio].id}` : b ? (b.nome.trim() ? `novo-ex-${b.id}` : `nome-${b.id}`) : p.erro.includes("bloco") ? "novo-bloco" : "nome-treino"];
    setAviso({ texto: p.erro });
  }

  // Veio de "Enviar" fora da edição, e falta algo no treino.
  const pronto = status.tipo !== "carregando";
  useEffect(() => {
    const p = validar && pronto && problema(doc);
    if (p) apontar(p);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pronto]);

  const noIcone = (icone && doc.blocos.find((b) => b.id === icone.b)?.exercicios.find((x) => x.id === icone.x)) || { nome: "" };
  const quem = emConflito && status.por.split(" ")[0];
  const SITUACAO = { carregando: "Carregando…", salvo: "Salvo automaticamente", salvando: "Salvando…", falha: "Não salvou. Vamos tentar de novo, e o texto está guardado neste aparelho.", erro: status.texto, conflito: "Outra versão deste treino foi salva. Escolha no alto da tela qual fica." };

  return (
    <div className={e.editor}>
      <p><Link className={e.lk} href="/sistema/treinos">Voltar para Treinos</Link></p>
      <div className={e.cab} style={{ marginBottom: 0 }}><h1>Editar treino</h1></div>
      <Passos em={0} />
      {emConflito && (
        <section className={e.conflito} role="alert">
          <h2>{status.eu ? "Você mudou este treino em outro lugar" : `${quem} mudou este treino`}</h2>
          <p>O que você digitou continua aqui, mas ainda não foi salvo. Escolha qual versão fica. A outra se perde.</p>
          <div className={e.lin}>
            <button type="button" className={e.btn} onClick={() => { setMod(null); escolher(false); }}>{status.eu ? "Usar a outra versão" : `Usar a versão de ${quem}`}</button>
            <button type="button" className={e.btn} onClick={() => escolher(true)}>Ficar com a minha</button>
          </div>
        </section>
      )}
      <fieldset className={e.tudo} disabled={status.tipo === "carregando"}>
      {pdf}
      <section className={`${e.cx} ${e.duplo}`}>
        <label className={e.campo}>Nome<input id="nome-treino" className={e.fld} maxLength={LIMITE.nome} autoComplete="off" value={doc.nome} onChange={(ev) => { const nome = ev.target.value; setAviso(null); mudar((d) => ({ ...d, nome })); }} /></label>
        <label className={e.campo}>Modalidade
          <input
            className={e.fld} list="mods" maxLength={LIMITE.modalidade} autoComplete="off" value={mod ?? doc.modalidade}
            onChange={(ev) => setMod(ev.target.value)}
            onBlur={() => { if (mod !== null && mod !== doc.modalidade) { const modalidade = mod.trim() || "Geral"; mudar((d) => ({ ...d, modalidade })); } setMod(null); }}
          />
        </label>
        <datalist id="exs">{exercicios.map((x) => <option key={x} value={x} />)}</datalist>
        <datalist id="mods">{modalidades.map((m) => <option key={m} value={m} />)}</datalist>
      </section>

      {doc.blocos.map((b, n) => {
        const nome = b.nome.trim() || `bloco ${n + 1}`;
        const ab = aberto === b.id;
        const preso = !!b.trava && !gestao; // BLO-11: a trava nunca limita a gestão
        const mudancas = contarMudancas([b]);
        return (
          <section key={b.id} className={e.bloco}>
            <div className={e.blocoTopo}>
              <button type="button" id={`abre-${b.id}`} className={e.abre} aria-expanded={ab} aria-controls={`corpo-${b.id}`} onClick={() => setAberto(ab ? null : b.id)}>
                <b>{b.nome.trim() || "Bloco sem nome"}<Cadeado nivel={b.trava} /></b>
                <span className={`${e.mut} ${e.peq}`}>{resumoBloco(b)}{mudancas > 0 && <span className={e.alerta}>, {gestao ? paraConferir(mudancas) : mudancas === 1 ? "1 mudança" : `${mudancas} mudanças`}</span>}</span>
              </button>
              {setas(b.id, n, doc.blocos.length, nome, mudarBlocos)}
              {(!preso || b.solto) && <button type="button" className={e.ico} aria-label={`Remover ${nome}`} onClick={() => { setTirando({ id: b.id, nome }); dlgTirar.current.showModal(); }}><Icone nome="tirar" /></button>}
            </div>
            {ab && preso && (
              <div id={`corpo-${b.id}`} className={e.corpo}>
                <p className={`${e.mut} ${e.peq}`}>Travado pela gestão. Você pode mudar {b.trava === "base" ? "a carga, as repetições e a ordem do bloco" : "só a ordem do bloco"}{b.solto ? ", ou remover do treino" : ""}.</p>
                {b.exercicios.map((x) => (
                  <div key={x.id} className={`${e.ex} ${e.preso}`} role="group" aria-label={x.nome}>
                    <span><IconeEquip k={equipamento(x)} /> {x.nome}</span>
                    {b.trava === "base"
                      ? <input id={`presc-${x.id}`} className={e.fld} aria-label={`Séries, repetições e carga de ${x.nome}`} maxLength={LIMITE.prescricao} autoComplete="off" value={x.prescricao} onChange={(ev) => mudarExs(b.id, (l) => l.map((y) => (y.id === x.id ? ajustar(y, ev.target.value) : y)))} />
                      : <b>{x.prescricao}</b>}
                    <Era x={x} voltar={b.trava === "base" ? () => voltarEra(b, x) : null} />
                  </div>
                ))}
                {envia && <div className={e.lin}><button type="button" className={e.btn} disabled={emConflito || indo} onClick={() => soEste(b)}>Iniciar só este bloco</button></div>}
              </div>
            )}
            {ab && !preso && (
              <div id={`corpo-${b.id}`} className={e.corpo}>
                <div className={e.trio}>
                  <label className={e.campo}>Nome do bloco<input id={`nome-${b.id}`} className={e.fld} maxLength={LIMITE.bloco} autoComplete="off" value={b.nome} onChange={(ev) => mudarBloco(b.id, { nome: ev.target.value })} /></label>
                  <label className={e.campo}>Formato<select className={e.fld} value={b.formato} onChange={(ev) => mudarBloco(b.id, { formato: ev.target.value, forca: undefined, descanso: undefined })}>{FORMATOS.map((f) => <option key={f}>{f}</option>)}</select></label>
                  <label className={e.campo}>Minutos
                    <input className={e.fld} inputMode="numeric" autoComplete="off" placeholder="Livre" value={b.minutos ?? ""} onChange={(ev) => mudarBloco(b.id, { minutos: Math.min(Number(ev.target.value.replace(/\D/g, "").slice(0, 3)), LIMITE.minutos) || null })} />
                  </label>
                </div>
                {RITMO[b.formato] && ( // TRE-25
                  <>
                    <div className={e.lin} style={{ alignItems: "flex-end" }}>
                      {[["forca", "Força"], ...(b.formato === "Tabata" ? [["descanso", "Descanso"]] : [])].map(([k, nome]) => (
                        <label key={k} className={e.campo} style={{ flex: "0 1 150px", minWidth: 0 }}>{nome} (segundos)
                          <input className={e.fld} inputMode="numeric" autoComplete="off" placeholder={b.formato === "EMOM" ? "60" : k === "forca" ? "20" : "10"} value={b[k] ?? ""} onChange={(ev) => mudarBloco(b.id, { [k]: Math.min(Number(ev.target.value.replace(/\D/g, "").slice(0, 3)), RITMO[b.formato]) || undefined })} />
                        </label>
                      ))}
                    </div>
                    <p className={`${e.mut} ${e.peq}`}>{explicaRitmo(b)}</p>
                  </>
                )}
                <p className={`${e.mut} ${e.peq}`}>Para mostrar a cadência na TV, escreva cad 2-1-2 depois das repetições.</p>
                {b.formato === "EMOM" && <p className={`${e.mut} ${e.peq}`}>Comece cada exercício com MIN 1, MIN 2… e a TV destaca o do minuto.</p>}
                {b.exercicios.map((x, k) => (
                  <div key={x.id} className={e.ex} role="group" aria-label={`Exercício ${k + 1}`}>
                    <button type="button" id={`eq-${x.id}`} className={e.ico} aria-label={`Imagem e ícone do exercício ${k + 1}: ${nomeEquip(equipamento(x))}${fotoDe(x) ? ", com imagem" : ""}`} onClick={() => setIcone({ b: b.id, x: x.id })}>{fotoDe(x) ? <img className={e.mini2} src={`/sistema/tv/imagem/${fotoDe(x)}`} alt="" loading="lazy" /> : <IconeEquip k={equipamento(x)} />}</button>
                    <input id={`nome-${x.id}`} className={e.fld} list="exs" aria-label="Exercício" placeholder="Exercício" maxLength={LIMITE.exercicio} autoComplete="off" value={x.nome} onChange={(ev) => mudarExs(b.id, (l) => mudarEm(l, x.id, { nome: ev.target.value }))} />
                    <input id={`presc-${x.id}`} className={e.fld} aria-label="Séries, repetições e carga" placeholder="4 × 10 · 90s" maxLength={LIMITE.prescricao} autoComplete="off" value={x.prescricao} onChange={(ev) => mudarExs(b.id, (l) => l.map((y) => (y.id === x.id ? { ...semMarca(y), prescricao: ev.target.value } : y)))} />
                    <div className={e.setas}>
                      {setas(x.id, k, b.exercicios.length, x.nome || `exercício ${k + 1}`, (fn) => mudarExs(b.id, fn))}
                      <button type="button" className={e.ico} aria-label={`Remover ${x.nome || `exercício ${k + 1}`}`} onClick={() => { focar.current = [`novo-ex-${b.id}`]; mudarExs(b.id, (l) => l.filter((y) => y.id !== x.id)); }}><Icone nome="tirar" /></button>
                    </div>
                    <Era x={x} gestao voltar={() => voltarEra(b, x)} aceitar={() => mudarEx(b, x, semMarca)} />
                  </div>
                ))}
                <div className={e.lin}>
                <button
                  type="button" id={`novo-ex-${b.id}`} className={e.btn} disabled={b.exercicios.length >= LIMITE.exercicios}
                  onClick={() => { const x = novoExercicio(); focar.current = [`nome-${x.id}`]; mudarExs(b.id, (l) => [...l, x]); }}
                >Adicionar exercício</button>
                <button type="button" className={e.btn} disabled={guardando} onClick={() => guardarBloco(b)}>{guardando ? "Aguarde…" : "Salvar bloco"}</button>
                {envia && <button type="button" className={e.btn} disabled={emConflito || indo} onClick={() => soEste(b)}>Iniciar só este bloco</button>}
                </div>
                {gestao && <EscolherTrava id={`trava-${b.id}`} nivel={b.trava} mudar={(v) => mudarTrava(b, v)} />}
              </div>
            )}
          </section>
        );
      })}
      <div className={e.lin}>
        <button type="button" id="novo-bloco" className={e.btn} disabled={doc.blocos.length >= LIMITE.blocos} onClick={novoBlocoNoFim}>Adicionar bloco</button>
        <button type="button" className={e.btn} onClick={() => { setAviso(null); setUsando(true); }}>Usar bloco salvo</button>
        <button type="button" className={e.btn} onClick={() => dlgArquivar.current.showModal()}>Arquivar treino</button>
      </div>
      </fieldset>

      <div className={e.barra}>
        <div className={e.quem}>
          {aviso && <p role="alert" className={aviso.ok ? undefined : e.erro}>{aviso.texto}</p>}
          {feito && <p role="status">Enviado. {frase(feito.tvs, "já mostra", "já mostram")} a mudança.</p>}
          {status.travado && <p>A gestão travou parte deste treino, então ela ficou como estava.</p>}
          {!aviso && antiga && <p>{frase(tvs, "ainda mostra", "ainda mostram")} o treino antigo.</p>}
          <p role="status" className={`${e.peq} ${["falha", "erro"].includes(status.tipo) ? e.erro : e.mut}`}>{SITUACAO[status.tipo]}{status.tipo === "salvo" && mudou ? `. ${mudou}` : ""}</p>
        </div>
        {status.tipo === "falha" && <button type="button" className={e.btn} onClick={tentarJa}>Tentar agora</button>}
        {feito?.anterior && <button type="button" className={e.btn} onClick={voltarEnvio}>Desfazer</button>}
        {envia ? <button type="button" className={e.pri} disabled={emConflito || indo || status.tipo === "carregando"} onClick={revisar}>{indo ? "Aguarde…" : "Enviar para a TV"}</button> : <p className={`${e.mut} ${e.peq}`}>Quem dá aula envia para a TV.</p>}
      </div>

      {icone && <EscolherIcone
        x={noIcone} foto={fotoDe(noIcone)} mudouFoto={(id) => setFotos((f) => ({ ...f, [chaveFoto(noIcone.nome)]: id }))}
        escolher={(eq) => mudarExs(icone.b, (l) => mudarEm(l, icone.x, { eq }))}
        fechar={() => { focar.current = [`eq-${icone.x}`]; setIcone(null); }}
      />}
      {usando && <Salvos gestao={gestao} cabem={LIMITE.blocos - usarSalvos(doc.blocos, []).length} usar={usar} atualizar={(bloco) => setUsos({ bloco })} fechar={() => setUsando(false)} />}
      {usos && <Usos key={usos.bloco.id} {...usos} envia={envia} menos={inicial.id} fechar={() => setUsos(null)} />}
      <dialog ref={dlgTroca} className={e.dlg} aria-labelledby="troca-t">
        <form method="dialog">
          <h2 id="troca-t">Substituir o bloco salvo?</h2>
          <p className={e.mut}>Já existe o bloco {troca?.nome}, salvo por {troca?.por}. Depois você escolhe em quais treinos ele também muda.</p>
          <div className={e.lin}><button className={e.btn}>Cancelar</button><button type="button" className={e.pri} onClick={() => { dlgTroca.current.close(); guardarBloco(troca.bloco, troca.id); }}>Substituir</button></div>
        </form>
      </dialog>
      <dialog ref={dlgTirar} className={e.dlg} aria-labelledby="tirar-t">
        <form method="dialog">
          <h2 id="tirar-t">Remover {tirando?.nome}?</h2>
          <p className={e.mut}>Os exercícios dele saem junto deste treino.</p>
          <div className={e.lin}><button className={e.btn}>Cancelar</button><button type="button" className={e.perigo} onClick={confirmarTirar}>Remover</button></div>
        </form>
      </dialog>
      <dialog ref={dlgArquivar} className={e.dlg} aria-labelledby="arq-t">
        <form action={acaoArquivar}>
          <h2 id="arq-t">Arquivar este treino?</h2>
          <p className={e.mut}>Ele sai da lista e fica em Arquivados. Dá para recuperar quando quiser.</p>
          <input type="hidden" name="id" value={inicial.id} />
          <p className={e.erro} role="alert">{arq?.erro}</p>
          <div className={e.lin}>
            <button type="button" className={e.btn} onClick={() => dlgArquivar.current.close()}>Cancelar</button>
            <button className={e.pri} disabled={arquivando || status.tipo !== "salvo"}>Arquivar</button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
