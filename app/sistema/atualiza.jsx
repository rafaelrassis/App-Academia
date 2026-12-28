"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Busca de novo os dados da página enquanto ela está à vista.
export default function Atualiza({ segundos }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) router.refresh(); }, segundos * 1000);
    return () => clearInterval(t);
  }, [router, segundos]);
  return null;
}
