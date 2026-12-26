# 1. Acesso e papéis

**Status:** Rascunho

## Objetivo

Cada pessoa entra com a própria conta e vê só o que o seu papel permite.

## Histórias

- Como professor, entro com e-mail e senha para montar treinos e dar aula.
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
- **ACE-10** A gestão convida, muda o papel e desativa contas. Conta desativada perde o acesso na hora. **[novo]**
- **ACE-11** Sempre resta pelo menos uma conta de gestão ativa. **[novo]**
- **ACE-12** O login tem o atalho "Esta tela é uma TV", que leva à [conexão da TV](02-conexao-da-tv.md) sem conta.
- **ACE-13** O lançamento atende uma academia. Contas, treinos, TVs e configurações já pertencem a uma academia, para receber outras depois sem refazer os dados.

## Permissões

| Ação | Professor | Gestão |
| --- | --- | --- |
| Criar, editar e enviar treino, inclusive de outro professor | Sim | Sim |
| Iniciar e controlar aula | Sim | Sim |
| Trocar o conteúdo de uma TV | Sim | Sim |
| Agendar treino em um horário | Não | Sim |
| Conectar TV | Não | Sim |
| Travar bloco, aceitar mudança do professor | Não | Sim |
| Programação, Propaganda, Aparência, Equipamentos | Não | Sim |
| Contas **[novo]** | Não | Sim |

## Critérios de aceite

1. Dado um professor logado, quando ele abre o endereço da Programação, então volta ao Início com o aviso.
2. Dado um professor, quando chama direto no servidor uma ação da gestão, então ela é recusada e nada muda.
3. Dado um e-mail sem conta, quando pede nova senha, então vê a mesma mensagem de quem tem conta.

## Decisões

- 23/12/2026, Rafael: uma academia agora, várias depois (ACE-13). O cadastro de novas academias fica fora desta spec.

## Em aberto

- Quem cria as contas? Recomendo convite pela gestão, sem cadastro aberto.
- Quanto dura o login? Recomendo 30 dias no aparelho do professor.
