"use client";

import { useState } from "react";

// Um pedido por vez ao servidor, com o erro para mostrar. `foi` só roda quando deu certo.
export function usePedido() {
  const [erro, setErro] = useState("");
  const [indo, setIndo] = useState(false);
  const pede = async (fazer, foi) => {
    setIndo(true); setErro("");
    let r;
    try { r = await fazer(); } catch { r = { erro: "Sem resposta do servidor. Confira a internet e tente de novo." }; }
    setIndo(false);
    if (r?.erro) setErro(r.erro); else foi?.(r);
    return r;
  };
  return { pede, erro, indo, setErro };
}
