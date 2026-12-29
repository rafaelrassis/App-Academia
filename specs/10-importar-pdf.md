# 10. Importar PDF

**Status:** Codificada (28/12/2026)

## Objetivo

Aproveitar treinos que já existem em PDF sem digitar tudo de novo.

## Regras

- **PDF-01** Fica dentro de "Novo treino". Nome vazio usa o título do PDF; nome digitado vale mais.
- **PDF-02** O PDF é lido no próprio aparelho e o arquivo não é enviado. O texto lido fica guardado no treino até a conferência.
- **PDF-03** O sistema reconhece título, blocos (Aquecimento, Força, Metcon...), formato, minutos e exercícios com prescrição.
- **PDF-04** Linha com séries, repetições ou carga é exercício, mesmo com palavra de bloco. Exercício antes de qualquer bloco entra em "Bloco 1". Linha sem prescrição é ignorada.
- **PDF-05** Bloco sem formato reconhecido vira Séries. Bloco sem exercícios é descartado.
- **PDF-06** O treino nasce como Rascunho, com o aviso "Confira antes de enviar", quantos blocos e exercícios foram lidos e o texto original para comparar.
- **PDF-07** "Já conferi" tira o aviso e apaga o texto original. O aviso não impede o envio.
- **PDF-08** Cada erro tem mensagem própria: nenhum arquivo, não é PDF, com senha ou defeito, sem texto (foto ou escaneado), nenhum exercício encontrado.
- **PDF-09** Limite de 10 MB e 20 páginas. **[novo]**
- **PDF-10** Cancelar durante a leitura não cria treino.

## Critérios de aceite

1. Dada a linha "Finalizador - AMRAP 10", então cria o bloco Finalizador, AMRAP, 10 min.
2. Dada a linha "Agachamento com barra 4 x 8 90s", então cria o exercício "Agachamento com barra" com a prescrição "4 x 8 90s".
3. Dado um PDF escaneado, então explica que não há texto e nenhum treino é criado.

## Decisões

- 28/12/2026, Rafael: spec aprovada. PDF escaneado ou foto de quadro fica sem leitura por imagem por agora; Rafael vai mandar 5 PDFs de exemplo para medir quantos falham antes de reconsiderar.
- 28/12/2026, Rafael: o aviso de conferência não impede o envio (já coberto por PDF-07).
