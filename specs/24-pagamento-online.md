# 24. Pagamento que se confirma sozinho

**Status:** Aprovada (30/12/2026)

## Objetivo

Quem paga usa Pix ou cartão na página do Mercado Pago, e a cobrança vira "Paga" sem ninguém conferir.

## Regras

- **PAG-01** Serve às duas cobranças: a do Treino na TV para a academia (spec 21) e a da academia para o aluno (spec 22). Cada um liga a própria conta do Mercado Pago, e o dinheiro vai direto para ela.
- **PAG-02** O número do cartão nunca passa pelo Treino na TV.
- **PAG-03** A chave da conta (Access Token) fica cifrada no banco e nunca volta para a tela. O segredo que decifra fica fora do banco. Sem ele, a tela explica que falta ligar.
- **PAG-04** O aviso de pagamento não é prova. O sistema pergunta ao Mercado Pago e só marca como paga se a referência, a moeda e o valor baterem.
- **PAG-05** Também confere quando a pessoa volta da página de pagamento.
- **PAG-06** Devolução ou contestação reabre a cobrança que o Mercado Pago tinha pago. A marcada à mão não muda.
- **PAG-07** O Pix direto (chave e copia e cola) continua disponível, com baixa à mão. Sem conta ligada, é o único.

## Critérios de aceite

1. Dado um aviso falso com o código de uma cobrança, quando chega, então nada é marcado.
2. Dado um pagamento de valor menor, então a cobrança continua aberta.

## Fora desta spec

Cobrança automática todo mês no cartão, divisão do dinheiro e boleto à parte.

## Decisões

- 30/12/2026, Rafael: "Agora faça todas as ideias". Mercado Pago é escolha do Claude: tem Pix e cartão na mesma página e não pede CPF do aluno ao sistema. Taxas publicadas em dezembro de 2026: Pix 0,99%, cartão de 3,98% a 4,98% (https://www.mercadopago.com.br/ajuda/33399).
