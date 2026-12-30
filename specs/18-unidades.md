# 18. Unidades e novas academias

**Status:** Rascunho (30/12/2026)

## Objetivo

O sistema atende mais de uma academia, e uma pessoa cuida de várias unidades com o mesmo login. É a base da cobrança, que fica para outra spec.

## Histórias

- Como gestão de uma rede, troco de unidade no app sem sair da conta.
- Como professor que atende duas unidades, vejo em cada uma só o que é dela.
- Como equipe do Treino na TV, abro uma academia nova sem mexer no banco.

## Regras

### Unidade

- **UNI-01** Cada unidade é uma academia completa: TVs, treinos, blocos, calendário, programação, propaganda, aparência, equipamentos e relatório são só dela. O limite de 2 TVs (CON-23) vale por unidade. **[novo]**
- **UNI-02** Nenhuma tela, busca ou relatório mistura unidades (GER-07). A permissão na unidade é conferida no servidor a cada pedido. **[novo]**
- **UNI-03** Na chegada desta spec, tudo o que existe fica na unidade atual. Ninguém entra de novo, e as TVs seguem conectadas. **[novo]**

### Pessoas

- **UNI-04** A pessoa tem um login só. O papel é por unidade: pode ser gestão em uma, professor em outra e só editar em uma terceira. Nome, foto, CREF e senha são os mesmos em todas. **[novo]**
- **UNI-05** Quem tem mais de uma unidade vê o nome da atual no topo e troca pelo menu. Cada aparelho lembra a última. Quem tem uma só não vê nada diferente. **[novo]**
- **UNI-06** O convite (ACE-25) serve também para quem já tem conta: a pessoa entra com o login dela e ganha acesso à unidade, sem criar outra conta. **[novo]**
- **UNI-07** Com mais de uma academia, "Criar conta" no login não sabe para onde mandar o pedido. Cada unidade passa a ter o próprio link de cadastro, em Contas, e o login orienta a pedir esse link. **[novo]**
- **UNI-08** Desativar tira o acesso só daquela unidade. Cada unidade mantém pelo menos uma gestão ativa (ACE-11). **[novo]**
- **UNI-09** A gestão só gera link de nova senha (ACE-26) para quem está apenas nas unidades que ela também gerencia. Sem isso, a gestão de uma unidade entraria em outra pela conta de um professor. Nos outros casos, quem gera o link é a equipe. **[novo]**

### Treinos entre unidades

- **UNI-10** "Copiar para outra unidade" leva um treino para uma unidade em que a pessoa também pode editar. A cópia é independente: mudar uma não muda a outra. **[novo]**

### Academia nova

- **UNI-11** A equipe abre uma academia com o nome e recebe um link de gestão, que vale 7 dias e uma única vez. Para mais uma unidade da mesma rede, o dono abre esse link com o login que já tem. **[novo]**
- **UNI-12** A equipe vê a lista das academias com nome, TVs conectadas, número de contas e data da última aula. Não vê treinos, anúncios nem contas por dentro. **[novo]**

## Critérios de aceite

1. Dado um professor em duas unidades, quando troca de unidade, então vê só os treinos e as TVs da escolhida.
2. Dado quem é gestão na unidade A e professor na B, quando está na B e chama uma ação da gestão, então ela é recusada.
3. Dada uma conta desativada na A e ativa na B, então ela entra e vê só a B.
4. Dada uma TV conectada antes da mudança, então ela continua mostrando o que mostrava.

## Fora desta spec

Cobrança, plano, relatório somando unidades, propaganda única para a rede e cadastro de academia pelo site, sem a equipe.

## Em aberto

1. **Quem abre uma academia nova?** Recomendo só a equipe por enquanto (UNI-11). Cadastro livre pelo site fica para depois da cobrança, para não encher o banco com testes.
2. **Os treinos são separados por unidade?** Recomendo separados, com cópia (UNI-01 e UNI-10). Biblioteca única para a rede faz a mudança de uma unidade aparecer na TV da outra.
3. **O limite de TVs é por unidade?** Recomendo 2 por unidade (UNI-01).

## Riscos

- Mexe no login e em toda consulta ao banco. É a maior mudança desde a spec 1, com migração dos dados reais. Antes de publicar, convém uma cópia do banco.
- Cada unidade soma 2 TVs ao consumo dos planos grátis.

## Decisões

- 30/12/2026, Rafael: "Sim" a escrever esta spec. As regras ainda esperam a aprovação dele.
