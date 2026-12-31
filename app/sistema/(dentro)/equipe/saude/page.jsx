import { notFound } from "next/navigation";
import { lerBackups } from "../../../../../lib/servidor/backup.js";
import { obterBanco } from "../../../../../lib/servidor/banco.js";
import { lerErros } from "../../../../../lib/servidor/erros.js";
import { exigirConta } from "../../../../../lib/servidor/sessao.js";
import { quando } from "../../treinos/quando";
import { Agora, Resolver } from "./partes";
import e from "../../../sistema.module.css";

export const maxDuration = 300;
const tamanho = (n) => (n < 1e6 ? `${Math.max(1, Math.round(n / 1000))} KB` : `${(n / 1e6).toFixed(1).replace(".", ",")} MB`);

// Spec 25
export default async function Saude() {
  const conta = await exigirConta(), banco = obterBanco(), b = await lerBackups(banco, conta);
  if (!b) notFound();
  const erros = await lerErros(banco, conta);
  return (
    <>
      <div className={`${e.cab} ${e.entre}`}><div><h1>Backup e erros</h1><p>{!b.ligado ? "Backup desligado" : b.atrasado ? "Sem backup recente" : "Backup em dia"}, {erros.length ? `${erros.length} ${erros.length === 1 ? "falha aberta" : "falhas abertas"}` : "nenhuma falha aberta"}</p></div>{b.ligado && <Agora />}</div>
      <div className={e.pilha}>
        <section className={e.cx}>
          <h2>Erros</h2>
          {erros.map((x) => (
            <div key={x.chave} className={e.linha}>
              <div className={e.quem}><b>{x.mensagem}</b><span className={`${e.mut} ${e.peq}`}>{x.onde}<br />{x.vezes === 1 ? "1 vez" : `${x.vezes} vezes`}, a última {quando(x.ultimaEm)}</span></div>
              <Resolver chave={x.chave} nome={x.mensagem} />
            </div>
          ))}
          {!erros.length && <p className={e.mut} style={{ marginTop: 8 }}>Nada quebrado. Quando algo falhar, aparece aqui e no celular da equipe com avisos ligados.</p>}
        </section>
        <section className={e.cx}>
          <h2>Backups</h2>
          <p className={`${e.mut} ${e.peq}`}>Os dados são copiados todo dia de madrugada, e as fotos e vídeos, uma vez por semana. O arquivo baixado tem dados pessoais: guarde em lugar seguro.</p>
          {!b.ligado && <p className={e.alerta}>Falta ligar o depósito dos backups na Vercel.</p>}
          {b.lista.map((x) => (
            <div key={x.id} className={e.linha}>
              <div className={e.quem}><b>{x.tipo === "dados" ? "Dados" : "Fotos e vídeos"}</b><span className={`${e.mut} ${e.peq}`}>Feito {quando(x.inicio)}{x.fim && `, ${tamanho(x.bytes)}, ${x.linhas.toLocaleString("pt-BR")} ${x.linhas === 1 ? "registro" : "registros"}`}</span></div>
              {x.fim ? <a className={e.btn} href={`/sistema/backup/${x.id}`} aria-label={`Baixar: ${x.tipo}, ${quando(x.inicio)}`}>Baixar</a> : <span className={x.erro ? e.ruim : e.selo}>{x.erro ? "Falhou" : "Não terminou"}</span>}
            </div>
          ))}
          {!b.lista.length && <p className={e.mut} style={{ marginTop: 8 }}>Nenhum backup ainda.</p>}
        </section>
      </div>
    </>
  );
}
