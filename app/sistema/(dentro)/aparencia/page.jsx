import Link from "next/link";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { listarFundos, listarLayouts, visualDe } from "../../../../lib/servidor/casa.js";
import { exigirGestao } from "../../../../lib/servidor/sessao.js";
import { qrDaTV } from "../../../../lib/servidor/qr.js";
import Painel from "./painel";
import Seguir from "./seguir";
import e from "../../sistema.module.css";

export default async function Aparencia({ searchParams }) {
  const conta = await exigirGestao(), a = conta.academia, banco = obterBanco();
  const { tv: qual } = await searchParams;
  const [tvs, fundos, layouts] = await Promise.all([banco.tV.findMany({ where: { academiaId: a.id }, select: { id: true, nome: true, cara: true }, orderBy: { nome: "asc" } }), listarFundos(banco, conta), listarLayouts(banco, conta)]);
  const tv = tvs.find((t) => t.id === String(qual ?? "")); // APA-18
  const visual = visualDe(tv?.cara ?? a);
  const casa = { nome: a.nome, recado: a.recado, logoPlaca: a.logoPlaca, qrTreino: a.qrTreino, porBloco: a.porBloco, aSeguir: a.aSeguir };
  const aba = (id, nome) => <Link key={id} className={e.aba} href={`/sistema/aparencia${id ? `?tv=${id}` : ""}`} aria-current={(tv?.id ?? "") === id ? "page" : undefined}>{nome}</Link>;
  return (
    <>
      <div className={e.cab}><h1>Aparência</h1><p>{tv ? `Só na TV ${tv.nome}, na hora` : "Muda em todas as TVs na hora"}</p></div>
      {tvs.length > 0 && <nav className={e.abas} aria-label="Onde muda" style={{ marginBottom: 20 }}>{aba("", "Todas as TVs")}{tvs.map((t) => aba(t.id, `${t.nome}${t.cara ? " (própria)" : ""}`))}</nav>}
      {tv && !tv.cara
        ? <Seguir tv={tv.id} nome={tv.nome} visual={visual} />
        : <Painel key={tv?.id ?? ""} tv={tv && { id: tv.id, nome: tv.nome }} casa={casa} inicial={tv ? visual : { ...casa, ...visual }} qr={qrDaTV("exemplo")} logoInicial={a.logoId} fundos={fundos} layouts={layouts} />}
      {!tv && tvs.some((t) => t.cara) && <p className={`${e.mut} ${e.peq}`} style={{ marginTop: 16 }}>TV com aparência própria só muda aqui o nome, o logo, o recado, o QR code e os tempos.</p>}
    </>
  );
}
