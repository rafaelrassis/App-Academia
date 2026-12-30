import { createHash } from "node:crypto";
import Link from "next/link";
import { visualDe } from "../../../../lib/servidor/casa.js";
import { headers } from "next/headers";
import { exigirConta } from "../../../../lib/servidor/sessao.js";
import { obterBanco } from "../../../../lib/servidor/banco.js";
import { chamarTVs } from "../../../../lib/servidor/aviso.js";
import { listarTVs } from "../../../../lib/servidor/tvs.js";
import { limiteDeTVs } from "../../../../lib/servidor/cobranca.js";
import { listarTreinos } from "../../../../lib/servidor/treinos.js";
import { voltarTV } from "../../acoes";
import Atualiza from "../../atualiza";
import { recadoAgora } from "../../../../lib/servidor/recado.js";
import Dialogo from "./dialogo";
import { soAds } from "../../../../lib/anuncio.js";
import Recado from "./recado";
import { soEdita } from "../../../../lib/servidor/permissao.js";
import Uso from "./uso";
import e from "../../sistema.module.css";

const SOM = { FUNCIONANDO: ["ok", "Som funcionando"], SEM_SOM: ["atento", "Sem som"], NAO_ATIVADO: ["atento", "Som não ativado"] };

export default async function TVs() {
  const conta = await exigirConta();
  const banco = obterBanco();
  await chamarTVs(banco, conta);
  const [limite, tvs, todos] = await Promise.all([limiteDeTVs(banco, conta.academiaId), listarTVs(banco, conta), listarTreinos(banco, conta)]);
  const enviados = todos.filter((t) => t.envioAtual).map((t) => ({ id: t.id, nome: t.envioAtual.nome }));
  const endereco = (await headers()).get("host");
  const gestao = conta.papel === "GESTAO", envia = !soEdita(conta);
  const { recado, nome: casa, logoId, logoPlaca, recadoHora } = conta.academia;
  const cara = (t) => encodeURIComponent(createHash("sha256").update(JSON.stringify([casa, recado, logoId, logoPlaca, recadoHora, conta.academia.qrTreino, t.cara ?? visualDe(conta.academia)])).digest("hex").slice(0, 12)); // a prévia refaz quando a Aparência muda
  const on = tvs.filter((t) => t.conectada).length;
  const nome = { name: "nome", rotulo: "Nome da TV", maxLength: 40 };
  return (
    <>
      <Atualiza segundos={5} />
      <div className={`${e.cab} ${e.entre}`}>
        <div><h1>TVs</h1><p>{tvs.length ? `${on} de ${tvs.length} ${tvs.length === 1 ? "conectada" : "conectadas"}` : "Nenhuma TV ainda"}</p></div>
        <div className={e.lin}>
        <Link className={e.btn} href="/sistema/tvs/instalar">Preparar a TV</Link>
        {gestao && tvs.length < limite && (
          <Dialogo
            acao="conectar" abrir="Conectar TV" classe="pri" titulo="Conectar TV" ok="Conectar"
            texto={`No navegador da televisão, abra ${endereco}/tv1 (no mesmo aparelho, a segunda usa /tv2). Digite aqui o código que aparecer. Ela começa mostrando a Tela da academia.`}
            campos={[{ name: "codigo", rotulo: "Código", inputMode: "numeric", maxLength: 7, placeholder: "000 000" }, { ...nome, placeholder: "Sala 1" }]}
          />
        )}
        </div>
      </div>
      {!tvs.length && <section className={e.cx}><p className={e.mut}>{gestao ? "Toque em Conectar TV para começar." : "A gestão conecta as TVs da academia."}</p></section>}
      {gestao && tvs.length >= limite && <p className={`${e.mut} ${e.peq}`} style={{ marginBottom: 16 }}>A academia já usa o limite de {limite} {limite === 1 ? "TV" : "TVs"}. Para trocar uma, desconecte antes.</p>}
      {envia && tvs.length > 0 && <Recado atual={recadoAgora(conta.academia, new Date())} />}
      <div className={e.tvs}>
        {tvs.map((t) => (
          <section key={t.id} className={`${e.cx} ${e.pilha}`} style={{ gap: 14 }}>
            {t.envioId
              ? <div className={e.quadro} aria-hidden="true"><iframe key={t.envioId} tabIndex={-1} title={`Tela da ${t.nome}`} src={`/sistema/tv/previa?tv=${t.id}&v=${t.envioId}&c=${cara(t)}`} /></div>
              : <div className={e.previa} aria-hidden="true"><b>{conta.academia.nome}</b></div>}
            <div>
              <h2>{t.nome}</h2>
              <p className={e.peq}>{t.conteudo}<br /><span className={e.mut}>{t.motivo}</span></p>
            </div>
            <div className={e.lin}>
              <span className={t.conectada ? e.ok : e.ruim}>{t.conectada ? "Conectada" : "Sem conexão"}</span>
              {t.conectada && <span className={e[SOM[t.som][0]]}>{SOM[t.som][1]}</span>}
              {t.conectada && t.vigilia && <span className={t.vigilia === "trava" ? e.ok : e.atento}>{t.vigilia === "trava" ? "Sem descanso de tela" : "A tela pode apagar"}</span>}
            </div>
            {t.conectada && t.vigilia && t.vigilia !== "trava" && <p className={e.peq}>Esta TV pode apagar ou mostrar o descanso de tela no meio do dia. <Link className={e.lk} href="/sistema/tvs/instalar">Ver como evitar</Link></p>}
            {gestao ? <Uso id={t.id} nome={t.nome} uso={t.uso} /> : t.uso !== "tudo" && <p className={`${e.mut} ${e.peq}`}>{soAds(t) ? "Passa propaganda quando ninguém envia um treino ou inicia uma aula." : "Passa só treino."}</p>}
            <div className={e.lin}>
              {envia && t.aula && <Link className={e.pri} href={`/sistema/aulas/${t.aula}`}>Controlar a aula</Link>}
              {envia && !t.aula && <Dialogo
                acao="trocar" id={t.id} abrir="Trocar conteúdo" titulo={`Trocar conteúdo da ${t.nome}`} ok="Trocar" treinos={enviados}
                texto={`Vale ${t.ate}.${t.conectada ? "" : " Esta TV está sem conexão: ela muda quando voltar."}${enviados.length ? "" : " Os treinos aparecem aqui depois do primeiro envio."}`}
              />}
              {envia && t.manual && <form action={voltarTV}><input type="hidden" name="id" value={t.id} /><button className={e.btn}>Voltar para a programação</button></form>}
              {conta.academia.qrTreino && <a className={e.btn} href={`/t/${t.publico}`} target="_blank" rel="noreferrer">Ver no celular</a>}
              {conta.academia.qrTreino && <Link className={e.btn} href={`/sistema/cartaz/${t.id}`}>Imprimir QR code</Link>}
              <a className={e.btn} href={`/sistema/tv/previa?tv=${t.id}&viva=1`} target="_blank" rel="noreferrer">Tela cheia</a>
              {gestao && <Dialogo acao="renomear" id={t.id} abrir="Renomear" titulo={`Renomear ${t.nome}`} ok="Salvar" campos={[{ ...nome, defaultValue: t.nome }]} />}
              {gestao && <Dialogo acao="desconectar" id={t.id} abrir="Desconectar" classe="perigo" titulo={`Desconectar ${t.nome}?`} texto={`${t.aula ? "Esta TV está em aula e sai dela agora. As outras TVs da aula seguem. " : ""}A TV volta para a tela de código. Para usar de novo, conecte com um código novo${conta.academia.qrTreino ? " e o mesmo nome: assim o QR code impresso continua valendo" : ""}.`} ok="Desconectar" />}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
