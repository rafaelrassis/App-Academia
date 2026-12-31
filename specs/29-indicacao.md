# 29. Indicação com um mês grátis

**Status:** Aprovada (31/12/2026)

## Objetivo

A academia que já usa o sistema traz outra e ganha por isso.

## Regras

- **IND-01** Com a página de venda no ar, a gestão com plano ou em teste vê o seu link em Plano e cobrança. Quem abre o link vê o nome de quem indicou, e o pedido de teste guarda isso.
- **IND-02** O mês grátis nasce quando a indicada paga a primeira mensalidade. Mês grátis da própria indicada não conta. Cada indicada vale um mês, sem limite de indicadas e sem prazo.
- **IND-03** O mês entra sozinho na mensalidade aberta mais antiga, que passa a valer zero e não gera nota. Sem mensalidade aberta, espera a próxima. Quem está em teste usa quando contratar.
- **IND-04** Com o cartão automático ligado, o mês espera, porque o Mercado Pago não pula um mês. A gestão é avisada no Início e usa por um botão, que desliga o cartão e deixa a próxima mensalidade grátis. Depois ela pode ligar o cartão de novo.
- **IND-05** A equipe pode dizer quem indicou ao abrir a academia ou em Dados, para quem chegou sem o link. Depois de usado, o mês não muda mais. Uma academia não indica a si mesma nem quem a indicou.
- **IND-06** A indicada testa por mais dias: 30 por padrão, ajustável em Planos e pagamentos, e nunca menos que o teste comum. Vale pelo link e quando a equipe abre a academia dizendo quem indicou. Marcar a indicação depois, em Dados, não muda o teste em curso.
- **IND-07** Às 10h, a gestão de quem ganhou um mês recebe o aviso no celular, se ligou os avisos em Minha conta. Uma vez por indicada. O Início também mostra, por 7 dias, com o convite para indicar outra.

## Critérios de aceite

1. Dada uma indicada que só está em teste, então quem indicou ainda não ganhou nada.
2. Dado o primeiro pagamento da indicada, quando a mensalidade de quem indicou está aberta, então ela aparece como grátis.
3. Dado um pagamento devolvido antes do uso, então o mês não é dado.

## Fora desta spec

Desconto na mensalidade para a indicada, prêmio em dinheiro e mês grátis para o aluno. Pagamento devolvido depois que o mês foi usado não tira o mês.

## Decisões

- 31/12/2026, Rafael: "Sim" para a ideia "indicação com um mês grátis". O mês vale o plano de quem indicou, sem limite de indicadas, por escolha do Claude.
- 31/12/2026, Rafael: "Sim" para a indicada ter 30 dias de teste em vez de 14.
- 31/12/2026, Rafael: "Sim" para avisar no celular quando ganhar o mês. O horário é escolha do Claude.
