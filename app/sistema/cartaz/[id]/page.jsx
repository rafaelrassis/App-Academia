import Link from "next/link";
import { notFound } from "next/navigation";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { qrDaTV } from "../../../../lib/servidor/qr.js";
import { exigirConta } from "../../../../lib/servidor/sessao.js";
import { verTV } from "../../../../lib/servidor/tvs.js";
import Imprimir from "./imprimir";
import e from "../../sistema.module.css";
import c from "./cartaz.module.css";

export const metadata = { title: "Cartaz do QR code" };

// ALU-06. Fora do menu, para sair só o cartaz no papel.
export default async function Cartaz({ params }) {
  const conta = await exigirConta();
  const tv = await verTV(obterBanco(), conta, (await params).id);
  if (!tv) notFound();
  const { nome, logoId, logoPlaca, qrTreino } = tv.academia;
  const qr = qrTreino && qrDaTV(tv.publico);
  return (
    <div className={c.pg}>
      <div className={`${e.lin} ${c.topo}`}>
        <Link className={e.btn} href="/sistema/tvs">Voltar para TVs</Link>
        {qr && <Imprimir />}
        {qr && <p className={`${e.mut} ${e.peq}`}>Uma folha A4. Se a TV for conectada de novo, use o mesmo nome e este cartaz continua valendo.</p>}
      </div>
      {!qr ? <p>O QR code do treino está desligado. {conta.papel === "GESTAO" ? <Link className={e.lk} href="/sistema/aparencia">Ligar em Aparência</Link> : "A gestão liga em Aparência."}</p> : (
        <article className={c.folha}>
          {/* Logo claro some no papel branco: só vai o que já usa fundo branco. */}
          {logoId && logoPlaca ? <img src={`/sistema/tv/imagem/${logoId}`} alt={nome} /> : <p className={c.casa}>{nome}</p>}
          <h1>Veja o treino no seu celular</h1>
          <svg viewBox={`0 0 ${qr.n} ${qr.n}`} shapeRendering="crispEdges" role="img" aria-label={`QR code de ${tv.nome}`}><path d={qr.d} /></svg>
          <p className={c.como}>Aponte a câmera para o código. Não precisa de conta nem de aplicativo.</p>
          <p className={c.tv}>{tv.nome}</p>
        </article>
      )}
    </div>
  );
}
