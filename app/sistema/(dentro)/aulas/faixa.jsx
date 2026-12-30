"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { minutos, relogio, tempos } from "../../../../lib/aula.js";
import { useConsulta, useHora } from "./relogio";
import e from "../../sistema.module.css";

// AUL-18: fora do controle, a aula da pessoa continua à vista.
export default function Faixa({ inicial, agora: comeco }) {
  const [aulas, setAulas] = useState(inicial);
  const [agora, acertar] = useHora(comeco);
  const aqui = usePathname();
  useEffect(() => setAulas(inicial), [inicial]);
  useConsulta(aulas.length ? "/sistema/aulas/agora" : null, 30, (r, saiu) => { if (r) { acertar(r.agora, saiu); setAulas(r.aulas); } });
  const a = aulas[0];
  if (!a || aulas.some((x) => aqui === `/sistema/aulas/${x.id}`)) return null;
  const t = tempos(a.estado, a, agora);
  return (
    <Link className={e.faixa} href={`/sistema/aulas/${a.id}`} aria-label={`Controlar a aula ${a.nome}`}>
      <b>{t.falta ? t.falta : relogio(t.inter ? t.inter.resta : t.tempo)}</b>
      <span>{a.parada ? `Sem toque há ${minutos(a.avisoAula)}. A aula continua?` : `${t.pausada ? "Pausada: " : ""}${a.bloco}`}</span>
      Controlar
    </Link>
  );
}
