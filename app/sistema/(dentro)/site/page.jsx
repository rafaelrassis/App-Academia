import { obterBanco } from "../../../../lib/servidor/banco.js";
import { listarContas } from "../../../../lib/servidor/contas.js";
import { endereco } from "../../../../lib/servidor/correio.js";
import { listarFundos } from "../../../../lib/servidor/casa.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import { lerSite } from "../../../../lib/servidor/site.js";
import { mostraTelefone } from "../../../../lib/aluno.js";
import { sugerirEndereco } from "../../../../lib/site.js";
import Dominio from "./dominio";
import Formulario from "./formulario";
import e from "../../sistema.module.css";

// Spec 20
export default async function Site() {
  const conta = await exigirGestao(), banco = obterBanco();
  const [s, contas, fundos] = await Promise.all([lerSite(banco, conta), listarContas(banco, conta), listarFundos(banco, conta)]);
  const inicial = { endereco: s?.endereco ?? sugerirEndereco(conta.academia.nome), frase: s?.frase ?? "", sobre: s?.sobre ?? "", onde: s?.onde ?? "", whatsapp: mostraTelefone(s?.whatsapp ?? ""), instagram: s?.instagram ?? "", capaId: s?.capaId ?? null, horario: s?.horario ?? false, treino: s?.treino ?? false, interesse: s?.interesse ?? false, professores: s?.professores ?? [], noAr: s?.noAr ?? false };
  return (
    <>
      <div className={e.cab}><h1>Site da academia</h1><p>Uma página aberta, com o nome, o logo e a cor da Aparência</p></div>
      <Formulario inicial={inicial} existe={!!s} base={endereco()} fundos={fundos} semHorario={!conta.academia.funcionamento} contas={contas.filter((c) => c.situacao === "ATIVA").map(({ id, nome }) => ({ id, nome }))} />
      {s && <div style={{ marginTop: 16 }}><Dominio atual={s.dominio ?? ""} noAr={s.dominioNoAr} dns={s.dominioDns} /></div>}
    </>
  );
}
