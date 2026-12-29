# Plano: blocos salvos e travas

**Specs:** [08](../08-blocos-salvos-e-travas.md); INI-04 da [07](../07-inicio-e-menu.md)
**Objetivo:** reaproveitar blocos na academia toda, com a gestão decidindo o que o professor muda.
**Execução:** nativa, com teste antes do código.

## Decisões técnicas

| Decisão | Motivo |
| --- | --- |
| A trava (`trava`), a permissão de remover (`solto`) e a prescrição original (`era`) ficam no documento do treino | Salvam junto com o resto e seguem as mesmas regras de conflito (TRE-18) |
| O servidor refaz os blocos travados a partir do que está gravado, e devolve à tela se algo mudou | A trava vale mesmo com tela antiga ou "Ficar com a minha", sem deixar o professor preso em um erro |
| Travas e originais ficam fora da comparação com a versão enviada | Travar um bloco não faz o treino aparecer como "Mudanças não enviadas" |
| Bloco salvo é uma tabela própria, com nome único por academia | Duas pessoas salvando o mesmo nome juntas não criam repetido (BLO-05) |
| Remover só marca; a limpeza vem um dia depois | Permite desfazer (BLO-07) |
| Quando a gestão substitui, o dono continua o mesmo e aparece quem mudou | BLO-06 e BLO-17 juntos |

## Tarefas

- [x] **1. Regras no documento.** `lib/treino.js`, `lib/servidor/treinos.js`. BLO-08 a 16.
- [x] **2. Blocos salvos.** `lib/servidor/blocos.js`. BLO-01 a 07, 11, 17.
- [x] **3. Telas.** Edição do treino e Início. INI-04.
- [x] **4. Verificação.** Os 3 critérios desta spec e o critério 2 da spec 7.

## Fica para depois

- "Atualizar nos treinos que usam", quando a gestão muda um bloco salvo (decisão da spec).
- Ícone de equipamento no bloco salvo: spec 9.
