# 6. Aula ao vivo

**Status:** Em construção; aprovada (28/12/2026)

## Objetivo

O professor conduz a aula pelo celular e a turma acompanha exercício, tempo e descanso pela TV.

## Histórias

- Como professor, inicio a aula nas TVs que escolher, com contagem para a turma se preparar.
- Como professor, mostro o bloco inteiro ou um exercício por vez.
- Como aluno, ouço quando o descanso acaba.

## Regras

### Iniciar

- **AUL-01** A aula começa pelo Início, pela lista de treinos ou depois de um envio, com um treino [válido](03-treinos.md).
- **AUL-02** A pessoa escolhe uma ou mais TVs. Já vêm marcadas as que mostram o treino ou o têm ainda hoje na programação. TV sem conexão ou em aula não pode ser escolhida.
- **AUL-03** Contagem antes de iniciar: nenhuma, 5 ou 10 segundos (padrão: 10).
- **AUL-04** Iniciar também envia as mudanças pendentes do treino, e a tela avisa antes.
- **AUL-05** A aula usa uma cópia do treino. Editar o treino não muda a aula.
- **AUL-06** Cada TV tem no máximo uma aula. TVs diferentes podem ter aulas diferentes ao mesmo tempo. **[novo]** (o protótipo permite uma aula em toda a academia)

### Cronômetro

- **AUL-07** Bloco com minutos conta para trás e mostra "Tempo encerrado" no zero, sem avançar sozinho. Bloco livre conta para a frente.
- **AUL-08** Pausar congela o tempo do bloco e do descanso; Retomar continua de onde parou.
- **AUL-09** Trocar de bloco zera o tempo, tira a pausa, cancela o descanso e volta ao primeiro exercício.
- **AUL-10** Celular e TVs mostram o mesmo tempo, com diferença máxima de 1 segundo. **[novo]**
- **AUL-24** No EMOM, o relógio grande conta cada minuto e mostra "Minuto 3 de 12".
- **AUL-25** No Tabata, conta 20 segundos de força e 10 de descanso e mostra "Força, série 3 de 8". O descanso aparece em outra cor.
- **AUL-26** Só a TV toca: um toque agudo em cada minuto ou força, um grave no descanso do Tabata e três no fim do bloco. O exercício não troca sozinho.
- **AUL-30** No EMOM, a TV dá um bipe curto em 3, 2 e 1 segundos do fim de cada minuto, em qualquer modo, com ou sem numeração. O toque da troca (AUL-26) vem logo depois. Pausada ou sem som, não toca.
- **AUL-31** No Tabata, os mesmos bipes tocam nos 3 segundos finais de cada descanso, menos no último, que termina com o toque de fim do bloco. No fim da força não há bipe, só o toque grave (AUL-26).
- **AUL-32** Os tempos do bloco (TRE-25) mandam no relógio, na cor do descanso, nos toques e nos bipes. EMOM com descanso funciona como o Tabata: toque grave no fim da força e bipes no fim do descanso, e "A seguir" (AUL-29) fica o descanso inteiro.
- **AUL-33** "Avançar sozinha", desligado por padrão, ao iniciar ou durante a aula: quando o tempo do bloco acaba, a TV toca três toques, mostra "Próximo bloco em 10" com o nome dele, dá bipes em 3, 2 e 1 e começa o bloco com um toque. Bloco sem minutos e o último bloco esperam o professor. Pausar segura a passagem, e trocar de bloco à mão vale sempre. Ligar com o tempo já encerrado começa a contagem na hora. Funciona com o celular fechado e com a TV sem internet.
- **AUL-34** A gestão escolhe em Aparência quantos segundos antes o "A seguir" aparece: 5, 10 (padrão), 15, 20, 30 ou não mostrar.
- **AUL-35** "cad 2-1-2" (ou "cadência", ou "tempo") na prescrição vira uma linha própria, "Cadência 2-1-2", quando a TV mostra um exercício por vez. A palavra é obrigatória, porque "3-2-1" pode ser repetição.
- **AUL-36** Dá para iniciar a aula com um bloco só, pela tela Iniciar aula ou pelo próprio bloco no treino. A TV mostra só ele, com o relógio, e volta para a programação quando a aula encerra.

### O que a TV mostra

- **AUL-11** "Bloco inteiro" (padrão): nome do bloco, tempo e todos os exercícios.
- **AUL-12** "Um exercício": exercício atual em destaque, posição (2 de 4), prescrição, tempo e até 3 seguintes, ou o próximo bloco.
- **AUL-13** Trocar o modo ou o exercício não para o cronômetro do bloco. Os dois cancelam o descanso.
- **AUL-14** No último exercício do bloco, o botão de avançar vira "Próximo bloco".
- **AUL-21** Treino [dividido em duas telas](04-envio-para-a-tv.md) não alterna durante a aula: a TV fica no bloco que está acontecendo. Quando a aula acaba, volta a alternar.
- **AUL-27** "Relógio grande": o tempo ocupa a largura da TV, na cor da academia, com o formato, "Bloco 3 de 4" e os exercícios em cartões embaixo. Pausado e tempo encerrado mudam a cor, e o descanso do Tabata também. Com muitos exercícios, o relógio encolhe para eles caberem. A escolha vale até o fim da aula.
- **AUL-28** No EMOM com exercícios numerados ("MIN 1 - ...", "MIN 2 - ..."), a TV e o celular destacam o do minuto atual, em "Bloco inteiro" e "Relógio grande". Acabou a lista, volta ao primeiro. Exercício sem número acompanha o de cima. Sem numeração, ou com faixa ("MIN 1 a 3"), nada é destacado, porque pode ser tudo no mesmo minuto. Em "Um exercício", quem troca é o professor (AUL-26).
- **AUL-29** Nos 10 segundos finais de cada minuto do EMOM numerado, a TV mostra "A seguir" e o próximo exercício no lugar do título, e o celular mostra o mesmo embaixo do relógio. Não aparece no último minuto do bloco, com a aula pausada nem em "Um exercício".

