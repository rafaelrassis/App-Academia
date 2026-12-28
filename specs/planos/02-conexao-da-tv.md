# Plano: conexão da TV

**Spec:** [02-conexao-da-tv.md](../02-conexao-da-tv.md)
**Objetivo:** uma TV mostra um código, a gestão digita no celular e a TV passa a ser da academia, com som testado e conexão acompanhada.
**Execução:** nativa, com teste antes do código.

## Decisões técnicas

| Decisão | Motivo |
| --- | --- |
| Tela da TV em `/sistema/tv`: HTML e JavaScript antigo (ES5), sem React | O Next.js 16 só garante Chrome 111 ou mais novo; muita smart TV é anterior |
| A TV pergunta ao servidor a cada 1,5 segundo (`POST /sistema/tv/sinal`) | Cumpre os 2 segundos (GER-04) e funciona em qualquer navegador |
| A TV guarda uma chave aleatória; o banco guarda só o hash | A TV segue conectada ao religar (CON-06), sem conta |
| "Visto por último" grava no máximo a cada 5 segundos | Menos escrita no banco, e o prazo de 60 segundos continua certo |
| O limite de códigos errados usa a regra do login: 5 em 15 minutos, por conta | Mesmo mecanismo, já testado (CON-07) |

**Custo a rever:** uma TV ligada 17 horas por dia faz cerca de 1,2 milhão de consultas por mês, acima do plano grátis da Vercel. Rafael aceitou em 28/12/2026: com a spec 6, a TV consulta menos quando não há aula. Isso pede rever os 2 segundos da GER-04 fora da aula.

## Tarefas

- [x] **1. Banco e regras.** `lib/servidor/tvs.js`: `sinal`, `conectarTV`, `renomearTV`, `desconectarTV`, `listarTVs`. CON-02 a 04, 06, 07, 10, 13, 17.
- [x] **2. Tela da TV.** `app/sistema/tv/route.js`, `app/sistema/tv/sinal/route.js`, `public/sistema/tv.js`. CON-01, 05, 08, 09, 11, 14, 18, 19, 20.
- [x] **3. Lista.** `/sistema/tvs` e `/sistema/tela/[id]`. CON-03, 12, 13, 16, 17.
- [x] **4. Verificação.** Testes de regra, critérios de aceite 1, 2 e 3 no navegador.

## Fica para as próximas specs

- O conteúdo ainda é só a Tela da academia. Escolher outro conteúdo padrão (CON-03) vem com os treinos.
- Aula: continuar sem internet, voltar ao ponto certo e avisar no controle (CON-14, 15, 21 e critério 4) vêm com a spec 6.
- Se a TV for ligada já sem internet, a página não abre. Resolver isso pede guardar a página na TV, na spec 4.
