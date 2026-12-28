import { pagina } from "./pagina.js";

export const dynamic = "force-static";
export const GET = () => new Response(pagina(null), { headers: { "Content-Type": "text/html; charset=utf-8" } });