### Descanso

- **AUL-15** Disponível no modo "Um exercício", exceto na pausa e na contagem inicial.
- **AUL-16** A duração sai da prescrição, depois das séries: `4 × 10 · 90s` dá 90 s. Em `3 × 40s`, o tempo é do exercício e o descanso é o padrão, 60 s. Limites: 5 s a 10 min.
- **AUL-17** No fim, só a TV toca três toques, e o descanso some da tela. O professor pode encerrar antes, sem som.

### Acompanhar e encerrar

- **AUL-18** Fora da tela da aula, uma faixa fixa mostra tempo e bloco e leva ao controle.
- **AUL-19** Encerrar pede confirmação e devolve as TVs à [ordem normal](05-programacao.md).
- **AUL-20** Fechar o app ou perder a internet no celular não para a aula. Outro aparelho logado pode assumir o controle. **[novo]**
- **AUL-22** Aula sem nenhum toque por 30 minutos avisa o professor; sem resposta, encerra sozinha em 3 horas. **[novo]**
- **AUL-37** O aviso da AUL-22 chega também no celular com o app fechado, uma vez a cada 30 minutos sem toque, e abre o controle da aula. Cada pessoa liga em "Minha conta", em cada aparelho. Vai para quem iniciou; se essa pessoa não ligou em nenhum aparelho, vai para a gestão que ligou. No iPhone, o app precisa estar na Tela de Início. **[novo]**
- **AUL-23** Só quem iniciou a aula ou a gestão pode encerrá-la. **[novo]**
- **AUL-38** A gestão escolhe em Minha conta com quantos minutos sem toque vem o aviso de aula esquecida (AUL-22 e 37): 10, 15, 20, 30 (padrão), 45, 60 ou nunca. O fim sozinho em 3 horas não muda.

## Critérios de aceite

1. Dada uma aula iniciada com 10 s de contagem, quando ela zera, então celular e TV começam o bloco juntos.
2. Dado um bloco de 12 min pausado aos 5:00 restantes, quando retoma 3 minutos depois, então segue de 5:00.
3. Dado um descanso de 90 s, quando acaba, então a TV toca três toques e o celular não toca.
4. Dada uma aula na TV Funcional, quando outro professor inicia aula na TV Musculação, então as duas seguem independentes.

## Decisões

- 28/12/2026, Rafael: spec aprovada. Mais de uma aula ao mesmo tempo, uma por TV, cada uma independente (AUL-06). Muda o plano técnico das specs 1-5.
- 28/12/2026, Rafael: aula esquecida avisa o professor após 30 minutos sem toque e encerra sozinha em 3 horas (AUL-22).
- 28/12/2026, Rafael: EMOM e Tabata seguem com cronômetro simples por agora; intervalos com som (1 min no EMOM, 20/10 s no Tabata) ficam para a segunda etapa.
- 28/12/2026, Rafael: só quem iniciou a aula ou a gestão pode encerrá-la (AUL-23).
- 29/12/2026, Rafael: "continue olhando os prototipos e vamos avançar nas funcionalidades", com os intervalos que estavam para a segunda etapa (AUL-24 a 26).
- 29/12/2026, Rafael: "olhando os prototipos faça a proxima tela". A que faltava era "Bloco em execução" (AUL-27).
- 29/12/2026, Rafael: "Sim", sobre destacar sozinho o exercício do minuto no EMOM (AUL-28).
- 29/12/2026, Rafael: "Sim", sobre avisar o próximo exercício nos 10 segundos finais (AUL-29).
- 29/12/2026, Rafael: "Sim", sobre três bipes curtos nos 3 segundos finais do minuto (AUL-30).
- 29/12/2026, Rafael: "Sim", sobre os bipes no fim do descanso do Tabata (AUL-31).
- 29/12/2026, Rafael: "Sim", sobre tempos de força e descanso ajustáveis no bloco (AUL-32).
- 30/12/2026, Rafael: "Sim" à etapa 1, com a aula que avança sozinha (AUL-33). Os 10 segundos são proposta do Claude.
- 30/12/2026, Rafael: "Testei funcionou, iniciei o 2", com a etapa 2. As regras AUL-34 a 36 são proposta do Claude.
- 30/12/2026, Rafael: "Sim" à primeira parte da etapa 4, com o aviso de aula esquecida no celular (AUL-37).
- 30/12/2026, Rafael: "Faça todas as pequenas e médias". Entra o tempo do aviso (AUL-38). Os detalhes são proposta do Claude.
