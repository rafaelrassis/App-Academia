// Lê e escreve o arquivo de backup (BKP-01 e 06). Uma linha por registro, em JSON feito pelo próprio Postgres,
// que também o lê de volta: datas, arquivos e listas voltam iguais.
import { createInterface } from "node:readline";

// Entradas abertas e links de uso único: vencem logo e não fazem falta (BKP-03). O controle dos backups também fica fora.
export const FORA = ["_prisma_migrations", "Backup", "Sessao", "SessaoDeAluno", "NovaSenha", "Convite", "ConviteDeAluno", "Cadastro", "CodigoTV", "TentativaLogin"];
const q = (nome) => `"${nome.replaceAll('"', '""')}"`;

export async function tabelasDo(cliente) {
  const { rows } = await cliente.query(`SELECT c.relname AS nome, bool_or(a.atttypid = 'bytea'::regtype) AS pesada
    FROM pg_class c JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
    WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r' AND c.relname <> ALL($1) GROUP BY c.relname ORDER BY c.relname`, [FORA]);
  return rows;
}
const migracaoDo = async (cliente) => (await cliente.query(`SELECT migration_name AS m FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY migration_name DESC LIMIT 1`)).rows[0]?.m ?? "";

// Chamar dentro de uma transação REPEATABLE READ: todas as tabelas saem do mesmo instante.
export async function* linhasDoBackup(cliente, tipo, conta = {}) {
  const tabelas = (await tabelasDo(cliente)).filter((t) => t.pesada === (tipo === "arquivos"));
  yield `${JSON.stringify({ treinoNaTV: 1, tipo, migracao: await migracaoDo(cliente), tabelas: tabelas.map((t) => t.nome) })}\n`;
  let total = 0;
  for (const { nome, pesada } of tabelas) {
    await cliente.query(`DECLARE copia NO SCROLL CURSOR FOR SELECT row_to_json(t)::text AS l FROM ${q(nome)} t`);
    for (;;) {
      const { rows } = await cliente.query(`FETCH ${pesada ? 4 : 500} FROM copia`);
      if (!rows.length) break;
      total += rows.length;
      yield rows.map((r) => `${JSON.stringify(nome)}\t${r.l}\n`).join("");
    }
    await cliente.query("CLOSE copia");
  }
  conta.linhas = total;
  yield `${JSON.stringify({ fim: total })}\n`;
}

// BKP-06. `fluxos`: o de dados e, se houver, o de arquivos. Tudo ou nada.
export async function restaurar(cliente, fluxos) {
  await cliente.query("BEGIN");
  try {
    if ((await cliente.query(`SELECT 1 FROM "Academia" LIMIT 1`)).rows.length) throw new Error("O banco de destino já tem academias. Use um banco vazio.");
    const existentes = await tabelasDo(cliente), nomes = new Set(existentes.map((t) => t.nome)), migracao = await migracaoDo(cliente);
    // Sem as ligações entre tabelas, a ordem não importa. Elas voltam no fim, e o Postgres confere tudo.
    const ligacoes = (await cliente.query(`SELECT c.conname AS nome, r.relname AS tabela, pg_get_constraintdef(c.oid) AS def, f.relname AS alvo,
        (SELECT attname FROM pg_attribute WHERE attrelid = c.conrelid AND attnum = c.conkey[1]) AS coluna,
        (SELECT attname FROM pg_attribute WHERE attrelid = c.confrelid AND attnum = c.confkey[1]) AS chave
      FROM pg_constraint c JOIN pg_class r ON r.oid = c.conrelid JOIN pg_class f ON f.oid = c.confrelid WHERE c.contype = 'f' AND c.connamespace = 'public'::regnamespace`)).rows;
    for (const l of ligacoes) await cliente.query(`ALTER TABLE ${q(l.tabela)} DROP CONSTRAINT ${q(l.nome)}`);
    const contagem = {};
    for (const fluxo of fluxos) {
      let cab = null, fim = null, lidas = 0, tabela = null, lote = [], peso = 0;
      const solta = async () => {
        if (lote.length) await cliente.query(`INSERT INTO ${q(tabela)} SELECT * FROM json_populate_recordset(NULL::${q(tabela)}, $1::json)`, [`[${lote.join(",")}]`]);
        lote = []; peso = 0;
      };
      for await (const linha of createInterface({ input: fluxo, crlfDelay: Infinity })) {
        if (!cab) {
          cab = JSON.parse(linha);
          if (cab.treinoNaTV !== 1) throw new Error("Este arquivo não é um backup do Treino na TV.");
          if (cab.migracao !== migracao) throw new Error(`O backup é da versão ${cab.migracao} do banco, e o destino está em ${migracao || "nenhuma"}. Volte o código para a versão do backup, rode npm run banco:migrar e tente de novo.`);
          continue;
        }
        const i = linha.indexOf("\t");
        if (i < 0) { fim = JSON.parse(linha).fim; continue; }
        const nome = JSON.parse(linha.slice(0, i));
        if (!nomes.has(nome)) throw new Error(`Tabela desconhecida: ${nome}.`);
        if (nome !== tabela || lote.length >= 500 || peso > 8e6) { await solta(); tabela = nome; }
        lote.push(linha.slice(i + 1)); peso += linha.length; lidas++;
        contagem[nome] = (contagem[nome] ?? 0) + 1;
      }
      await solta();
      if (fim !== lidas) throw new Error("O arquivo está cortado: faltam registros. Use outro backup.");
    }
    // Os arquivos são de outro dia: o que perdeu o dono sai.
    for (const l of ligacoes) if (existentes.find((t) => t.nome === l.tabela)?.pesada) await cliente.query(`DELETE FROM ${q(l.tabela)} x WHERE x.${q(l.coluna)} IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ${q(l.alvo)} y WHERE y.${q(l.chave)} = x.${q(l.coluna)})`);
    for (const l of ligacoes) await cliente.query(`ALTER TABLE ${q(l.tabela)} ADD CONSTRAINT ${q(l.nome)} ${l.def}`);
    await cliente.query("COMMIT");
    return contagem;
  } catch (e) { await cliente.query("ROLLBACK"); throw e; }
}
