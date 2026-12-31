# 25. Backup e registro de erros

**Status:** Aprovada (31/12/2026)

## Objetivo

Se o banco se perder, os dados voltam. Se algo quebrar, a equipe sabe antes de a academia reclamar.

## Regras

- **BKP-01** Todo dia, às 4h de Brasília, o sistema copia os dados. Fotos e vídeos, que pesam mais, uma vez por semana.
- **BKP-02** A cópia fica fora do banco, em um depósito privado. Nunca no repositório, que é público.
- **BKP-03** Entradas abertas, convites e links de senha ficam fora da cópia. Depois de restaurar, todos entram de novo.
- **BKP-04** Ficam as últimas 14 cópias de dados e 4 de arquivos. Perto do limite do depósito, as mais antigas saem antes, mas sempre sobram 3 de dados e 1 de arquivos.
- **BKP-05** Só a equipe vê, baixa e pede uma cópia na hora. Mais de 36 horas sem cópia vira aviso no Início dela.
- **BKP-06** Restaurar só funciona em banco vazio e na mesma versão. É tudo ou nada: arquivo cortado não entra.
- **ERR-01** Falha do servidor e tela que quebra para quem está dentro do sistema ficam registradas, com o lugar, a mensagem e quantas vezes.
- **ERR-02** O registro não guarda nome, e-mail, telefone, senha, código de link nem o que a pessoa digitou.
- **ERR-03** Falhas iguais viram uma só. A equipe marca como resolvida, e ela reaparece se voltar.
- **ERR-04** A equipe com avisos ligados recebe a falha no celular, uma vez por dia para cada uma.
- **ERR-05** Falha que não se repete por 90 dias sai da lista.

## Critérios de aceite

1. Dado um backup, quando ele é restaurado em um banco vazio, então os registros são iguais aos de origem.
2. Dado um banco com academia, quando alguém tenta restaurar nele, então nada muda.
3. Dada a gestão de uma academia, quando abre o endereço de um backup, então não baixa.

## Fora desta spec

Restaurar pela tela, voltar uma academia só, falhas da tela da TV e aviso de site fora do ar.

## Decisões

- 31/12/2026, Rafael: "Sim" a fazer backup e registro de erros, e "Criar na Vercel" para o depósito. Prazos e detalhes são escolha do Claude.
- A cópia de arquivos é semanal porque o Neon grátis para o banco depois de 5 GB de tráfego no mês. O plano grátis do Neon só volta até 6 horas, por isso não basta sozinho.
