"use client";

import { useRouter } from "next/navigation";
import { fazerCopia, resolver } from "../acoes";
import { usePedido } from "../../pedido";
import e from "../../../sistema.module.css";

function Botao({ texto, espera = "Aguarde…", rotulo, classe, fazer }) {
  const router = useRouter(), { pede, erro, indo } = usePedido();
  return <div><button type="button" className={classe} disabled={indo} aria-label={rotulo} onClick={() => pede(fazer).then(() => router.refresh())}>{indo ? espera : texto}</button>{erro && <p className={e.erro} role="alert">{erro}</p>}</div>;
}
export const Agora = () => <Botao texto="Fazer backup agora" espera="Copiando…" classe={e.pri} fazer={fazerCopia} />;
export const Resolver = ({ chave, nome }) => <Botao texto="Resolvido" rotulo={`Marcar como resolvido: ${nome}`} classe={e.btn} fazer={() => resolver({ chave })} />;
