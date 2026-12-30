"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { aSeguir, avancada, comModo, minutos, MODOS, modoDe, noMinuto, passagem, relogio, tempos } from "../../../../../lib/aula.js";
import { cadencia, descansoDe, frase } from "../../../../../lib/treino.js";
import { comandar } from "../acoes";
import { useConsulta, useHora } from "../relogio";
import Quadro from "../../../quadro";
import e from "../../../sistema.module.css";

export default function Controle({ inicial, agora: comeco }) {
  const router = useRouter();
  const [aula, setAula] = useState(inicial);
  const [agora, acertar] = useHora(comeco);
  const [erro, setErro] = useState("");
  const [semRede, setSemRede] = useState(false);
  const fila = useRef(Promise.resolve());
  const dlg = useRef(null);
  const quadro = useRef(null);
  const { blocos } = aula, s = avancada(aula.estado, blocos, agora); // AUL-33

  const espelhar = () => quadro.current?.contentWindow?.postMessage({ tvAula: aula.estado }, location.origin);
  useEffect(espelhar, [aula.estado]);

  // Uma consulta que saiu antes do comando chega velha: não volta a tela.
  const novo = (estado) => setAula((a) => (estado && estado.versao >= a.estado.versao ? { ...a, estado } : a));
  useConsulta(`/sistema/aulas/${aula.id}/estado`, 8, (r, saiu) => {
    setSemRede(!r);
    if (!r) return;
    acertar(r.agora, saiu);
    if (!r.aula) return router.refresh();
    setAula((a) => ({ ...r.aula, estado: r.aula.estado.versao >= a.estado.versao ? r.aula.estado : a.estado }));
  });
  // Na ordem dos toques, um de cada vez.
  const mandar = (acao, valor) => {
    setErro("");
    const dados = { id: aula.id, acao, valor, bloco: s.bloco };
    fila.current = fila.current.then(async () => {
      const saiu = Date.now();
      let r;
      try { r = await comandar(dados); } catch { setErro("O comando não chegou. A aula segue na TV; tente de novo."); return; }
      if (acao !== "encerrar") acertar(r.agora, saiu);
      if (r.erro && !r.acabou) setErro(r.erro);
      if (r.acabou) { if (acao === "encerrar") router.push("/sistema"); else router.refresh(); return; }
      novo(r.estado);
      if (r.ok) setAula((a) => ({ ...a, parada: false }));
    });
  };

  // A opção marca na hora; se o comando falhar, a próxima consulta volta ao que vale.
  const modo = (m) => { setAula((a) => ({ ...a, estado: { ...a.estado, ...comModo(m) } })); mandar("modo", m); };

  const b = blocos[s.bloco];
  const ex = b.exercicios[s.exercicio];
  const ritmo = cadencia(ex.prescricao); // AUL-35
  const t = tempos(s, b, agora);
  const passa = t.pausada ? null : passagem(s, blocos, agora);
  const vez = noMinuto(b.formato, b.exercicios, t.falta ? null : t.inter); // AUL-28
  const prox = t.falta || t.pausada || s.umPorVez ? "" : aSeguir(b.formato, b.exercicios, t.inter, aula.aSeguir); // AUL-29
  const ultimoEx = !s.umPorVez || s.exercicio === b.exercicios.length - 1; // AUL-14
  const voltaEx = s.umPorVez && s.exercicio > 0;
  const fora = aula.tvs.filter((v) => !v.conectada);
  return (
    <div className={e.controle}>
      <div className={e.pilha} style={{ gap: 16 }}>
      <div className={e.cab} style={{ marginBottom: 0 }}><h1>{aula.nome}</h1><p>{aula.minha ? "Aula em andamento" : `Aula de ${aula.por}`}{aula.tvs.length ? `, ${aula.tvs.map((v) => v.nome).join(", ")}` : ""}</p></div>
      {aula.parada && (
        <section className={e.conflito} role="alert">
          <p><b>A aula continua?</b> Ninguém toca no controle há {minutos(aula.avisoAula)}. Sem resposta, ela encerra sozinha 3 horas depois do último toque.</p>
          <div className={e.lin}><button type="button" className={e.pri} onClick={() => mandar("continuar")}>Sim, continua</button></div>
          <p className={e.peq}><Link className={e.lk} href="/sistema/conta">Receber este aviso no celular</Link></p>
        </section>
      )}
      {semRede && <p className={e.alerta} role="status">Sem conexão neste aparelho. A aula segue nas TVs.</p>}
      {!aula.tvs.length && <p className={e.alerta} role="status">Nenhuma TV está nesta aula. Encerre e inicie de novo.</p>}
      {fora.length > 0 && <p className={e.alerta} role="status">{frase(fora.map((v) => v.nome), "está", "estão")} sem conexão e não {fora.length > 1 ? "recebem" : "recebe"} os comandos.</p>}

      <section className={e.placar}>
        <p className={e.mut}>{t.falta ? "Começa em" : `Bloco ${s.bloco + 1} de ${blocos.length}`}</p>
        <h2>{b.nome}</h2>
        <strong data-tempo>{t.falta ? t.falta : relogio(t.inter ? t.inter.resta : t.tempo)}</strong>
        <p className={t.pausada || t.acabou ? e.alerta : e.mut}>{t.falta ? "Prepare a turma" : t.pausada ? "Pausado" : passa ? <b>{passa.nome} em {passa.resta} s</b> : t.acabou ? "Tempo encerrado" : prox ? <b>A seguir: {prox}</b> : t.inter ? t.inter.texto : b.minutos ? "Tempo restante" : "Tempo livre"}</p>
        {s.umPorVez && <p style={{ marginTop: 10 }}><b>{ex.nome}</b><br /><span className={e.mut}>{s.exercicio + 1} de {b.exercicios.length}{ritmo.resto ? `, ${ritmo.resto}` : ""}</span>{ritmo.cad && <><br /><span className={e.mut}>Cadência {ritmo.cad}</span></>}</p>}
        {t.descanso > 0 && <div className={e.descanso}>Descanso<b data-descanso>{relogio(t.descanso)}</b></div>}
      </section>

      <p className={e.erro} role="alert">{erro}</p>
      <div className={e.grandes}>
        <button type="button" className={`${e.pri} ${e.todo}`} disabled={t.falta > 0} onClick={() => mandar(t.pausada ? "retomar" : "pausar")}>{t.pausada ? "Retomar" : "Pausar"}</button>
        {voltaEx
          ? <button type="button" className={e.btn} onClick={() => mandar("exercicio", s.exercicio - 1)}>Exercício anterior</button>
          : <button type="button" className={e.btn} disabled={!s.bloco} onClick={() => mandar("bloco", s.bloco - 1)}>Bloco anterior</button>}
        {ultimoEx
          ? <button type="button" className={e.btn} disabled={s.bloco === blocos.length - 1} onClick={() => mandar("bloco", s.bloco + 1)}>Próximo bloco</button>
          : <button type="button" className={e.btn} onClick={() => mandar("exercicio", s.exercicio + 1)}>Próximo exercício</button>}
        {s.umPorVez && (t.descanso
          ? <button type="button" className={`${e.btn} ${e.todo}`} onClick={() => mandar("pararDescanso")}>Encerrar descanso</button>
          : <button type="button" className={`${e.btn} ${e.todo}`} disabled={t.pausada || t.falta > 0} onClick={() => mandar("descansar")}>Descanso de {relogio(descansoDe(ex.prescricao))}</button>)}
      </div>

      <section className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }}>
        <fieldset className={e.quando}>
          <legend>A TV mostra</legend>
          {MODOS.map(([v, nome]) => <label key={v} className={e.op}><input type="radio" name="modo" checked={modoDe(s) === v} onChange={() => modo(v)} />{nome}</label>)}
        </fieldset>
        {blocos.length > 1 && (
          <label className={e.op}><input type="checkbox" checked={!!s.auto} onChange={(ev) => { const v = ev.target.checked; setAula((a) => ({ ...a, estado: { ...a.estado, auto: v } })); mandar("auto", v); }} /><span className={e.quem} style={{ flexBasis: 0 }}><b>Avançar sozinha</b><span className={`${e.mut} ${e.peq}`}>{b.minutos ? "Próximo bloco 10 segundos depois do fim do tempo" : "Este bloco não tem minutos: avance você"}</span></span></label>
        )}
        <div>
          {b.exercicios.map((x, i) => {
            const dentro = <><span>{x.nome}</span><span className={`${e.mut} ${e.peq}`}>{x.prescricao}</span></>;
            return s.umPorVez
              ? <button key={x.id} type="button" className={e.passo} aria-current={i === s.exercicio ? "step" : undefined} onClick={() => mandar("exercicio", i)}>{dentro}</button>
              : <div key={x.id} className={e.passo} aria-current={vez[i] ? "step" : undefined}>{dentro}</div>;
          })}
        </div>
      </section>
      </div>
      <div className={e.pilha} style={{ gap: 16 }}>
      {aula.tvs.length > 0 && (
        <section className={`${e.cx} ${e.pilha}`} style={{ gap: 12 }}>
          <h2>O que a TV mostra</h2>
          <Quadro key={aula.tvs[0].id} quadro={quadro} src={`tv=${aula.tvs[0].id}`} titulo="O que a TV mostra" onLoad={espelhar} />
        </section>
      )}
      <section className={e.cx}>
        <h2 style={{ marginBottom: 8 }}>Sequência da aula</h2>
        {blocos.map((x, i) => <button key={x.id} type="button" className={e.passo} aria-current={i === s.bloco ? "step" : undefined} onClick={() => mandar("bloco", i)}><span>{x.nome}</span><span className={`${e.mut} ${e.peq}`}>{x.minutos ? `${x.minutos} min` : "Livre"}</span></button>)}
      </section>
      {aula.encerra
        ? <button type="button" className={e.perigo} onClick={() => dlg.current.showModal()}>Encerrar aula</button>
        : <p className={`${e.mut} ${e.peq}`}>Só {aula.por.split(" ")[0]} ou a gestão pode encerrar esta aula.</p>}
      </div>
      <dialog ref={dlg} className={e.dlg} aria-labelledby="fim-t">
        <div className={e.pilha}>
          <h2 id="fim-t">Encerrar a aula?</h2>
          <p className={e.mut}>As TVs voltam para a programação.</p>
          <div className={e.lin}>
            <button type="button" className={e.btn} onClick={() => dlg.current.close()}>Cancelar</button>
            <button type="button" className={e.perigo} onClick={() => { dlg.current.close(); mandar("encerrar"); }}>Encerrar</button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
