# 10. Importar PDF

**Status:** Codificada (28/12/2026)

## Objetivo

Aproveitar treinos que já existem em PDF sem digitar tudo de novo.

## Regras

- **PDF-01** Fica dentro de "Novo treino". Nome vazio usa o título do PDF; nome digitado vale mais.
- **PDF-02** O PDF é lido no próprio aparelho e o arquivo não é enviado. O texto lido fica guardado no treino até a conferência.
- **PDF-03** O sistema reconhece título, blocos (Aquecimento, Força, Metcon...), formato, minutos e exercícios com prescrição.
- **PDF-04** Linha com séries, repetições ou carga é exercício, mesmo com palavra de bloco. Exercício antes de qualquer bloco entra em "Bloco 1". Linha sem prescrição é ignorada.
- **PDF-05** Bloco sem formato reconhecido vira Séries. Bloco sem exercícios é descartado.
- **PDF-06** O treino nasce como Rascunho, com o aviso "Confira antes de enviar", quantos blocos e exercícios foram lidos e o texto original para comparar.
- **PDF-07** "Já conferi" tira o aviso e apaga o texto original. O aviso não impede o envio.
- **PDF-08** Cada erro tem mensagem própria: nenhum arquivo, não é PDF, com senha ou defeito, sem texto (foto ou escaneado), nenhum exercício encontrado.
- **PDF-09** Limite de 20 MB e 150 páginas. **[novo]**
- **PDF-10** Cancelar durante a leitura não cria treino.

### Vários dias de uma vez

- **PDF-11** Um PDF com vários dias vira um treino para cada dia, até 200 por vez. Fica em Treinos, "Importar meses"; "Novo treino" também percebe e oferece separar. Tudo é mostrado antes, e nada é criado sem confirmar.
- **PDF-12** O dia pode vir como data (04/01, 4 de janeiro), dia da semana (Segunda, SEG), semana (Semana 2, Semana de 04/01 a 10/01) ou nome em ordem (Treino A, Dia 1).
- **PDF-13** Com data no PDF, ela vale. Sem o ano, vale o mais próximo. Dia sem exercício, como descanso, fica de fora e é contado no aviso.
- **PDF-14** Só com dia da semana, a pessoa diz quando começa. Dá para repetir até uma data.
- **PDF-15** Só com nomes em ordem, a pessoa diz quando começa e em que dias da semana treina. Com "Repetir até", a sequência gira: A, B, C, A...
- **PDF-16** Tabela com um dia por coluna é lida coluna por coluna, com ou sem as semanas ao lado. Prescrição que caiu na linha de baixo volta para o exercício.
- **PDF-17** Cada treino fica marcado no seu dia. No dia, ele é o destaque do Início, pronto para iniciar a aula, para professor e gestão. O Início mostra também o treino do próximo dia marcado, para conferir na véspera. Data que já passou não entra; dia que já tem treino vem desmarcado.
- **PDF-18** A gestão pode, na mesma tela, programar as TVs e o horário: o treino do dia aparece sozinho. Horário que já existe naquela data fica como está, e o resultado avisa.
- **PDF-19** Dá para desfazer uma importação inteira: os treinos vão para Arquivados e saem dos dias e das TVs. Professor só desfaz a que ele fez e que não está nas TVs.
- **PDF-20** Onde se escolhe o PDF há um exemplo com um mês de treinos, para ver em PDF ou baixar em Word ou Excel e preencher. O exemplo sempre importa sem erro.
- **PDF-21** No mesmo lugar, um aviso: documento de outro formato pode ser escolhido mesmo assim, e a equipe libera em breve.
- **PDF-22** Quando o formato não é entendido (sem texto, sem dias, sem exercícios, Word ou foto), a tela diz que ele é novo e oferece "Enviar para a equipe". O mesmo botão aparece na conferência, para quando a leitura saiu errada. Só nesse caso, e por escolha da pessoa, o arquivo sai do aparelho (exceção à PDF-02). Até 3,5 MB e 10 em análise por academia. A academia acompanha: Em análise ou Liberado.
- **PDF-23** Conta marcada como equipe, só pelo banco, vê em "Formatos novos" os documentos de todas as academias, baixa e marca como liberado. Liberar apaga o arquivo. O Início dela avisa quando há documento esperando.
- **PDF-24** Cada documento novo manda um e-mail para as contas da equipe, com a academia, quem enviou, o nome do arquivo e o link de "Formatos novos". O documento não vai no e-mail. Se o e-mail falhar, o envio da academia continua valendo.
- **PDF-25** Planilha .xlsx ou .csv entra pelos mesmos lugares do PDF, com as mesmas regras e a mesma conferência, e também é lida só no aparelho. O .xls antigo pede para salvar como .xlsx. Linha, coluna e folha escondidas ficam de fora.
- **PDF-26** Com um alto de colunas (Exercício e Séries, Repetições, Carga ou Descanso), cada linha é um exercício, com qualquer texto na prescrição. As colunas Data ou Dia, Treino, Bloco e Semana são opcionais, e célula vazia repete a de cima. Vale também um grupo de colunas por dia, lado a lado.
- **PDF-27** Sem esse alto, a planilha é lida como o PDF, inclusive com um dia por coluna. Uma folha por treino vira um dia por folha.
- **PDF-28** Quadro da semana de box é entendido: um dia por coluna, com o dia da semana e a data, o título do bloco em letra maior com o tempo ("Força - 15 min"), o formato embaixo e os exercícios com a quantidade na frente ("12 Remada", "250 m Corrida"). Todo exercício entra, mesmo sem quantidade.
- **PDF-29** O formato sai do texto embaixo do título: AMRAP, EMOM, Tabata, For time ou Rounds. Sequência como 21-15-9 vira For time, e escada sem fim vira AMRAP. O que não cabe no formato (7 rounds, 21-15-9, em dupla) fica no nome do bloco.
- **PDF-30** Bloco só com título, como o aquecimento, fica com o tempo dele e o título como exercício, para o relógio da aula não perder a parte.
- **PDF-31** Texto inclinado de capa e enfeite é ignorado, palavra partida pelo PDF é juntada, e nome quebrado em duas linhas volta a ser um só. Dia só com feriado conta como dia sem exercício.
- **PDF-32** Treino de data que já passou vem desmarcado e pode entrar sem dia, um por um ou todos de uma vez.
- **PDF-33** "Usar de novo", em Importações feitas, repete um período: a pessoa diz quando começa e cada treino vai para o mesmo dia da semana. São cópias do jeito que os treinos estão hoje, com a mesma conferência, a programação das TVs e o Desfazer. Treino que cai antes do começo fica de fora, dia que já tem treino vem desmarcado, e treino já conferido não pede para conferir de novo.
- **PDF-34** "Conferir em sequência" mostra um treino importado por vez, do dia mais próximo para o mais distante, com a tela da TV, o que foi lido e o texto do arquivo. "Está certo" confere e abre o próximo, "Corrigir" abre o editor e "Pular" deixa para depois. Não há "aprovar todos": a conferência existe para alguém olhar cada um.
- **PDF-35** No quadro da semana, "40 on 20 off" vira os tempos do bloco (TRE-25). No EMOM, só quando fecha o minuto; sem formato escrito, o bloco vira Tabata com esses tempos.
- **PDF-36** Ao importar meses ou usar de novo, a tela lista os feriados do período. O que está marcado no Calendário já vem pulado: o treino vai para o próximo dia de treino e os seguintes andam junto, até haver um dia vazio. Os nacionais não marcados aparecem para a pessoa escolher. Se o arquivo traz a data escrita, nada vem pulado.
- **PDF-37** Foto do treino e PDF sem texto são lidos por reconhecimento de imagem, no próprio aparelho: o arquivo não sai dele. Na primeira vez o aparelho baixa o leitor. O PDF vai até 10 páginas.
- **PDF-38** A tela mostra o andamento, dá para cancelar, e avisa que letra de mão quase nunca é lida. O treino lido passa pela conferência de sempre (PDF-06).

