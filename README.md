# Treino na TV · App Academia

Protótipo navegável: o professor monta o treino no painel e publica nas TVs da academia.

## Telas

| Rota | O que é |
| --- | --- |
| `/prototipo` | Índice do protótipo (a home, `/`, abre o sistema) |
| `/tv` | TV · treino do dia (A, B e C) com cache local e selo de offline |
| `/tv/foco` | TV · modo foco, um exercício por vez com cronômetro |
| `/painel` | Painel do professor: monta o treino e envia para as telas |
| `/painel/programacao` | Programação por horário da semana por TV |

## Rodar

```bash
npm install
npm run dev
```

## Sistema real (`/sistema`)

As rotas acima são o protótipo e não usam banco. O sistema real fica em `/sistema` e segue as [specs](specs/README.md).

```bash
cp .env.example .env            # ajuste DATABASE_URL
npm run banco:migrar
ACADEMIA="Minha Academia" GESTAO_NOME="Nome" GESTAO_EMAIL="email" GESTAO_SENHA="senha" npm run instalar
npm test                        # PostgreSQL local, usuário e senha "academia" com permissão de criar banco
```

Sem `RESEND_API_KEY`, os e-mails aparecem no terminal em desenvolvimento. Em produção, sem ela, nenhum e-mail sai.

Na Vercel, a publicação em produção cria as tabelas sozinha. Se ainda não houver academia, cria também a primeira conta de gestão a partir de `ACADEMIA`, `GESTAO_NOME`, `GESTAO_EMAIL` e `GESTAO_SENHA` (apague a senha depois).

## Notas de implementação

- **Cache offline**: `/tv` grava o conteúdo em `localStorage` e mostra um selo discreto quando `navigator.onLine` é falso. Na versão real isso vira um Service Worker com revalidação por ETag.
- **Programação por horário**: a grade define o que cada TV exibe por faixa; fora da programação há um conteúdo padrão.
- **Som da largada**: a TV destrava o áudio com um toque único no botão `Ativar o som da largada` (navegador bloqueia áudio sem gesto). Na versão real esse toque entra na tela de pareamento.
- **TV antiga**: o alvo é o navegador da smart TV. Evitar APIs recentes e manter fallback de polling.
