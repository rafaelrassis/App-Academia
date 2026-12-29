# 11. Propaganda

**Status:** Aprovada (28/12/2026)

## Objetivo

Usar as TVs para divulgar planos e serviços quando não há aula.

## Regras

- **ADS-01** O anúncio tem título (obrigatório), texto e duração de 3 a 120 segundos (padrão: 8).
- **ADS-02** A gestão adiciona, ativa, desativa, muda a ordem e remove. Remover pede confirmação.
- **ADS-03** A gestão também pode editar um anúncio. **[novo]** (hoje só removendo e criando outro)
- **ADS-04** A TV passa os anúncios ativos em ordem, sem parar, cada um pela sua duração. **[novo]** (o protótipo troca sempre a cada 8 s)
- **ADS-05** A tela mostra quantos estão ativos, o tempo total do ciclo e uma prévia do primeiro.
- **ADS-06** Propaganda é um conteúdo: aparece quando escolhida em um horário, como conteúdo padrão ou em uma troca manual. Nunca interrompe uma aula.
- **ADS-07** Sem anúncio ativo, a TV mostra a Tela da academia.
- **ADS-08** O fundo usa a cor de destaque da [Aparência](12-aparencia.md).
- **ADS-09** O anúncio pode ter data de validade; vencido, para de aparecer sozinho, sem precisar desativar à mão. **[novo]**

## Critérios de aceite

1. Dados anúncios de 10 s e 8 s ativos, então a TV mostra cada um pelo seu tempo e recomeça.
2. Dado o último anúncio ativo desativado, então a TV mostra o nome da academia, e não uma tela vazia.

## Decisões

- 28/12/2026, Rafael: spec aprovada. Anúncio tem data de validade, para evitar promoção vencida na TV (ADS-09).
- 28/12/2026, Rafael: imagem no anúncio fica para a segunda etapa.
