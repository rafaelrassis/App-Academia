import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

// CON-25: muda só quando a tela da TV muda, e não a cada publicação.
const TV_VERSAO = createHash("sha256").update(["public/sistema/tv.js", "app/sistema/tv/pagina.js", "lib/equipamento.js"].map((a) => readFileSync(new URL(a, import.meta.url), "utf8")).join("")).digest("hex").slice(0, 12);

// SIT-10: qualquer outro domínio apontado para cá abre o site da academia dona dele.
const doApp = process.env.APP_URL ? new URL(process.env.APP_URL).hostname : "localhost";
const NOSSO = `(?:localhost|127\\.0\\.0\\.1|.*\\.vercel\\.app|${doApp.replaceAll(".", "\\.")})(?::\\d+)?`;

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: { TV_VERSAO },
  experimental: { serverActions: { bodySizeLimit: "4mb" } }, // documento de 3,5 MB (PDF-22) e GIF de 1 MB em base64 (IMG-04)
  // CON-22: endereço curto para digitar no controle da TV. Permanente para o aparelho guardar e abrir sem internet.
  rewrites: async () => ({ beforeFiles: [{ source: "/", missing: [{ type: "host", value: NOSSO }], has: [{ type: "host", value: "(?<dominio>[a-z0-9.-]+)(?::\\d+)?" }], destination: "/s/:dominio" }] }),
  redirects: async () => [
    { source: "/", has: [{ type: "host", value: NOSSO }], destination: "/sistema", permanent: false },
    { source: "/tv1", destination: "/sistema/tv", permanent: true },
    { source: "/tv2", destination: "/sistema/tv?n=2", permanent: true },
  ],
};
export default nextConfig;
