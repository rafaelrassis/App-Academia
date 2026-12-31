# 27. Página de venda e painel da equipe

**Status:** Aprovada (31/12/2026)

## Objetivo

Uma academia conhece o sistema e pede o teste sozinha, e a equipe vê se o negócio anda.

## Regras

- **VEN-01** `/planos` mostra o que o sistema faz, os planos abertos a todas e o pedido de teste. Nada de número, cliente ou depoimento que não exista.
- **VEN-02** A página só abre para todos depois que a equipe coloca no ar, e precisa de pelo menos um plano. Antes, a equipe vê a prévia. No ar, a tela de entrar ganha um link para ela.
- **VEN-03** O pedido leva nome da academia, nome e WhatsApp. O mesmo número não repete enquanto espera resposta, e há limite por dia contra robôs.
- **VEN-04** A equipe é avisada no Início e no celular. "Abrir em teste" cria a academia e mostra o link da gestão. O pedido não abre academia sozinho. O respondido some depois de 180 dias.
- **VEN-05** O Painel mostra quanto os planos somam por mês, o recebido no mês, o atrasado, os testes por situação e quantos dos que terminaram viraram plano.
- **VEN-06** O Painel lista quem está há mais de 14 dias sem TV ligada, aula ou treino mudado, com mensagem pronta de WhatsApp.

## Critérios de aceite

1. Dada a página fora do ar, quando um visitante abre `/planos`, então não encontra nada.
2. Dado um pedido, quando a equipe toca em "Abrir em teste", então a academia nasce em teste e o link aparece.

## Decisões

- 31/12/2026, Rafael: "Faça todas sem perguntar", sobre a lista de 10 ideias. Textos e detalhes são proposta do Claude.
