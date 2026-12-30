# 20. Site da academia

**Status:** Aprovada (30/12/2026)

## Objetivo

A academia tem uma página simples na internet, com o que ela já cadastrou no sistema.

## Regras

- **SIT-01** A gestão preenche: endereço da página, frase, texto sobre a academia, endereço físico, WhatsApp e Instagram. Só o endereço da página é obrigatório.
- **SIT-02** O endereço é `/s/nome-da-academia`: letras minúsculas, números e hífen, de 3 a 40, único no sistema.
- **SIT-03** A página usa o nome, o logo e a cor da Aparência. A foto de capa é uma das imagens de fundo (APA-17).
- **SIT-04** A gestão escolhe se aparecem o horário de funcionamento, o treino de hoje e os professores. Para professores, escolhe quais: aparecem nome, foto e CREF. Tudo isso começa desligado.
- **SIT-05** O site começa fora do ar. A gestão vê a prévia antes de colocar no ar e pode tirar quando quiser. Fora do ar, o endereço não mostra nada.
- **SIT-06** Conta desativada some do site na hora.
- **SIT-07** A gestão pode ligar "Quero treinar aqui" no site: nome, WhatsApp e uma mensagem opcional. A página diz para que os dados servem. O mesmo WhatsApp sem resposta não entra duas vezes, e há um limite por dia contra abuso.
- **SIT-08** Os pedidos chegam em Interessados, só para a gestão: chamar no WhatsApp, marcar como respondido, virar aluno ou apagar. O celular com avisos ligados é avisado. Pedido respondido some sozinho depois de 180 dias.
- **SIT-09** A gestão informa um domínio que já comprou, como `www.suaacademia.com.br`. A equipe liga o domínio na hospedagem e escreve os registros de DNS, que aparecem para a gestão.
- **SIT-10** Com o domínio marcado como no ar pela equipe, ele abre o site da academia. O endereço `/s/…` continua valendo. Cada domínio é de uma academia só, e trocar o domínio pede nova liberação.

## Critérios de aceite

1. Dado o site fora do ar, quando alguém abre o endereço, então não vê nada da academia.
2. Dado um professor não escolhido, então nem o nome nem a foto dele abrem pelo site.

## Fora desta spec

Compra do domínio, várias páginas, matrícula pelo site.

## Decisões

- 30/12/2026, Rafael: "Faz as telas do protótipo de 1 a 7 sem perguntar". As regras abaixo do que o protótipo mostra são escolha do Claude, para ele rever depois de usar.
- 30/12/2026, Rafael: "Faça todas as pequenas e médias". Entra o formulário de interessados (SIT-07 e 08). Os detalhes são proposta do Claude.
- 30/12/2026, Rafael: "Agora faça todas as ideias". Entra o domínio próprio (SIT-09 e 10). Os detalhes são proposta do Claude.
