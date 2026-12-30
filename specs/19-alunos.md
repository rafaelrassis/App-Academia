# 19. Alunos

**Status:** Aprovada (30/12/2026)

## Objetivo

O professor deixa a ficha de cada aluno pronta, e o aluno abre no próprio celular, sem conta.

## Regras

- **ALN-01** Professor e gestão cadastram alunos com nome, WhatsApp (opcional) e uma anotação curta (opcional). A tela pede para não anotar dados de saúde.
- **ALN-02** A lista tem busca por nome e separa ativos de arquivados. Cada unidade vê só os dela.
- **ALN-03** Cada aluno recebe até 10 treinos da academia, em ordem. O mesmo treino serve a vários alunos.
- **ALN-04** Cada aluno tem um link próprio, sorteado e sem conta. Ele abre os treinos dele com o texto salvo mais recente, sem depender da TV. A página mostra o primeiro nome do aluno e o nome da academia, nunca o telefone nem a anotação, e não entra em buscadores.
- **ALN-05** "Mandar no WhatsApp" abre a conversa com o aluno e o link pronto. "Trocar link" fecha o antigo.
- **ALN-06** Arquivar fecha o link e guarda o cadastro. Só a gestão apaga de vez, e aí não sobra nada do aluno.
- **ALN-07** Treino arquivado some da ficha. Se voltar, volta para ela.
- **ALN-08** Quem só edita (ACE-27) também cuida de alunos, porque isso não mexe nas TVs.
- **ALN-09** Na ficha, o aluno anota a carga em kg dos exercícios que não são só de tempo ou distância, e vê a da última vez, com a data. Vale para o mesmo exercício em outro treino dele.
- **ALN-10** A carga fica no sistema, ligada ao link: serve em outro celular, e quem tem o link também vê e muda. Uma por exercício e por dia, com as últimas 60. A página diz que o professor vê.
- **ALN-11** Em Alunos, "Evolução" mostra a última e a maior de cada exercício. Apagar o aluno apaga as cargas.

- **ALN-12** "Ver evolução" mostra um gráfico de linha da carga de cada exercício, com os valores em lista, na ficha do aluno e em Evolução. Aparece com pelo menos 2 dias anotados.

## Critérios de aceite

1. Dado um aluno com dois treinos, quando abre o link, então escolhe entre os dois.
2. Dado um aluno arquivado ou com o link trocado, quando alguém abre o link antigo, então não vê treino nenhum.

## Fora desta spec

Matrícula e mensalidade ([spec 22](22-mensalidade-do-aluno.md)), login e avaliação física ([spec 23](23-area-do-aluno.md)).

## Decisões

- 30/12/2026, Rafael: "Faz as telas do protótipo de 1 a 7 sem perguntar". As regras abaixo do que o protótipo mostra são escolha do Claude, para ele rever depois de usar.
- 30/12/2026, Rafael: "Faça todas as pequenas e médias". Entram as cargas do aluno (ALN-09 a 11). Os detalhes são proposta do Claude.

- 30/12/2026, Rafael: "Agora faça todas as ideias". Entra o gráfico de evolução (ALN-12).
