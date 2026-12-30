"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { datar, LIMITE_MESES, pularDias, repetirEm, segundaDe } from "../../../../../lib/meses.js";
import { lerMeses, lerPaginas } from "../../../../../lib/pdf.js";
import { dataCurta, DIAS, diaDaData } from "../../../../../lib/horario.js";
import { feriadosEntre } from "../../../../../lib/feriados.js";
import { LIMITE, resumoBloco } from "../../../../../lib/treino.js";
import { importar } from "../acoes";
import { TIPOS_DOC } from "../../../../../lib/documento.js";
import FormatoNovo from "../formato-novo";
import AjudaPdf from "../ajuda-pdf";
import { andamento } from "../andamento";
import { passagem } from "../passagem";
import e from "../../../sistema.module.css";

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const depois = (data, n) => new Date(Date.parse(`${data}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const proximaSegunda = (data) => (diaDaData(data) === 0 ? data : depois(segundaDe(data), 7));

export default function Importar({ hoje, ocupados, tvs, modalidades, horario, feriados = [], reuso = null }) {
  const [lido, setLido] = useState(reuso && { ...reuso, tipo: "reuso", treinos: reuso.treinos.map((t) => ({ ...t, dia: diaDaData(t.datas[0]) })) });
  const [lendo, setLendo] = useState(false);
  const [passo, setPasso] = useState("");
  const [erro, setErro] = useState("");
  const [doc, setDoc] = useState(null); // o arquivo lido, para enviar se o formato for novo
  const [op, setOp] = useState({ inicio: reuso ? proximaSegunda(hoje) : "", ate: "", treinaEm: [0, 1, 2, 3, 4] });
  const [trocas, setTrocas] = useState({}); // data escolhida à mão, por posição
  const [marcas, setMarcas] = useState({}); // marcado ou não à mão, por posição
  const [pulos, setPulos] = useState({}); // feriado pulado ou não à mão, por data (PDF-36)
  const [mod, setMod] = useState(reuso?.modalidade ?? "");
  const [nasTVs, setNasTVs] = useState([]);
  const [[ini, fim], setHoras] = useState(horario);
  const [antigos, setAntigos] = useState(false); // PDF-32
  const [umBloco, setUmBloco] = useState(false); // ENV-22
  const [indo, setIndo] = useState(false);
  const [feito, setFeito] = useState(null);
  const vez = useRef(0);

  const ler = async (arquivo) => {
    if (!arquivo) return;
    const minha = ++vez.current;
    setLido(null); setErro(""); setFeito(null); setTrocas({}); setMarcas({}); setPulos({}); setAntigos(false); setLendo(true); setPasso(""); setDoc(null);
    const p = await lerPaginas(arquivo, () => minha !== vez.current, hoje, (n, de, k) => minha === vez.current && setPasso(andamento(n, de, k)));
    if (minha !== vez.current) return;
    const r = p.erro ? p : lerMeses(p.linhas, hoje);
    setLendo(false);
    if (r.erro) { setErro(r.erro); if (r.novo) setDoc(arquivo); return; }
    setDoc(arquivo);
    setOp((o) => ({ ...o, inicio: r.mes > hoje ? proximaSegunda(r.mes) : proximaSegunda(hoje), ate: "" }));
    setLido({ ...r, arquivo: arquivo.name });
  };
  useEffect(() => { const a = passagem.arquivo; passagem.arquivo = null; if (a) ler(a); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const deNovo = lido?.tipo === "reuso";
  const escritas = deNovo ? repetirEm(lido.treinos, op.inicio) : lido ? datar({ tipo: lido.tipo, dias: lido.treinos }, op) : [];
  // Os marcados no Calendário já vêm pulados, menos quando o arquivo traz a data escrita. Os nacionais só entram se a pessoa quiser.
  const futuras = escritas.flat().filter((d) => d >= hoje).sort(), treina = new Set(futuras.map(diaDaData));
  const pula = (d) => pulos[d] ?? (feriados.includes(d) && lido?.tipo !== "datas");
  const feriadosAte = (ate) => {
    const nomes = new Map(feriadosEntre(futuras[0], ate).map((f) => [f.data, f.nome]));
    return [...new Set([...feriados, ...nomes.keys()])].filter((d) => d >= futuras[0] && d <= ate && treina.has(diaDaData(d))).sort().map((data) => ({ data, nome: nomes.get(data) ?? "Feriado", marcado: feriados.includes(data) }));
  };
  // Pular empurra o fim, que pode alcançar outro feriado.
  let folgas = [], datas = escritas;
  for (let ate = futuras.at(-1), antes = ""; ate && ate !== antes;) {
    antes = ate;
    folgas = feriadosAte(ate);
    datas = pularDias(escritas.map((l) => l.filter((d) => d >= hoje)), new Set(folgas.map((f) => f.data).filter(pula)));
    ate = datas.flat().sort().at(-1);
  }
  const pulou = folgas.some((f) => pula(f.data)), noFim = (l) => l.filter((d) => !op.ate || d <= op.ate || l.length === 1); // o ciclo respeita o "Repetir até"
  datas = pulou ? escritas.map((l, i) => [...l.filter((d) => d < hoje), ...noFim(datas[i])]) : escritas;
  const linhas = (lido?.treinos ?? []).map((t, i) => {
    const todas = trocas[i] ? [trocas[i]] : datas[i], vale = todas.filter((d) => d >= hoje);
    const passou = !vale.length && todas.length > 0, uma = vale.length === 1 || (passou && todas.length === 1), dia = vale[0] ?? todas[0];
    const base = uma ? t.titulo : [t.rotulo, t.titulo].filter(Boolean).join(" · ") || (t.dia !== null ? DIAS[t.dia] : "Treino");
    const nome = uma ? (base ? `${base} · ${dia.slice(8)}/${dia.slice(5, 7)}` : dataCurta(dia)) : base;
    const repetida = vale.find((d) => ocupados[d]);
    return { ...t, i, vale, era: todas, nome, repetida, passou, vai: vale.length > 0 ? marcas[i] ?? !repetida : passou && (marcas[i] ?? antigos) };
  });
  const vao = linhas.filter((l) => l.vai), todasDatas = vao.flatMap((l) => l.vale).sort(), velhos = linhas.filter((l) => l.passou).length;

  const mandar = async (ev) => {
    ev.preventDefault();
    setIndo(true); setErro("");
    let r;
    try {
      r = await importar({ arquivo: lido.arquivo, modalidade: mod, tvs: nasTVs, umBloco, ini, fim, itens: vao.map((l) => ({ nome: l.nome, texto: l.texto, blocos: l.blocos, datas: l.vale, semDia: l.passou, era: l.era, conferido: l.conferido })) });
    } catch { r = { erro: "Sem resposta do servidor. Antes de tentar de novo, veja em Importações feitas se ela já entrou." }; }
    setIndo(false);
    if (r.erro) return setErro(r.erro);
    setFeito({ ...r, de: todasDatas[0], ate: todasDatas.at(-1), nomes: tvs.filter((t) => nasTVs.includes(t.id)).map((t) => t.nome) }); setLido(null);
    window.scrollTo(0, 0);
  };

  const campo = (k) => (ev) => { const v = ev.target.value; setTrocas({}); setMarcas({}); setOp((o) => ({ ...o, [k]: v })); };
  return (
    <>
      {feito && (
        <section className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }} role="status">
          <h2>{feito.treinos === 1 ? "1 treino pronto" : `${feito.treinos} treinos prontos`}</h2>
          {feito.de ? <p>De {dataCurta(feito.de)} a {dataCurta(feito.ate)}. No dia, o treino aparece no Início{feito.nomes.length ? " e sozinho nas TVs" : ""}.</p> : <p>Eles estão em Treinos, sem dia marcado. Marque o dia no Calendário ou envie direto para a TV.</p>}
          {feito.ocupados.length > 0 && <p>Ficou o que já estava programado em: {feito.ocupados.map((o) => `${o.tv}, ${dataCurta(o.data)}`).join("; ")}.</p>}
          <div className={e.lin}><Link className={e.pri} href="/sistema/treinos/conferir">Conferir em sequência</Link><Link className={e.btn} href="/sistema/treinos">Ver os treinos</Link></div>
        </section>
      )}
      {reuso ? <p><Link className={e.lk} href="/sistema/treinos/importar">Importar um arquivo</Link></p> : <section className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }}>
        <label className={e.campo}>{lido || feito ? "Ler outro arquivo" : "PDF, Excel ou foto"}<input className={e.fld} style={{ padding: 10 }} type="file" accept={TIPOS_DOC.join()} onChange={(ev) => ler(ev.target.files[0])} /></label>
        <p className={`${e.mut} ${e.peq}`}>Cada treino precisa começar com a data (04/01), o dia da semana (Segunda) ou um nome (Treino A). Tabela com um dia por coluna também serve. O arquivo é lido só neste aparelho. Foto: de frente, com luz, texto impresso.</p>
        {lendo && <div className={e.lin} style={{ justifyContent: "space-between" }}><p role="status">{passo || "Lendo o arquivo…"}</p><button type="button" className={e.btn} onClick={() => { vez.current++; setLendo(false); }}>Cancelar</button></div>}
        {!lido && <p className={e.erro} role="alert">{erro}</p>}
        {!lido && !feito && doc && <FormatoNovo key={`${doc.name}-${doc.lastModified}`} arquivo={doc} />}
        <AjudaPdf />
      </section>}
      {lido && (
        <form className={e.pilha} onSubmit={mandar}>
          <section className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }}>
            <h2>{deNovo ? `Usar de novo: ${lido.arquivo}` : plural(lido.treinos.length, "treino encontrado", "treinos encontrados")}</h2>
            {deNovo && (
              <>
                <p>São {plural(lido.treinos.length, "treino", "treinos")}, do jeito que estão hoje. Entram como cópias, cada uma no mesmo dia da semana.</p>
                <label className={e.campo}>Começa em<input type="date" required className={e.fld} min={hoje} value={op.inicio} onChange={campo("inicio")} /></label>
                {lido.vazios > 0 && <p className={`${e.mut} ${e.peq}`}>{plural(lido.vazios, "treino sem data ficou", "treinos sem data ficaram")} de fora.</p>}
              </>
            )}
            {!deNovo && lido.vazios > 0 && <p className={`${e.mut} ${e.peq}`}>{plural(lido.vazios, "dia sem exercício ficou", "dias sem exercício ficaram")} de fora.</p>}
            {!deNovo && lido.tipo !== "datas" && (
              <>
                <p>O arquivo não traz datas. Diga quando começa:</p>
                <div className={e.duplo}>
                  <label className={e.campo}>Começa em<input type="date" required className={e.fld} min={hoje} value={op.inicio} onChange={campo("inicio")} /></label>
                  <label className={e.campo}>Repetir até (opcional)<input type="date" className={e.fld} min={op.inicio || hoje} value={op.ate} onChange={campo("ate")} /></label>
                </div>
                {lido.tipo === "ordem" && (
                  <fieldset className={e.quando}>
                    <legend>Dias de treino</legend>
                    {DIAS.map((d, i) => <label key={d} className={e.op}><input type="checkbox" checked={op.treinaEm.includes(i)} onChange={(ev) => { setTrocas({}); setMarcas({}); setOp((o) => ({ ...o, treinaEm: ev.target.checked ? [...o.treinaEm, i] : o.treinaEm.filter((x) => x !== i) })); }} />{d}</label>)}
                  </fieldset>
                )}
              </>
            )}
            {folgas.length > 0 && (
              <fieldset className={e.quando}>
                <legend>Pular feriados</legend>
                {folgas.map((f) => <label key={f.data} className={e.op} style={{ gridColumn: "1 / -1" }}><input type="checkbox" checked={pula(f.data)} onChange={(ev) => { const sim = ev.target.checked; setTrocas({}); setMarcas({}); setPulos((p) => ({ ...p, [f.data]: sim })); }} /><span className={e.quem} style={{ flexBasis: 0 }}><b>{f.nome}</b><span className={`${e.mut} ${e.peq}`}>{dataCurta(f.data)}{f.marcado ? ", marcado no Calendário" : ""}</span></span></label>)}
                <p className={`${e.mut} ${e.peq}`} style={{ gridColumn: "1 / -1" }}>O treino desse dia vai para o próximo dia de treino, e os seguintes andam junto.</p>
              </fieldset>
            )}
            <label className={e.campo}>Modalidade<input className={e.fld} list="imp-mods" maxLength={LIMITE.modalidade} autoComplete="off" placeholder="Geral" value={mod} onChange={(ev) => setMod(ev.target.value)} /></label>
            <datalist id="imp-mods">{modalidades.map((m) => <option key={m} value={m} />)}</datalist>
          </section>
          <section className={e.cx}>
            <h2>Confira os treinos</h2>
            {velhos > 0 && <label className={e.op} style={{ marginBlock: 12 }}><input type="checkbox" checked={antigos} onChange={(ev) => { setAntigos(ev.target.checked); setMarcas({}); }} />{velhos === 1 ? "Trazer também o treino de data que já passou, sem dia marcado" : `Trazer também os ${velhos} treinos de datas que já passaram, sem dia marcado`}</label>}
            {linhas.map((l) => (
              <div key={l.i} className={e.linha}>
                <label className={e.caixinha}><input type="checkbox" checked={l.vai} disabled={!l.vale.length && !l.passou} aria-label={`Importar ${l.nome}`} onChange={(ev) => setMarcas((m) => ({ ...m, [l.i]: ev.target.checked }))} /></label>
                <div className={e.quem}>
                  <b>{l.nome}</b>
                  <span className={`${e.mut} ${e.peq}`}>{l.vale.length > 1 ? `${l.vale.length} dias, de ${dataCurta(l.vale[0])} a ${dataCurta(l.vale.at(-1))}` : l.vale.length ? dataCurta(l.vale[0]) : l.passou ? l.vai ? "Essa data já passou, entra sem dia marcado" : "Essa data já passou" : deNovo ? "Cai antes do começo" : "Sem data"}</span>
                  {l.repetida && <span className={`${e.alerta} ${e.peq}`}>{dataCurta(l.repetida)} já tem {ocupados[l.repetida]}</span>}
                </div>
                {l.vale.length < 2 && <input type="date" className={`${e.fld} ${e.data}`} min={hoje} aria-label={`Data de ${l.nome}`} value={l.vale[0] ?? ""} onChange={(ev) => { const v = ev.target.value; setTrocas((t) => ({ ...t, [l.i]: v })); }} />}
                <details className={e.detalhe}>
                  <summary>{plural(l.blocos.length, "bloco", "blocos")}, {plural(l.blocos.reduce((n, b) => n + b.exercicios.length, 0), "exercício", "exercícios")}</summary>
                  {l.blocos.map((b) => <div key={b.id}><b>{b.nome}</b> <span className={`${e.mut} ${e.peq}`}>{resumoBloco(b)}</span><ul>{b.exercicios.map((x) => <li key={x.id}>{x.nome}{x.prescricao && x.prescricao !== x.nome ? `: ${x.prescricao}` : ""}</li>)}</ul></div>)}
                </details>
              </div>
            ))}
          </section>
          {tvs.length > 0 && (
            <section className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }}>
              <h2>Mostrar sozinho nas TVs</h2>
              <div className={e.opcoes}>{tvs.map((t) => <label key={t.id} className={e.op}><input type="checkbox" checked={nasTVs.includes(t.id)} onChange={(ev) => setNasTVs((l) => (ev.target.checked ? [...l, t.id] : l.filter((x) => x !== t.id)))} />{t.nome}</label>)}</div>
              {nasTVs.length > 0 && (
                <>
                  <div className={e.duplo}>
                    <label className={e.campo}>Das<input type="time" required className={e.fld} value={ini} onChange={(ev) => { const v = ev.target.value; setHoras(([, f]) => [v, f]); }} /></label>
                    <label className={e.campo}>Às<input type="time" required className={e.fld} value={fim} onChange={(ev) => { const v = ev.target.value; setHoras(([i]) => [i, v]); }} /></label>
                  </div>
                  <label className={e.op}><input type="checkbox" checked={umBloco} onChange={(ev) => setUmBloco(ev.target.checked)} /><span className={e.quem} style={{ flexBasis: 0 }}><b>Um bloco por vez</b><span className={`${e.mut} ${e.peq}`}>Letra maior na TV, trocando sozinho</span></span></label>
                  <p className={`${e.mut} ${e.peq}`}>Nesse período, o treino do dia vale no lugar da programação da semana, inclusive da Propaganda.</p>
                </>
              )}
            </section>
          )}
          <section className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }}>
            {vao.length > LIMITE_MESES.treinos && <p className={e.alerta}>Importe até {LIMITE_MESES.treinos} treinos por vez. Desmarque alguns.</p>}
            <p className={e.erro} role="alert">{erro}</p>
            <button className={e.pri} disabled={indo || !vao.length}>{indo ? "Criando…" : vao.length ? `Criar ${plural(vao.length, "treino", "treinos")}` : "Nenhum treino marcado"}</button>
            {doc && <FormatoNovo key={`${doc.name}-${doc.lastModified}`} arquivo={doc} errado />}
          </section>
        </form>
      )}
    </>
  );
}
