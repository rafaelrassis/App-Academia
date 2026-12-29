# Plano: imagem do exercício

**Spec:** [13](../13-imagem-do-exercicio.md)
**Objetivo:** mostrar na TV como se faz o exercício.
**Execução:** nativa, com teste antes de publicar.

## Decisões técnicas

| Decisão | Motivo |
| --- | --- |
| Imagem ligada ao nome, e não ao treino | O treino salva sozinho a toda hora; arquivo dentro dele pesaria em cada gravação |
| Mesmo endereço das imagens de anúncio | A TV já busca antes, guarda e mostra sem internet |
| Vídeo vira GIF no aparelho, com `gifenc` | Toca em TV antiga, não pesa no servidor e o vídeo não sai do celular |
| Limites: foto 300 KB, GIF 1 MB, 200 por academia | Cabe no plano grátis do banco (0,5 GB) |

## Tarefas

- [x] **1. Servidor.** `FotoExercicio`, `lib/servidor/fotos.js`. IMG-01, 04, 07.
- [x] **2. Edição.** Imagem junto do ícone. IMG-02.
- [x] **3. TV.** IMG-03, 05, 06.
- [x] **4. Verificação.** `testes/casa.test.js` e navegador.
- [x] **5. Vídeo e GIF pesado.** `treinos/[id]/gif.js`. IMG-04, 08, 09.
- [x] **6. Tela Exercícios.** `exercicios/`. IMG-10.

## Fica para depois

- Colar o endereço de um GIF: o servidor teria de buscar em sites de fora. Hoje, salvar no aparelho e escolher.
