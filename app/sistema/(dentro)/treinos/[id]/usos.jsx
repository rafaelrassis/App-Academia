"use client";

import { useEffect, useRef, useState } from "react";
import { atualizarUsos, usosDoBloco } from "../acoes";
import e from "../../../sistema.module.css";

const SEM_RESPOSTA = "Sem resposta do servidor. Confira a internet e tente de novo.";
const treinos = (n) => (n === 1 ? "1 treino" : `${n} treinos`);

// BLO-18 a 20. `lista`: já lida por quem abriu, ou nada.
export default function Usos({ bloco, menos, lista: pronta, envia, fechar }) {
  const [lista, setLista] = useState(pronta ?? null);
  const [mudas, setMudas] = useState({}); // marcado ou não à mão
  const [enviar, setEnviar] = useState(envia);
  const [indo, setIndo] = useState(false);
  const [erro, setErro] = useState("");
  const [feito, setFeito] = useState(null);
  const dlg = useRef(null);
  async function carregar() {
    setErro("");
    let r;
    try { r = await usosDoBloco({ id: bloco.id, menos }); } catch { r = { erro: SEM_RESPOSTA }; }
    if (r.erro) setErro(r.erro); else setLista(r.usos);
  }
  useEffect(() => { dlg.current.showModal(); if (!lista) carregar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const vai = (t) => mudas[t.id] ?? t.igual;
  const vao = (lista ?? []).filter(vai), naTV = vao.filter((t) => t.enviado).length;
  async function mandar() {
    setIndo(true); setErro("");
    let r;
    try { r = await atualizarUsos({ id: bloco.id, treinos: vao.map((t) => ({ id: t.id, versao: t.versao })), enviar }); } catch { r = { erro: SEM_RESPOSTA }; }
    setIndo(false);
    if (r.erro) setErro(r.erro); else setFeito(r);
  }
  return (
    <dialog ref={dlg} className={e.dlg} aria-labelledby="usos-t" onClose={fechar}>
      <form method="dialog">
        <h2 id="usos-t">{feito ? `${treinos(feito.mudou)} com o novo ${bloco.nome}` : `Atualizar ${bloco.nome} nos treinos`}</h2>
        {feito ? (
          <div role="status" className={e.pilha} style={{ gap: 8 }}>
            {feito.enviados > 0 && <p>{feito.enviados === 1 ? "1 também foi enviado para a TV." : `${feito.enviados} também foram enviados para a TV.`}</p>}
            {feito.mudou > feito.enviados && naTV > 0 && <p>Os outros ficam para enviar quando você quiser.</p>}
            {feito.pulados.length > 0 && <p className={e.alerta}>Mudaram enquanto esta lista estava aberta e ficaram como estavam: {feito.pulados.join(", ")}.</p>}
          </div>
        ) : (
          <>
            {!lista && !erro && <p role="status" className={e.mut}>Procurando os treinos…</p>}
            {lista?.length === 0 && <p>Nenhum outro treino precisa mudar.</p>}
            {lista?.length > 0 && (
              <>
                <p className={e.mut}>O bloco inteiro é trocado, e as cargas mudadas no treino se perdem.</p>
                <div className={e.salvos}>
                  {lista.map((t) => (
                    <label key={t.id} className={e.op}>
                      <input type="checkbox" checked={vai(t)} disabled={indo} onChange={(ev) => { const sim = ev.target.checked; setMudas((m) => ({ ...m, [t.id]: sim })); }} />
                      <span className={e.quem} style={{ flexBasis: 0 }}><b>{t.nome}</b><span className={`${t.igual ? e.mut : e.alerta} ${e.peq}`}>{t.igual ? "Com a versão antiga do bloco" : t.ligado ? "O bloco foi ajustado neste treino" : "Mesmo nome, conteúdo diferente"}</span></span>
                    </label>
                  ))}
                </div>
                {envia && naTV > 0 && <label className={e.op}><input type="checkbox" checked={enviar} disabled={indo} onChange={(ev) => setEnviar(ev.target.checked)} /><span className={e.quem} style={{ flexBasis: 0 }}><b>Enviar também para a TV</b><span className={`${e.mut} ${e.peq}`}>Vale para {naTV === 1 ? "1 treino já enviado" : `${naTV} treinos já enviados`}. Quem tem outra mudança esperando não é enviado</span></span></label>}
              </>
            )}
          </>
        )}
        <p className={e.erro} role="alert">{erro}</p>
        <div className={e.lin}>
          <button className={feito || !lista?.length ? e.pri : e.btn}>{feito || !lista?.length ? "Fechar" : "Agora não"}</button>
          {!lista && erro && <button type="button" className={e.btn} onClick={carregar}>Tentar de novo</button>}
          {!feito && lista?.length > 0 && <button type="button" className={e.pri} disabled={indo || !vao.length} onClick={mandar}>{indo ? "Atualizando…" : vao.length ? `Atualizar ${treinos(vao.length)}` : "Nenhum marcado"}</button>}
        </div>
      </form>
    </dialog>
  );
}
