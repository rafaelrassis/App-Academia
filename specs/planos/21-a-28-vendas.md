# Plano: 10 ideias de venda e cobrança (specs 21, 23, 24, 27 e 28)

1. Migração só acrescenta colunas e tabelas: `Academia` (teste e contratação), `Plano.reservadoId`, `Assinatura`, `Nota`, `ConfigDeNota`, `PaginaDeVenda`, `PedidoDeTeste`.
2. `lib/servidor/cobranca.js`: teste pela primeira TV (guarda `testeAte` com a espera somada, e `testeDias` até começar), plano reservado, avisos e dados.
3. `lib/servidor/assinatura.js`: `preapproval` sem plano, situação "pending". Trava por academia no banco. Conferência pela rotina diária e ao abrir a tela, sem depender de aviso.
4. `lib/servidor/nota.js`: referência fixa por mensalidade; quem grava a linha primeiro envia.
5. `lib/servidor/vendas.js`: página, pedidos e painel.

## Pendente de provar

- Cartão automático com conta real do Mercado Pago, e nota com token real da Focus NFe.
- E-mail ao aluno: depende de `RESEND_API_KEY` e `EMAIL_REMETENTE`.
