// BKP-06. Uso: RESTAURAR_EM="postgresql://..." node scripts/restaurar.mjs dados.ndjson.gz [arquivos.ndjson.gz]
// O destino é um banco novo, já com as tabelas (DATABASE_URL=... npm run banco:migrar). Nunca escreve por cima.
import { createReadStream } from "node:fs";
import { createGunzip } from "node:zlib";
import pg from "pg";
import { restaurar } from "../lib/servidor/copiador.js";

const url = process.env.RESTAURAR_EM, arquivos = process.argv.slice(2);
if (!url || !arquivos.length) { console.error('Uso: RESTAURAR_EM="postgresql://..." node scripts/restaurar.mjs dados.ndjson.gz [arquivos.ndjson.gz]'); process.exit(1); }
const cliente = new pg.Client({ connectionString: url });
await cliente.connect();
try {
  // Preguiçoso: o segundo arquivo só abre quando chega a vez dele.
  const abrir = (a) => { const g = createGunzip(); createReadStream(a).on("error", (e) => g.destroy(e)).pipe(g); return g; };
  function* fluxos() { for (const a of arquivos) yield abrir(a); }
  console.table(await restaurar(cliente, fluxos()));
  console.log("Pronto. Todos precisam entrar de novo. As TVs continuam conectadas.");
} catch (e) { console.error(e.message); process.exitCode = 1; } finally { await cliente.end(); }
