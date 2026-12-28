# Plano: acesso e papéis

**Spec:** [01-acesso.md](../01-acesso.md)
**Objetivo:** contas reais, com papel conferido no servidor, cadastro com aprovação e uma academia pronta para virar várias.
**Execução:** nativa, com teste antes do código (Superpowers: test-driven-development).

## Decisões técnicas

| Decisão | Motivo |
| --- | --- |
| Sistema real em `/sistema`; protótipo intacto nas rotas atuais | O protótipo está publicado e não tem banco. Quando ele sair, o prefixo some |
| Sessão no banco, com o hash do código no lugar do código | Desativar conta ou mudar papel vale no pedido seguinte (ACE-10) |
| Senha com `scrypt` do Node, sem biblioteca de login | Poucas regras, e todas próprias da spec |
| O cadastro só vira conta depois de confirmar o e-mail | Ninguém ocupa o e-mail de outra pessoa com uma senha própria |
| Links do e-mail abrem uma página com botão | Antivírus de e-mail abre links sozinho e gastaria o uso único |
| E-mails saem depois da resposta (`after`) | O tempo de resposta não revela se a conta existe (ACE-02, 03, 20) |
| Prisma 7.10.1 | O CLI `prisma` já está na 8, mas o `@prisma/client` estável ainda é 7 |
| Toda leitura e mudança de conta filtra por `academiaId` | GER-07 e ACE-13 |

## Tarefas

- [x] **1. Banco.** `prisma/schema.prisma` e migração: `Academia`, `Conta`, `Sessao`, `Cadastro`, `NovaSenha`, `TentativaLogin`.
- [x] **2. Entrar e sair.** `lib/servidor/senha.js`, `acesso.js`. ACE-01, 02, 05, 10, 16, 22.
- [x] **3. Cadastro e nova senha.** `acesso.js`, `correio.js`. ACE-03, 04, 14, 15, 20.
- [x] **4. Gestão de contas.** `contas.js`, `scripts/instalar.mjs`. ACE-10, 11, 13, 17, 19, 21.
- [x] **5. Telas.** `app/sistema`. ACE-06, 07, 08, 09, 12, 18.
- [x] **6. Verificação.** Testes de regra (`npm test`), critérios de aceite no navegador e protótipo sem mudança.

## Casos que a spec não cita

- Várias senhas erradas ao mesmo tempo não passam do limite de 5.
- Duas pessoas da gestão se rebaixando ao mesmo tempo: uma fica.
- Dois cliques no mesmo link: só o primeiro vale.
- E-mail com maiúsculas ou espaços é o mesmo e-mail.
- Trocar a senha derruba os outros aparelhos.
- Pedido recusado por engano: a gestão ainda pode aprovar.
- Link de confirmar e-mail vale 24 horas; no máximo 3 e-mails por hora para o mesmo endereço.

## Fora deste plano

A conexão da TV (spec 2) e a Programação (spec 5) têm só uma página de aviso. A Programação já exige gestão.
