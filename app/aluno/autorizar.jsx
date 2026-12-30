"use client";

import { useState } from "react";
import { usePedido } from "../sistema/(dentro)/pedido";
import { autorizar } from "./acoes";
import a from "../t/[codigo]/aluno.module.css";

// ARE-08
export default function Autorizar({ sim, academia }) {
  const [certeza, setCerteza] = useState(false);
  const { pede, erro, indo } = usePedido();
  const mandar = (v) => pede(() => autorizar({ sim: v }), () => setCerteza(false));
  return (
    <section className={`${a.bloco} ${a.fim}`}>
      {sim
        ? certeza
          ? <><p>Isto apaga todas as suas medidas agora, e elas não voltam.</p><button type="button" className={a.zerar} disabled={indo} onClick={() => mandar(false)}>Apagar tudo e retirar</button><button type="button" className={a.pri} disabled={indo} onClick={() => setCerteza(false)}>Manter</button></>
          : <><p className={a.mut}>Você autorizou a {academia} a guardar suas medidas. Pode retirar quando quiser.</p><button type="button" className={a.zerar} onClick={() => setCerteza(true)}>Retirar autorização</button></>
        : <><h2>Guardar minhas medidas?</h2><p>Peso, altura, gordura e circunferências, anotados pelo professor para você ver a evolução. Só você e a equipe da {academia} veem. Se retirar a autorização, tudo é apagado.</p><p className={a.mut}>Se você tem menos de 18 anos, decida junto com o seu responsável.</p><button type="button" className={a.pri} disabled={indo} onClick={() => mandar(true)}>Autorizar</button></>}
      {erro && <p role="alert" className={a.falha}>{erro}</p>}
    </section>
  );
}
