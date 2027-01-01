"use client";

import { useRouter } from "next/navigation";
import { usePedido } from "../../pedido";
import { marcarItem } from "../acoes";
import e from "../../../sistema.module.css";

export default function Marcar({ chave, feito, titulo }) {
  const router = useRouter(), { pede, erro, indo } = usePedido();
  const texto = feito ? "Desfazer" : "Já fiz";
  return (
    <>
      <button type="button" className={e.btn} disabled={indo} aria-label={`${texto}: ${titulo}`} onClick={() => pede(() => marcarItem({ chave, feito: !feito }), () => router.refresh())}>{texto}</button>
      {erro && <p className={e.erro} role="alert">{erro}</p>}
    </>
  );
}
