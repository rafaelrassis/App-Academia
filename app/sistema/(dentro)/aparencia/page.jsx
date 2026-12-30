import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import { qrDaTV } from "../../../../lib/servidor/qr.js";
import Painel from "./painel";
import e from "../../sistema.module.css";

export default async function Aparencia() {
  const { academia: a } = await exigirGestao();
  return (
    <>
      <div className={e.cab}><h1>Aparência</h1><p>Muda em todas as TVs na hora</p></div>
      <Painel inicial={{ nome: a.nome, recado: a.recado, cor: a.cor, relogio: a.relogio, fundo: a.fundo, arranjo: a.arranjo, titulo: a.titulo, logoPlaca: a.logoPlaca, qrTreino: a.qrTreino, porBloco: a.porBloco, aSeguir: a.aSeguir }} qr={qrDaTV("exemplo")} logoInicial={a.logoId} />
    </>
  );
}
