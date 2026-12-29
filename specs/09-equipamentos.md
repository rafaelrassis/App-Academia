# 9. Equipamentos

**Status:** Aprovada (28/12/2026)

## Objetivo

Reconhecer o exercício de longe e separar o material antes da aula.

## Regras

### Ícone do exercício

- **EQP-01** Cada exercício recebe o ícone do seu equipamento a partir do nome: Barra, Halter, Kettlebell, Polia ou máquina, Corda, Elástico, Peso do corpo ou Cardio.
- **EQP-02** Barra aparece só em exercício feito com barra.
- **EQP-03** O equipamento escrito no nome vale mais que o deduzido. "Barra fixa" é peso do corpo.
- **EQP-04** Nome não reconhecido recebe o ícone genérico, "Outro equipamento".
- **EQP-05** O professor pode trocar o ícone, tirar ou voltar ao automático. A escolha manual não muda se o nome mudar.

### Separe para a aula

- **EQP-06** A revisão do treino lista barra, pares de halteres, kettlebells, cordas e elásticos usados, com os exercícios de cada um. A TV nunca mostra essa lista.
- **EQP-07** "Alunos ao mesmo tempo" começa em "Sem quantidade específica": a lista diz só o que separar.
- **EQP-08** Com 1 a 40 alunos, calcula um por aluno. Em Estações, a turma se divide entre os exercícios. Entre blocos, vale a maior quantidade, não a soma.
- **EQP-09** A quantidade pode ser ajustada de 0 a 99. Mudar o número de alunos refaz a conta.
- **EQP-10** Polia, máquina e cardio aparecem em "Deixe livre no salão". Exercícios sem equipamento reconhecido aparecem em "Confira o que estes usam".
- **EQP-11** Depois do envio, um resumo repete o que separar.

### Cadastro da academia

- **EQP-12** A gestão pode informar quantos de cada item a academia tem. É opcional; campo vazio não gera aviso. Zero significa que não tem.
- **EQP-13** Quando falta, a revisão e o resumo avisam ("A academia tem 8, faltam 4"), sem impedir o envio.

## Critérios de aceite

1. Dado "Remada curvada com barra", então o ícone é Barra. Dado "Barra fixa", então é Peso do corpo.
2. Dado um bloco de Estações com 3 exercícios, um deles com kettlebell, e 12 alunos, então a lista pede 4 kettlebells.
3. Dado cadastro de 8 kettlebells e necessidade de 12, então avisa que faltam 4 e deixa enviar.
4. Dado o cadastro vazio, então nenhum aviso de falta aparece.

## Decisões

- 28/12/2026, Rafael: spec aprovada. Não conta carga (2 kettlebells de 16 kg) por enquanto: a prescrição é texto livre e a conta erraria.
