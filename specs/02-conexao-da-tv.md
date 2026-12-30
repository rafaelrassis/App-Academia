# 2. Conexão da TV

**Status:** Em construção (aprovada em 28/12/2026)

## Objetivo

Ligar uma televisão ao sistema em menos de 2 minutos, sem digitar senha no controle remoto, e saber se ela está funcionando.

## Histórias

- Como gestão, digito no celular o código que aparece na TV e ela passa a ser da academia.
- Como professor, vejo quais TVs estão conectadas e com som antes da aula.

## Regras

### Conectar

- **CON-18** A TV usa o navegador da própria smart TV ou o de um aparelho ligado a ela, como um TV box. As telas e o código são os mesmos nos dois.
- **CON-19** Se o navegador for antigo demais, a TV mostra "Esta TV não é compatível. Ligue um aparelho, como um TV box", em vez de uma tela quebrada. **[novo]**
- **CON-01** A TV mostra um código de 6 dígitos, sem login.
- **CON-22** O endereço curto `/tv1` abre a tela da TV, para digitar no controle remoto. `/tv2` abre a segunda, com conexão própria, mesmo no mesmo navegador.
- **CON-24** A TV não fica consultando o servidor: ela é avisada quando alguém envia, troca, agenda ou mexe na aula. Sem aviso, confere só na hora em que a programação ou o funcionamento muda, e a cada 30 minutos por segurança. Se o serviço de aviso cair, volta a consultar sozinha. (Rafael, 28/12/2026)
- **CON-25** Quando sai versão nova da tela da TV, ela se recarrega sozinha no próximo contato com o servidor, em até 30 minutos. Nunca durante a aula nem no teste de som. (Rafael, 29/12/2026)
- **CON-23** Cada academia pode ter até 2 TVs conectadas. No limite, a gestão desconecta uma para conectar outra. (Rafael, 28/12/2026)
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
- **CON-11** O navegador exige um toque para liberar o som. Ao recarregar, a TV volta para "Som não ativado" e mostra o botão "Ativar o som". Se o navegador liberar o som sozinho, ela volta direto para "Som funcionando".

### Acompanhar

- **CON-12** A lista mostra, por TV: prévia, nome, conexão, conteúdo atual, motivo desse conteúdo e som.
- **CON-13** A TV sem sinal por 60 segundos aparece como "Sem conexão". **[novo]** (o prazo)
- **CON-14** Sem internet, a TV segue com o último conteúdo recebido. Na aula, treino, cronômetro e som do descanso em andamento continuam.
- **CON-20** Sem internet, a TV mostra um aviso pequeno, "Sem conexão", que não cobre o treino nem o tempo.
- **CON-21** O controle da aula avisa quais TVs não estão recebendo os comandos.
- **CON-15** Ao voltar, a TV tira o aviso e vai sozinha para o ponto atual da aula ou da programação.
- **CON-16** "Tela cheia" abre a tela da TV em outra aba.
- **CON-17** A gestão pode renomear e desconectar uma TV. A desconectada volta à tela de código. Se estiver em aula, pede confirmação e sai da aula; as outras TVs seguem. **[novo]**
- **CON-26** Com a página aberta, a TV pede ao navegador para não apagar a tela. Onde o navegador não tem esse recurso, e nas Samsung e LG, roda também um vídeo preto e mudo. Em TVs aparece "Sem descanso de tela" quando o navegador aceita o pedido, e "A tela pode apagar", com o caminho para evitar, quando não aceita. O desligamento automático da própria TV só se tira nas configurações dela (CON-27).
- **CON-27** "Preparar a TV", em TVs, é um passo a passo por marca: tomada e internet, não apagar sozinha, som, abrir, conectar e um teste de 30 minutos. As marcas de feito ficam no aparelho de quem instala.

## Critérios de aceite

1. Dado um código na TV, quando a gestão o digita com um nome, então a TV sai da tela de código em até 5 segundos e pede o teste de som.
2. Dado um código com 11 minutos, quando a gestão o digita, então é recusado e a TV já mostra outro.
3. Dada uma TV mostrando um treino, quando a internet cai, então o treino continua na tela, com o aviso pequeno, e a lista mostra "Sem conexão".
4. Dada uma TV sem internet na aula, quando o professor avança dois blocos e a internet volta, então a TV vai direto para o bloco atual, com o tempo certo.

## Decisões

- 28/12/2026, Rafael: spec aprovada. A tela da TV é uma página leve, fora do React, para abrir em navegador antigo.
- 26/12/2026, opções recomendadas, confirmadas na aprovação: navegador da TV e aparelho ligado a ela (CON-18); a aula segue sem internet, com aviso pequeno (CON-14, CON-20).
- 28/12/2026, Rafael: as TVs da academia são recentes; não precisa de suporte extra além do aviso de incompatibilidade (CON-19).
- 30/12/2026, Rafael: "Sim" à etapa 1, com a TV que não dorme e o passo a passo (CON-26 e 27). A LG diz que, no webOS 6 ou mais novo, só vídeo em tela cheia evita o protetor de tela: nessas, a saída segura é um TV box.
