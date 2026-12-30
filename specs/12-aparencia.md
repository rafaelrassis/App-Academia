# 12. Aparência

**Status:** Aprovada (28/12/2026)

## Objetivo

As TVs têm a cara da academia, sem ninguém precisar desenhar tela.

## Regras

- **APA-01** A gestão define nome da academia, recado no rodapé, cor de destaque e se o relógio aparece.
- **APA-02** A cor é uma de cinco: Laranja, Limão, Azul, Rosa ou Verde, ou uma cor exata (APA-15).
- **APA-03** Recado vazio tira o rodapé.
- **APA-04** As mudanças salvam sozinhas e valem em todas as TVs na hora, com prévia ao lado.
- **APA-05** Durante a digitação, a TV só recebe o texto depois de 1 segundo sem teclar. **[novo]**
- **APA-06** O recado e o relógio aparecem no treino e na aula. Não aparecem na Propaganda nem na Tela da academia.
- **APA-07** O recado tem até 80 caracteres. **[novo]**
- **APA-08** O fundo das TVs é um de cinco escuros (Preto, Grafite, Azul-noite, Verde-escuro ou Vinho), Claro ou uma cor exata (APA-16).
- **APA-09** Os blocos do treino ficam no automático, lado a lado ou um embaixo do outro. Se a escolha deixar a letra pequena, a TV usa o automático naquele treino.
- **APA-10** O nome do treino fica à esquerda ou no centro.
- **APA-11** A gestão põe o logo da academia. Ele fica no lugar do nome na Tela da academia e no treino. Se não abrir, a TV mostra o nome.
- **APA-12** Logo escuro pode ganhar um fundo branco, para aparecer na TV.
- **APA-13** No treino, bloco que só tem o próprio título, como Warm up ou WOD Explanation, aparece em uma faixa fina em cima, com o tempo, e deixa o espaço para os outros. Se todos forem assim, ficam em cartões. Na aula, cada um segue na sua vez, com o relógio.
- **APA-14** Bloco com mais de 6 exercícios pode ficar mais largo e listar em duas colunas, quando isso deixa a letra maior. "3 ROUNDS" não se separa do exercício seguinte.

- **APA-15** A cor de destaque também pode ser exata, escolhida livremente. O sistema acerta sozinho o texto em cima dela e clareia ou escurece a cor quando ela vira letra, para continuar legível.
- **APA-16** O fundo também pode ser Claro ou uma cor exata. Os cartões, as linhas e as letras saem dele.
- **APA-17** O fundo pode ter uma imagem, com um escurecimento ajustável. Os cartões continuam cheios, para o treino ser lido de longe. A academia guarda até 6 imagens. A imagem não aparece na Propaganda nem na academia fechada.
- **APA-18** Cada TV pode ter aparência própria: cor, fundo, imagem, blocos, nome do treino, relógio e posições. O resto (nome, logo, recado, QR code e tempos) vale para todas. Sem aparência própria, a TV segue a da academia.
- **APA-19** A gestão pode arrastar e mudar o tamanho das partes da tela do treino: logo ou nome, relógio, nome do treino, blocos, recado e QR code. A letra continua sendo a maior que cabe em cada parte. "Voltar ao automático" desfaz tudo. Vale para a tela do treino; aula, propaganda e treinos lado a lado seguem o desenho padrão.
- **APA-20** A gestão guarda até 12 layouts com nome e aplica em todas as TVs ou em uma só. Aplicar copia: mudar depois não altera o layout guardado.

## Critérios de aceite

1. Dada uma aula em andamento, quando a gestão troca a cor, então a TV muda a cor sem reiniciar o cronômetro.
2. Dado o recado apagado, então o rodapé some das TVs.

## Decisões

- 28/12/2026, Rafael: spec aprovada. Logo da academia entra na TV, mas na segunda etapa.
- 29/12/2026, Rafael: "pode fazer tudo", com o Layout das telas (APA-08 a 10). Fica de fora, por proposta do Claude, arrastar cada peça livremente e imagem de fundo: atrapalham a leitura de longe.
- 29/12/2026, Rafael: "continue olhando os prototipos e vamos avançar nas funcionalidades", com o logo (APA-11 e 12).
- 29/12/2026, Rafael: "sim", sobre juntar Warm up e explicação em uma faixa fina (APA-13).
- 30/12/2026, Rafael: "Faz as telas do protótipo de 1 a 7 sem perguntar". As regras abaixo do que o protótipo mostra são escolha do Claude, para ele rever depois de usar.