## Critérios de aceite

1. Dada a linha "Finalizador - AMRAP 10", então cria o bloco Finalizador, AMRAP, 10 min.
2. Dada a linha "Agachamento com barra 4 x 8 90s", então cria o exercício "Agachamento com barra" com a prescrição "4 x 8 90s".
3. Dada a foto nítida de um treino impresso, então os exercícios aparecem para conferir, e a foto não sai do aparelho.
4. Dado um PDF com Treino A, B e C, começo em 04/01, segunda, quarta e sexta, e repetição até 31/03, então cria 3 treinos e marca 38 dias.
5. Dado um treino importado para hoje, quando o professor abre o Início, então ele está em destaque com "Iniciar aula".

## Decisões

- 29/12/2026, Rafael: "pode fazer tudo", com a leitura de Excel (PDF-25 a 27).
- 29/12/2026, Rafael: recebe formato novo por e-mail, em vez de abrir issue no GitHub.
- 29/12/2026, Rafael: em formato novo, o sistema avisa que ele é novo e que a equipe vai liberar em breve, e o documento é enviado pelo app. Substitui o contato com o suporte.
- 29/12/2026, Rafael: a importação fica como está por enquanto. Exemplo de arquivo para o usuário, e cada formato específico é liberado a pedido.
- 29/12/2026, Rafael: a importação pode ser de meses; o sistema lê, cria os treinos, e quando o professor chega o do dia já está pronto. Os detalhes (PDF-12 a 19) são proposta do Claude.
- 28/12/2026, Rafael: spec aprovada. PDF escaneado ou foto de quadro fica sem leitura por imagem por agora; Rafael vai mandar 5 PDFs de exemplo para medir quantos falham antes de reconsiderar.
- 28/12/2026, Rafael: o aviso de conferência não impede o envio (já coberto por PDF-07).
- 29/12/2026, Rafael: mandou o primeiro PDF real da academia para ajustar a leitura (PDF-28 a 32). O documento não entra no repositório, que é público.
- 29/12/2026, Rafael: "sim", sobre usar de novo um mês importado (PDF-33).
- 29/12/2026, Rafael: "ja olhei, pode prosseguir", com a conferência em sequência (PDF-34).
- 29/12/2026, Rafael: "Sim", sobre tempos de força e descanso ajustáveis no bloco (PDF-35).
- 30/12/2026, Rafael: "Testei funcionou, iniciei o 2", com a etapa 2. Entra a importação que pula feriados (PDF-36).
- 30/12/2026, Rafael: "Faça todas as pequenas e médias". Entra a leitura de foto e PDF escaneado (PDF-37 e 38), no lugar do critério 3 antigo. Os detalhes são proposta do Claude.
