# 4. Envio para a TV

**Status:** Em construção (aprovada em 28/12/2026)

## Objetivo

Só vai para a TV o que alguém decidiu enviar, com prévia e volta fácil.

## Histórias

- Como professor, vejo como o treino fica na TV antes de enviar.
- Como professor, corrijo uma carga e mando para a TV com um toque.

## Regras

### Versões

- **ENV-01** Cada treino tem o texto em edição e a versão enviada. As TVs mostram só a enviada.
- **ENV-02** A versão enviada é uma por treino. Enviar atualiza todas as TVs que mostram esse treino, não só as escolhidas. Antes de enviar, a tela diz quais outras TVs também mudam.
- **ENV-18** O sistema guarda as 10 últimas versões enviadas, sem tela para elas.
- **ENV-03** A aula em andamento não muda com um envio; as mudanças valem depois dela.

### Letra pequena

- **ENV-19** Se a letra ficar pequena demais para ler de longe, Revisar avisa e sugere "Um bloco por vez" (ENV-22). "Duas telas" também fica disponível.
- **ENV-20** Dividido, o treino vira duas telas que se alternam a cada 20 segundos, com "1 de 2" e "2 de 2" no alto. Os blocos seguem na ordem e nunca são cortados ao meio.
- **ENV-21** A divisão faz parte do envio: o envio direto mantém a escolha e Desfazer também volta a divisão.
- **ENV-22** Em Revisar, "Um bloco por vez" mostra cada bloco sozinho, com letra maior, e troca sem ninguém tocar. No alto ficam os nomes de todos os blocos, com o atual em destaque, e "Bloco 2 de 3". Bloco que só tem título ([APA-13](12-aparencia.md)) aparece só nessa faixa. A escolha faz parte do envio, como em ENV-21, e pode ser feita ao importar meses. No [rodízio](05-programacao.md), os blocos dividem a vez do treino; se der menos de 8 segundos para cada um, o treino aparece inteiro.
- **ENV-23** A gestão escolhe em Aparência de quantos em quantos segundos o bloco troca: 10, 15, 20 (padrão), 30, 45 ou 60.

### Primeiro envio: Montar, Revisar, Enviar

- **ENV-04** Revisar mostra a prévia da TV e [o que separar para a aula](09-equipamentos.md).
- **ENV-05** Ao enviar, a pessoa escolhe uma ou mais TVs. Já vêm marcadas as que mostram esse treino; se nenhuma mostra e só uma TV está ligada, ela vem marcada.
- **ENV-06** TV sem conexão ou em aula não pode ser escolhida. TV com problema de som mostra aviso.
- **ENV-07** "Agora" vale até a próxima troca da programação daquela TV ou, sem troca, até o fim do dia.
- **ENV-08** "Agendar um horário" é só da gestão: dia, início e fim, e se vale só nesta data ou toda semana. Recusa fim antes do início e conflito com outro horário do mesmo tipo, dizendo a TV. Só nesta data, vence a semana naquele período (PRO-14). TV sem conexão pode ser agendada.
- **ENV-09** Depois de enviar, a tela diz o que aconteceu e oferece Iniciar aula, Ver as TVs e Início.

### Enviar mudanças

- **ENV-10** Com mudanças não enviadas, um aviso fixo na edição diz quais TVs ainda mostram o treino antigo.
- **ENV-11** Se só mudaram textos como carga, repetições, tempo ou nome do bloco, "Enviar para a TV" vai direto.
- **ENV-12** Se blocos ou exercícios entraram, saíram, mudaram de ordem ou de nome, o envio mostra uma prévia antes.
- **ENV-13** Depois do envio direto, "Desfazer" devolve a versão anterior às TVs e mantém o texto em edição. Fica disponível até sair da tela ou mudar o treino de novo.
- **ENV-14** Se nenhuma TV mostra o treino, o botão leva a Revisar em vez de enviar direto.

### Trocar conteúdo

- **ENV-15** Na lista de TVs, qualquer papel troca o conteúdo de uma TV por um treino já enviado, Propaganda ou Tela da academia. Vale pelo mesmo prazo de ENV-07.
- **ENV-16** "Voltar para a programação" cancela a troca ou o envio manual.
- **ENV-17** A troca é bloqueada em TV em aula. Em TV sem conexão, vale quando ela voltar.

## Critérios de aceite

1. Dado um treino na TV, quando só a carga muda e a pessoa envia, então a TV muda sem prévia e aparece Desfazer.
2. Dado um exercício novo, quando a pessoa envia, então vê a prévia antes de a TV mudar.
3. Dado um envio às 10h em TV com troca às 12h, quando dá 12h, então a TV segue a programação.
4. Dada uma aula em andamento, quando chega um envio do mesmo treino, então a tela da aula não muda.
5. Dado um treino com letra pequena, quando a pessoa divide e envia, então a TV alterna duas telas com letra maior.

## Decisões

- 28/12/2026, Rafael: spec aprovada. Enviar muda todas as TVs que mostram o treino, com aviso antes (ENV-02). Ao agendar, a gestão escolhe só a data ou toda semana (ENV-08).
- 28/12/2026, Rafael: letra pequena ganha aviso e a opção de duas telas (ENV-19 a 21). "Pequena" é menos de 1,5% da largura da tela, valor a conferir em uma TV real.
- 28/12/2026: o agendamento (ENV-08) entra no código junto com a [programação](05-programacao.md), de que depende.
- 29/12/2026, Rafael: "sim", sobre um bloco por vez, como no protótipo (ENV-22). O tempo ajustável é proposta do Claude (ENV-23).
