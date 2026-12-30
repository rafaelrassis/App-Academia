# Plano: o que faltava do protótipo (specs 12, 18, 19, 20 e 21)

Uma migração só, que apenas acrescenta tabelas e colunas. Nada existente muda de lugar, então a versão anterior do app continua funcionando durante a publicação.

1. **Aparência (APA-15 a 20).** `lib/aparencia.js` calcula as tintas a partir de duas cores. `Academia` e `TV.cara` guardam a mesma forma; `caraDa()` junta as duas. `tv.js` posiciona as partes em porcentagem da tela.
2. **Unidades (UNI).** `Conta.academiaId`, `papel` e `situacao` seguem sendo a unidade de origem. As outras ficam em `Vinculo`. `lib/servidor/unidades.js` é o único lugar que junta as duas: a sessão devolve a conta já com a unidade, o papel e a situação de onde a pessoa está, então os serviços não mudam.
3. **Alunos (ALN).** `Aluno` e `TreinoDoAluno`; página aberta `/a/<código>`, com o mesmo componente de `/t`.
4. **Site (SIT).** `Site`; página aberta `/s/<endereço>`.
5. **Cobrança (COB).** `Plano`, `Mensalidade` e `Recebedor`. A mensalidade nasce quando alguém abre a tela, sem tarefa agendada.
