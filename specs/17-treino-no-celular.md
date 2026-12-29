# 17. Treino no celular do aluno

**Status:** Aprovada (29/12/2026)

## Objetivo

O aluno aponta a câmera para a TV e segue o treino no próprio celular, sem conta e sem esperar a vez dele.

## Regras

- **ALU-01** A gestão liga em Aparência o QR code do treino. Ele aparece no treino e na aula, no alto da TV. Começa desligado, porque abre o treino para quem tiver o link.
- **ALU-02** Cada TV tem um endereço próprio, sorteado e sem conta. Ele não muda, então o QR code também pode ser impresso. Desligar o QR code ou desconectar a TV fecha o endereço.
- **ALU-03** A página mostra o treino que está na TV naquele momento: o da aula, o enviado ou todos os que [revezam](05-programacao.md), para o aluno escolher.
- **ALU-04** Aparecem só o nome da academia, os treinos, as cargas e as imagens. Nunca nome de professor, aluno ou conta. A página não entra em buscadores.
- **ALU-05** O aluno marca o que já fez. A marca fica só no celular dele. O treino aberto não troca sozinho quando a TV muda.
- **ALU-06** Em TVs, "Imprimir QR code" abre um cartaz pronto em A4, com o nome ou o logo da academia, o código grande e o nome da TV. Reconectar a TV muda o endereço e pede outro cartaz.

## Critérios de aceite

1. Dada uma TV com os treinos A, B e C, quando o aluno abre o QR code, então escolhe entre os três.
2. Dado o QR code desligado, quando alguém abre um link antigo, então não vê treino nenhum.

## Decisões

- 29/12/2026, Rafael: "pode fazer", sobre o QR code para o aluno abrir o treino no celular, sem conta.
- 29/12/2026, Rafael: "pode fazer", sobre o cartaz para imprimir (ALU-06).
