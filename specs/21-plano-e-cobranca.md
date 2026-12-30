# 21. Plano e cobrança

**Status:** Aprovada (30/12/2026)

## Objetivo

A equipe do Treino na TV cobra cada unidade por mês, e a gestão vê o plano, o uso e como pagar.

## Regras

- **COB-01** A equipe cria planos com nome, valor por mês, limite de TVs e limite de professores (vazio é sem limite).
- **COB-02** A equipe escolhe o plano e o dia de vencimento de cada unidade. Sem plano, valem 2 TVs e professores sem limite, e nada é cobrado.
- **COB-03** O limite de professores conta contas ativas que não são da gestão. Ele vale para entrar gente nova: aprovar, aceitar convite e reativar. Baixar o plano não tira ninguém nem desconecta TV.
- **COB-04** A mensalidade de cada mês aparece sozinha, com o valor do plano naquele momento. A primeira é a do próximo vencimento depois da escolha do plano. Mudar o valor do plano não muda mensalidade já criada.
- **COB-05** A gestão vê, em Plano e cobrança, o plano, o uso, as mensalidades e o Pix de cada uma em aberto: QR code e "copia e cola", com o valor.
- **COB-06** A equipe cadastra uma vez quem recebe: chave Pix, nome e cidade. Sem isso, a tela pede para falar com a equipe.
- **COB-07** Quem marca como paga é a equipe, depois de ver o dinheiro na conta. Dá para desfazer.
- **COB-08** Atraso só gera aviso, no Início da gestão e na lista da equipe. Nada é bloqueado sozinho, porque TV apagada no meio da aula é pior que mensalidade atrasada.

## Critérios de aceite

1. Dado um plano com 1 TV e uma já conectada, quando a gestão tenta conectar outra, então o sistema explica o limite do plano.
2. Dada uma mensalidade vencida, então a gestão vê o aviso e as TVs continuam.
3. Dada a gestão de uma academia, quando tenta marcar a própria mensalidade como paga, então a ação é recusada.

## Fora desta spec

Cartão, cobrança automática, nota fiscal e baixa automática do Pix. Dependem de conta em um serviço de pagamento.

## Decisões

- 30/12/2026, Rafael: "Faz as telas do protótipo de 1 a 7 sem perguntar". As regras abaixo do que o protótipo mostra são escolha do Claude, para ele rever depois de usar.
