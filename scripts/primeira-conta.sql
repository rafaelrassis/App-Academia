-- Cria a academia e a primeira conta de gestão (ACE-21) pelo SQL Editor do Neon.
-- Devolve um link, válido por 24 horas, para a pessoa criar a própria senha.
-- Rodar de novo não duplica nada: só gera outro link para a mesma conta.
WITH dados (academia, nome, email) AS (
  VALUES (
    'TROQUE: nome da academia',
    'TROQUE: seu nome',
    lower(trim('TROQUE: seu e-mail'))
  )
), a AS (
  INSERT INTO "Academia" (id, nome, "criadaEm")
  SELECT gen_random_uuid()::text, academia, now() AT TIME ZONE 'utc' FROM dados
  WHERE concat(academia, nome, email) NOT ILIKE '%troque:%' AND email LIKE '%_@_%._%'
    AND NOT EXISTS (SELECT 1 FROM "Academia")
  RETURNING id
), c AS (
  -- Senha sorteada que ninguém conhece: só vale a que a pessoa criar pelo link.
  INSERT INTO "Conta" (id, "academiaId", nome, email, "senhaHash", papel, situacao, "criadaEm")
  SELECT gen_random_uuid()::text, a.id, nome, email,
    encode(uuid_send(gen_random_uuid()), 'base64') || '.' || encode(sha256(uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid())), 'base64'),
    'GESTAO', 'ATIVA', now() AT TIME ZONE 'utc'
  FROM dados, a
  RETURNING id
), quem AS (
  SELECT id FROM c
  UNION ALL
  SELECT x.id FROM "Conta" x JOIN dados d ON d.email = x.email WHERE x.papel = 'GESTAO' AND x.situacao = 'ATIVA'
), link AS MATERIALIZED (
  SELECT id, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') AS codigo FROM quem
), n AS (
  INSERT INTO "NovaSenha" (hash, "contaId", "criadaEm", "expiraEm")
  SELECT encode(sha256(convert_to(codigo, 'UTF8')), 'hex'), id, now() AT TIME ZONE 'utc', now() AT TIME ZONE 'utc' + interval '24 hours' FROM link
)
SELECT 'https://app-academia-rho-five.vercel.app/sistema/nova-senha?codigo=' || codigo AS abra_este_link FROM link;
