# 1. Acesso e papéis

**Status:** Em construção (aprovada em 26/12/2026)

## Objetivo

Cada pessoa entra com a própria conta e vê só o que o seu papel permite.

## Histórias

- Como professor, entro com e-mail e senha para montar treinos e dar aula.
- Como professor novo, peço acesso pelo app e entro quando a gestão aprovar.
- Como gestão, controlo também TVs, programação, anúncios, aparência e equipamentos.

## Regras

- **ACE-01** Login por e-mail e senha. O papel vem da conta; a pessoa não escolhe o papel ao entrar.
- **ACE-02** Erro de login não revela se o e-mail existe. **[novo]**
- **ACE-03** "Esqueci minha senha" sempre responde a mesma mensagem, exista ou não a conta.
- **ACE-04** O link de nova senha vale 1 hora e uma única vez. **[novo]**
- **ACE-05** Após 5 senhas erradas em 15 minutos, novas tentativas esperam 15 minutos. **[novo]**
- **ACE-06** Quem abre uma área sem estar logado vai para o login.
- **ACE-07** Professor que abre uma área da gestão volta ao Início com o aviso "Essa área é da gestão."
- **ACE-08** A permissão é conferida no servidor, não só escondida na tela. **[novo]**
- **ACE-09** "Minha conta" mostra nome, papel e academia, e permite sair.
- **ACE-10** A gestão muda o papel e desativa contas. Conta desativada perde o acesso na hora. **[novo]**
- **ACE-11** Sempre resta pelo menos uma conta de gestão ativa. **[novo]**
- **ACE-12** O login tem o atalho "Esta tela é uma TV", que leva à [conexão da TV](02-conexao-da-tv.md) sem conta.
- **ACE-22** O login dura 30 dias no aparelho. **[novo]**
- **ACE-13** O lançamento atende uma academia. Contas, treinos, TVs e configurações já pertencem a uma academia, para receber outras depois sem refazer os dados.

### Cadastro do professor

O protótipo ainda não tem estas telas.

- **ACE-14** O login tem "Criar conta": nome, e-mail e senha de pelo menos 8 caracteres.
- **ACE-15** A pessoa confirma o e-mail por um link. Só então o pedido chega à gestão. **[novo]**
- **ACE-16** A conta nasce aguardando aprovação. Até lá, a pessoa vê só "Seu pedido está com a gestão" e nenhum dado da academia.
- **ACE-24** Em "Minha conta", a pessoa troca a própria senha informando a atual. Os outros aparelhos saem da conta, este continua. Senha atual errada conta no limite do ACE-05.
- **ACE-25** A gestão convida por link: vale 7 dias e uma única vez. Quem abre cria a conta já aprovada, como professor, sem confirmar e-mail.
- **ACE-26** A gestão gera um link de nova senha para outra conta ativa e entrega em mãos: vale 24 horas e uma única vez, e o link novo cancela o anterior. Não vale para a própria conta nem para a conta da equipe do sistema.
- **ACE-27** A gestão pode deixar um professor como "Só edita". Ele cria e edita treinos, blocos, imagens, calendário e importações, mas não envia para a TV, não troca o conteúdo dela, não manda recado e não inicia nem controla aula. Muda na hora, e virar gestão tira o limite. **[novo]**
- **ACE-28** Em "Minha conta", a pessoa muda o próprio nome e põe foto e CREF, os dois opcionais. A foto aparece no topo do app e em Contas; o CREF, em Contas. Nada disso vai para a TV nem para a página do aluno. **[novo]**
- **ACE-23** Enquanto o envio de e-mail não estiver ligado, o cadastro pula a confirmação (ACE-15) e vai direto para a aprovação da gestão. A gestão deve conferir com a pessoa se o e-mail é dela.
- **ACE-17** A gestão aprova ou recusa cada pedido, vendo nome, e-mail e data. A conta aprovada entra como professor; só a gestão pode torná-la gestão.
- **ACE-18** Pedidos esperando aparecem em "Precisa de atenção" no [Início](07-inicio-e-menu.md) da gestão.
- **ACE-19** A pessoa recebe um e-mail com a resposta. **[novo]**
- **ACE-20** Cadastro com e-mail que já tem conta mostra a mesma mensagem dos outros e avisa o dono por e-mail. **[novo]**
- **ACE-21** A primeira conta de gestão é criada na instalação do sistema, não pelo cadastro. **[novo]**
- **ACE-29** Ao convidar um professor, a gestão escolhe se ele entra como professor ou como quem só edita (ACE-27). Vale também para quem já tem conta em outra unidade.

## Permissões

| Ação | Professor | Gestão |
| --- | --- | --- |
| Criar e editar treino, inclusive de outro professor | Sim | Sim |
| Enviar treino para a TV | Sim, menos quem só edita | Sim |
| Iniciar e controlar aula | Sim, menos quem só edita | Sim |
| Trocar o conteúdo de uma TV e mandar recado | Sim, menos quem só edita | Sim |
| Agendar treino em um horário | Não | Sim |
| Conectar TV | Não | Sim |
| Travar bloco, aceitar mudança do professor | Não | Sim |
| Programação, Propaganda, Aparência, Equipamentos | Não | Sim |
| Aprovar pedidos e gerenciar contas | Não | Sim |

## Critérios de aceite

1. Dado um professor logado, quando ele abre o endereço da Programação, então volta ao Início com o aviso.
2. Dado um professor, quando chama direto no servidor uma ação da gestão, então ela é recusada e nada muda.
3. Dado um e-mail sem conta, quando pede nova senha, então vê a mesma mensagem de quem tem conta.
4. Dado um pedido ainda não aprovado, quando a pessoa entra, então vê só o aviso de espera.
5. Dado um pedido aprovado, quando o professor entra, então chega ao Início como professor.

## Decisões

- 23/12/2026, Rafael: uma academia agora, várias depois (ACE-13). O cadastro de novas academias fica fora desta spec.
- 26/12/2026, Rafael: o professor se cadastra e a gestão aprova cada pedido (ACE-14 a ACE-17).
- 28/12/2026, Rafael: pular o e-mail por enquanto (ACE-23). Ao ligar o Resend, a confirmação volta sozinha.
- 29/12/2026, Rafael: "pode fazer tudo", com a troca de senha pela própria pessoa (ACE-24).
- 29/12/2026, Rafael: "continue olhando os prototipos e vamos avançar nas funcionalidades", com convite e nova senha por link (ACE-25 e 26).
- 30/12/2026, Rafael: "Sim" à primeira parte da etapa 4, com o professor que só edita e o perfil (ACE-27 e 28). Os detalhes são proposta do Claude.
- 30/12/2026, Rafael: "Faça todas as pequenas e médias". Entra o convite de quem só edita (ACE-29). Os detalhes são proposta do Claude.
