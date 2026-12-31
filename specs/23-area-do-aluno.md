# 23. Área do aluno

**Status:** Aprovada (30/12/2026)

## Objetivo

O aluno entra com e-mail e senha e vê ficha, histórico, medidas e mensalidades. O link da ficha continua valendo, sem conta.

## Regras

- **ARE-01** Professor ou gestão gera um link de acesso para o aluno. Vale 7 dias e uma vez. Nele, o aluno escolhe e-mail e senha.
- **ARE-02** Esqueceu a senha: o professor gera outro link. Trocar a senha encerra os outros aparelhos.
- **ARE-03** Depois de 5 senhas erradas, espera de 15 minutos, como no login da equipe.
- **ARE-04** O login do aluno não abre nada do sistema da academia. Cada aluno vê só os próprios dados.
- **ARE-05** Quem treina em duas academias pode usar o mesmo e-mail nas duas. Se a senha também for igual, escolhe a academia ao entrar.
- **ARE-06** "Terminei o treino" guarda o dia e o nome do treino. Vale uma vez por treino e por dia, pela área ou pelo link. O professor vê a contagem em Evolução.
- **ARE-07** O histórico mostra os treinos terminados e a evolução das cargas.
- **ARE-08** Medidas do corpo são dado sensível na LGPD. Só podem ser anotadas depois que o aluno autoriza, dentro da área dele. Se ele retira a autorização, todas são apagadas.
- **ARE-09** Professor e gestão anotam as medidas por data: peso, altura, gordura e circunferências. Sem campo de texto livre. O link da ficha nunca mostra medidas nem mensalidades.
- **ARE-10** Arquivar ou apagar o aluno fecha o acesso na hora.
- **ARE-11** Com o envio de e-mail ligado, o aluno pede o link de nova senha na entrada. Vale 1 hora e uma vez. A resposta é a mesma para e-mail sem conta. Sem envio de e-mail, vale a ARE-02.

## Critérios de aceite

1. Dado um aluno que não autorizou, quando o professor tenta anotar o peso, então é recusado.
2. Dado um link de acesso já usado, quando alguém abre de novo, então não cria senha.
3. Dado o login do aluno, quando abre `/sistema`, então cai na tela de entrar.

## Fora desta spec

Foto de antes e depois, app nas lojas.

## Decisões

- 30/12/2026, Rafael: "Agora faça todas as ideias". Os detalhes são proposta do Claude.
