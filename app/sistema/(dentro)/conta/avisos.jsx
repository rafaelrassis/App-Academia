"use client";

import { useEffect, useState } from "react";
import { AVISOS, minutos } from "../../../../lib/aula.js";
import { textoStatus, useAutoSalvar } from "../autosalvar";
import { desligar, ligar, mudarAviso, situacaoDoAparelho } from "./acoes";
import e from "../../sistema.module.css";

const SEM_RESPOSTA = "Sem resposta do servidor. Confira a internet e tente de novo.";
const registrar = () => navigator.serviceWorker.register("/sistema/avisos.js", { scope: "/sistema/avisos/" });
const bytes = (v) => Uint8Array.from(atob(v.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
// O navegador só assina com o serviço dele ativo.
const ativo = (reg) => new Promise((ok) => {
  if (reg.active) return ok(reg);
  const w = reg.installing || reg.waiting;
  w.addEventListener("statechange", () => w.state === "activated" && ok(reg));
});

// AUL-37. `como`: lendo, nao (não aceita), iphone (fora da Tela de Início), negado, desligado ou ligado.
export default function Avisos({ gestao, minutos: inicial }) {
  const { valor, mudar, status } = useAutoSalvar({ minutos: inicial }, mudarAviso);
  const [como, setComo] = useState("lendo");
  const [chave, setChave] = useState(null);
  const [indo, setIndo] = useState(false);
  const [erro, setErro] = useState("");
  useEffect(() => { ver(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function ver() {
    const iphone = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setComo(iphone && !navigator.standalone ? "iphone" : "nao");
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sistema/avisos/");
      const tem = await reg?.pushManager.getSubscription();
      const s = await situacaoDoAparelho(tem?.endpoint);
      setChave(s.chave);
      setComo(Notification.permission === "denied" ? "negado" : s.ligado && Notification.permission === "granted" ? "ligado" : "desligado");
    } catch { setErro(SEM_RESPOSTA); setComo("desligado"); }
  }
  async function pedir() {
    setErro(""); setIndo(true);
    try {
      // Antes de qualquer espera: o Safari só pergunta logo depois do toque.
      const deixou = await Notification.requestPermission();
      if (deixou !== "granted") { setComo(deixou === "denied" ? "negado" : "desligado"); return; }
      const applicationServerKey = bytes(chave ?? (await situacaoDoAparelho()).chave), reg = await ativo(await registrar());
      let a;
      try { a = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey }); } catch {
        // Sobrou uma assinatura com outra chave.
        await (await reg.pushManager.getSubscription())?.unsubscribe();
        a = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
      }
      const r = await ligar(a.toJSON());
      if (r.erro) setErro(r.erro); else setComo("ligado");
    } catch { setErro("Não deu para ligar os avisos neste navegador. Tente pelo Chrome, ou pelo app na Tela de Início."); } finally { setIndo(false); }
  }
  async function parar() {
    setErro(""); setIndo(true);
    try {
      const a = await (await navigator.serviceWorker.getRegistration("/sistema/avisos/"))?.pushManager.getSubscription();
      if (a) { await desligar(a.endpoint); await a.unsubscribe(); }
      setComo("desligado");
    } catch { setErro(SEM_RESPOSTA); } finally { setIndo(false); }
  }
  return (
    <section className={`${e.cx} ${e.pilha} ${e.estreita}`} style={{ marginTop: 20 }}>
      <h2>Avisos neste aparelho</h2>
      <p className={e.mut}>{valor.minutos ? `Se uma aula ficar ${minutos(valor.minutos)} sem ninguém tocar no controle, você recebe um aviso, mesmo com o app fechado.` : "O aviso de aula esquecida está desligado na academia."}{gestao && " Pedido novo no site da academia e mês grátis por indicação também avisam."}</p>
      {gestao && (
        <label className={e.campo}>Avisar da aula sem toque depois de<select className={e.fld} value={valor.minutos} onChange={(ev) => mudar({ minutos: Number(ev.target.value) })}>{AVISOS.map((n) => <option key={n} value={n}>{n ? minutos(n) : "Nunca avisar"}</option>)}</select><span className={e.peq} role="status">Vale para a academia toda. {textoStatus(status)}</span></label>
      )}
      {como === "nao" && <p>Este navegador não aceita avisos. No Android, abra pelo Chrome.</p>}
      {como === "iphone" && <p>No iPhone, primeiro abra este site no Safari, toque em Compartilhar e em Adicionar à Tela de Início. Depois abra o app por lá e volte aqui.</p>}
      {como === "negado" && <p>Os avisos estão bloqueados neste aparelho. Libere as notificações deste site nas configurações do navegador e abra esta tela de novo.</p>}
      <p className={e.erro} role="alert">{erro}</p>
      {como === "ligado" && <><p role="status"><span className={e.ok}>Avisos ligados</span></p><button type="button" className={e.btn} disabled={indo} onClick={parar}>{indo ? "Aguarde…" : "Desligar avisos"}</button></>}
      {como === "desligado" && <button type="button" className={e.pri} disabled={indo} onClick={pedir}>{indo ? "Aguarde…" : "Ligar avisos"}</button>}
    </section>
  );
}
