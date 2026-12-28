# App-Academia

## Fase atual
- Código liberado spec por spec (28/12/2026: spec 1, acesso e papéis). Só spec com status Aprovada, e depois do pedido do Rafael, vira código.
- O sistema real fica em `app/sistema` e `lib/servidor`. As outras rotas de `app/` e `public/telas` são o protótipo publicado: não quebre, e não dependa do banco nelas.
- Specs ficam só em `specs/`, uma por funcionalidade. Nunca em `docs/superpowers/`.
- Cite o código da regra (`ACE-05`) nos testes e commits.

## Superpowers
O plugin está instalado para a fase de implementação. Estas regras valem sobre as skills dele.

- **Não use** as skills em specs, protótipo, texto, estilo e ajustes pequenos.
- **Use** quando o Rafael liberar o código, em:
  - funcionalidade que mexe em tela, API e banco
  - migração do Prisma ou mudança em dados existentes
  - login, permissões e pagamentos
  - bug difícil ou que já voltou
  - refatoração grande
- Ao usar, parta da spec em `specs/` e salve os planos em `specs/planos/`.
