import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { casaDa } from "../../../../lib/servidor/noar.js";
import { DIAS, texto } from "../../../../lib/horario.js";
import Semana from "./semana";
import e from "../../sistema.module.css";

export default async function Funcionamento() {
  const conta = await exigirGestao();
  const { funcionamento } = await casaDa(obterBanco(), conta.academiaId);
  const dias = DIAS.map((_, i) => {
    const h = funcionamento ? funcionamento[i] : i < 5 && { ini: 360, fim: 1320 };
    return h ? { aberta: true, ini: texto(h.ini), fim: texto(h.fim) } : { aberta: false, ini: "08:00", fim: "12:00" };
  });
  return (
    <>
      <div className={e.cab}><h1>Horário de funcionamento</h1><p>Com a academia fechada, a TV mostra uma tela escura com a próxima abertura</p></div>
      <Semana key={JSON.stringify(funcionamento)} inicial={dias} definido={!!funcionamento} />
    </>
  );
}
