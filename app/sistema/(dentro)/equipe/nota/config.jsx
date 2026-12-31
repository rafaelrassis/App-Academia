"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { usePedido } from "../../pedido";
import { guardarNota } from "../acoes";
import e from "../../../sistema.module.css";

export default function Config({ atual, cofre }) {
  const router = useRouter(), { pede, erro, indo } = usePedido(), [foi, setFoi] = useState(false), [producao, setProducao] = useState(!!atual?.producao);
  if (!cofre) return <p className={e.mut}>Falta ligar o cofre que protege as chaves (COFRE_CHAVE).</p>;
  const mandar = (ev) => { ev.preventDefault(); const f = ev.currentTarget, d = new FormData(f); setFoi(false); pede(() => guardarNota({ ...Object.fromEntries(d), producao: d.get("ambiente") === "producao", automatica: d.get("automatica") === "on" }), () => { f.elements.chave.value = ""; setFoi(true); router.refresh(); }); };
  const campo = (name, rotulo, dica, resto) => <label className={e.campo}>{rotulo}<input className={e.fld} name={name} autoComplete="off" defaultValue={atual?.[name]} {...resto} />{dica && <span className={e.peq}>{dica}</span>}</label>;
  return (
    <form className={`${e.cx} ${e.pilha} ${e.estreita}`} onSubmit={mandar}>
      <p className={e.mut}>As notas saem pela <a className={e.lk} href="https://focusnfe.com.br" target="_blank" rel="noreferrer">Focus NFe</a>, um serviço pago, no padrão nacional. Você precisa de CNPJ e certificado digital cadastrados lá. Confirme os códigos com o seu contador e teste antes.</p>
      <label className={e.campo}>Ambiente<select className={e.fld} name="ambiente" value={producao ? "producao" : "teste"} onChange={(ev) => setProducao(ev.target.value === "producao")}><option value="teste">Teste, sem valor fiscal</option><option value="producao">Produção, nota de verdade</option></select></label>
      {campo("chave", "Token da Focus NFe", atual ? "Já guardado. Preencha só para trocar." : "Fica cifrado e não aparece de novo. Cada ambiente tem o seu.", { type: "password", required: !atual, maxLength: 200 })}
      {campo("cnpj", "CNPJ de quem emite", "", { required: true, maxLength: 20 })}
      {campo("municipio", "Código da sua cidade no IBGE", "7 números, como 3550308 para São Paulo", { required: true, inputMode: "numeric", maxLength: 7 })}
      <label className={e.campo}>Simples Nacional<select className={e.fld} name="simples" defaultValue={atual?.simples ?? "2"}><option value="2">MEI</option><option value="3">Microempresa ou empresa de pequeno porte no Simples</option><option value="1">Não é do Simples</option></select></label>
      {campo("servico", "Código nacional do serviço", "6 números. O contador informa. Licença de uso de programa costuma ser 010501.", { required: true, maxLength: 10 })}
      {campo("nbs", "Código NBS (opcional)", "9 números", { maxLength: 14 })}
      {campo("descricao", "Descrição do serviço", "O mês e o plano entram sozinhos no fim.", { required: true, maxLength: 500, defaultValue: atual?.descricao ?? "Licença de uso do sistema Treino na TV" })}
      <details className={e.revezar}><summary>Impostos e campos extras</summary>
        <div className={e.pilha} style={{ gap: 12 }}>
          {campo("federal", "Tributos federais, em %", "Os três percentuais são os aproximados, da lei da transparência. Vazios, a nota sai sem eles.", { inputMode: "decimal", maxLength: 5 })}
          {campo("estadual", "Tributos estaduais, em %", "", { inputMode: "decimal", maxLength: 5 })}
          {campo("municipal", "Tributos municipais, em %", "", { inputMode: "decimal", maxLength: 5 })}
          <label className={e.campo}>Campos extras, em JSON<textarea className={e.area} name="extras" maxLength={2000} defaultValue={atual?.extras} placeholder={'{ "inscricao_municipal_prestador": "123" }'} /><span className={e.peq}>Só se a prefeitura ou o contador pedir. Entram na nota como a Focus NFe os chama.</span></label>
        </div>
      </details>
      <label className={e.op}><input type="checkbox" name="automatica" defaultChecked={atual?.automatica} disabled={!producao} />Emitir sozinho depois de cada pagamento, uma vez por dia</label>
      {erro && <p className={e.erro} role="alert">{erro}</p>}
      {foi && !erro && <p role="status" className={e.ok}>Salvo</p>}
      <div className={e.lin}><button className={e.pri} disabled={indo}>{indo ? "Aguarde…" : "Salvar"}</button>{atual && <button type="button" className={e.perigo} disabled={indo} onClick={() => pede(() => guardarNota({ desliga: true }), () => router.refresh())}>Desligar</button>}</div>
    </form>
  );
}
