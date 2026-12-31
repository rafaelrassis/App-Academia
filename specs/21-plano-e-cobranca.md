# 21. Plano e cobrança

**Status:** Aprovada (30/12/2026)

## Objetivo

A equipe do Treino na TV cobra cada unidade por mês, e a gestão vê o plano, o uso e como pagar.

## Regras

- **COB-01** A equipe cria planos com nome, valor por mês, limite de TVs e limite de professores (vazio é sem limite).
- **COB-02** A equipe escolhe o plano e o dia de vencimento de cada unidade. Toda unidade está em um plano, em teste ou isenta: não há plano grátis (COB-09).
- **COB-03** O limite de professores conta contas ativas que não são da gestão. Ele vale para entrar gente nova: aprovar, aceitar convite e reativar. Baixar o plano não tira ninguém nem desconecta TV.
- **COB-04** A mensalidade de cada mês aparece sozinha, com o valor do plano naquele momento. A primeira é a do próximo vencimento depois da escolha do plano. Mudar o valor do plano não muda mensalidade já criada.
- **COB-05** A gestão vê, em Plano e cobrança, o plano, o uso, as mensalidades e o Pix de cada uma em aberto: QR code e "copia e cola", com o valor.
- **COB-06** A equipe cadastra uma vez quem recebe: chave Pix, nome e cidade. Sem isso, a tela pede para falar com a equipe.
- **COB-07** Quem marca como paga é a equipe, depois de ver o dinheiro na conta. Dá para desfazer.
- **COB-08** Atraso só gera aviso, no Início da gestão e na lista da equipe. Mensalidade atrasada não bloqueia nada sozinha, porque TV apagada no meio da aula é pior que mensalidade atrasada.

### Teste e isenção

- **COB-09** Isenção é escolha da equipe, academia por academia. A isenta e a que está em teste têm 2 TVs, professores sem limite e nada a pagar. As academias que já existiam sem plano ficaram isentas.
- **COB-10** Academia nova começa em teste, em um plano ou isenta. Quando os dias contam está em COB-15. O teste tem um último dia, e a equipe pode mudar essa data em cada academia.
- **COB-11** A equipe ajusta quantos dias dura o teste (padrão 14) e quantos dias depois dele o sistema pausa (padrão 7; vazio só avisa). Os dias do teste valem para os próximos; o prazo da pausa vale para todos.
- **COB-12** O Início avisa a gestão nos 5 últimos dias do teste e depois dele, com a data da pausa. A equipe também é avisada, até 30 dias depois do fim.
- **COB-13** Em teste ou depois dele, a gestão escolhe o plano e o dia de vencimento em Plano e cobrança. O plano precisa caber no uso atual. A primeira mensalidade é a do primeiro vencimento depois do fim do teste.
- **COB-14** Pausada, a academia não entra nas telas do sistema: a gestão vê a escolha de plano, e o professor, o pedido para falar com ela. A TV mostra só o nome da academia, e o treino no celular some. Nada é apagado, e tudo volta quando ela escolhe um plano ou a equipe muda a data. Com uma aula em andamento, a pausa espera a aula acabar. Site e área do aluno continuam.
- **COB-15** Os dias do teste contam da primeira TV conectada. Sem TV em 30 dias, começam sozinhos. Quando a equipe escolhe a data à mão, vale a data.
- **COB-16** Um plano pode ser reservado para uma academia. Só ela vê e contrata, e ele não aparece na página de venda.
- **COB-17** O Início avisa a gestão e a equipe nos 3 dias antes do vencimento. A equipe tem a mensagem pronta de WhatsApp para cada mensalidade em aberto e para cada teste no fim, acabado ou em pausa.
- **COB-18** A gestão ou a equipe preenche os dados da contratação: WhatsApp, CPF ou CNPJ, nome e e-mail da nota. São opcionais, mas a nota fiscal depende deles.

## Critérios de aceite

1. Dado um plano com 1 TV e uma já conectada, quando a gestão tenta conectar outra, então o sistema explica o limite do plano.
2. Dada uma mensalidade vencida, então a gestão vê o aviso e as TVs continuam.
3. Dada a gestão de uma academia, quando tenta marcar a própria mensalidade como paga, então a ação é recusada.
4. Dado um teste que acabou há 7 dias, então tudo funciona; no dia seguinte, o sistema pausa.
5. Dada uma academia pausada, quando a gestão escolhe um plano, então telas e TVs voltam na hora.
6. Dada uma academia isenta, então ela não recebe aviso nem cobrança.

## Fora desta spec

Cartão automático está na [spec 24](24-pagamento-online.md) e nota fiscal, na [28](28-nota-fiscal.md).

## Decisões

- 31/12/2026, Rafael: "Faça todas sem perguntar", sobre a lista de 10 ideias. Entram COB-15 a 18. Os 30 dias de espera pela TV são proposta do Claude, para uma academia não usar o resto do sistema de graça sem conectar TV.
- 31/12/2026, Rafael: sem plano grátis, com isenção para academias escolhidas e teste com prazo ajustável. Escolheu "Pausar após 7 dias" quando o teste acaba sem plano. Os 14 dias, os avisos e a escolha do plano pela gestão são proposta do Claude.
- 30/12/2026, Rafael: "Faz as telas do protótipo de 1 a 7 sem perguntar". As regras abaixo do que o protótipo mostra são escolha do Claude, para ele rever depois de usar.
