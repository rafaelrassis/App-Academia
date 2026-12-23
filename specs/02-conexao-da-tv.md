# 2. Conexão da TV

**Status:** Rascunho

## Objetivo

Ligar uma televisão ao sistema em menos de 2 minutos, sem digitar senha no controle remoto, e saber se ela está funcionando.

## Histórias

- Como gestão, digito no celular o código que aparece na TV e ela passa a ser da academia.
- Como professor, vejo quais TVs estão conectadas e com som antes da aula.

## Regras

### Conectar

- **CON-01** A TV mostra um código de 6 dígitos, sem login.
- **CON-02** O código vale 10 minutos, serve uma única vez e troca sozinho ao vencer.
- **CON-03** Só a gestão conecta. Informa código, nome da TV e conteúdo padrão (inicial: Tela da academia).
- **CON-04** Código inválido, vencido ou usado mostra "Código não encontrado. Confira o número na TV."
- **CON-05** A TV conectada entra sem horários na programação e segue sozinha para o teste de som.
- **CON-06** A TV continua conectada depois de desligar e ligar. **[novo]**
- **CON-07** Tentativas seguidas de adivinhar código são bloqueadas. **[novo]**

### Som

- **CON-08** O teste toca três toques e pergunta se a pessoa ouviu.
- **CON-09** Se não ouviu, a TV mostra dicas (volume, mudo, caixa de som) e permite tocar de novo ou continuar sem som.
- **CON-10** O estado do som é um destes: Som funcionando, Sem som, Som não ativado.
- **CON-11** O navegador exige um toque para liberar o som. Ao recarregar, a TV volta para "Som não ativado" e mostra o botão "Ativar o som".

### Acompanhar

- **CON-12** A lista mostra, por TV: prévia, nome, conexão, conteúdo atual, motivo desse conteúdo e som.
- **CON-13** A TV sem sinal por 60 segundos aparece como "Sem conexão". **[novo]** (o prazo)
- **CON-14** Sem internet, a TV segue mostrando o último conteúdo recebido e continua o cronômetro da aula. **[novo]** (o cronômetro)
- **CON-15** Ao voltar, a TV busca o conteúdo atual sozinha.
- **CON-16** "Tela cheia" abre a tela da TV em outra aba.
- **CON-17** A gestão pode renomear e desconectar uma TV. A desconectada volta à tela de código. **[novo]**

## Critérios de aceite

1. Dado um código na TV, quando a gestão o digita com um nome, então a TV sai da tela de código em até 2 segundos e pede o teste de som.
2. Dado um código com 11 minutos, quando a gestão o digita, então é recusado e a TV já mostra outro.
3. Dada uma TV mostrando um treino, quando a internet cai, então o treino continua na tela e a lista mostra "Sem conexão".

## Em aberto

- Qual a TV mais antiga que precisamos atender? Preciso das marcas e modelos da academia.
- TV desconectada durante a aula: recomendo pedir confirmação e tirá-la da aula.
