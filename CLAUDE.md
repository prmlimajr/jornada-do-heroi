# Jornada do Herói

Roguelike idle em texto para navegador, com regras d20 inspiradas no Tormenta20.

- **Plano e fase atual:** [PLANO.md](PLANO.md). Leia antes de começar qualquer tarefa, pegue a próxima `[ ]` e marque `[x]` ao concluir.
- **Requisitos:** [requisitos.md](requisitos.md)
- Regras essenciais (detalhes na seção 7 do plano):
  - A lógica fica em `engine/` (TS puro, testado). A UI só chama `step` e renderiza.
  - Nada de `Math.random()` no engine; use o RNG com seed do estado.
  - Conteúdo (cenas, monstros, itens) é escrito em dados, em `content/`.
  - Saves em IndexedDB (seção 2.1 do plano). Mudou o formato? Incremente `SAVE_VERSION` e escreva uma migração.
  - Antes de concluir: `npm run typecheck && npm test`.
  - Textos em pt-BR, escritos com palavras próprias. Jogo de uso pessoal.

## Comandos (na raiz)

- `npm run dev`: servidor de desenvolvimento (http://localhost:5173)
- `npm test` / `npm run test:watch`: testes do engine e do frontend (Vitest)
- `npm run typecheck`, `npm run lint`, `npm run format`
- `npm run sim`: simulador de combate/balanceamento (veja o topo de `engine/sim/combat.ts`)
- `npm run sim:masmorra`: atravessa masmorras geradas com uma política automática (veja o topo de `engine/sim/masmorra.ts`)
- `npm run sim:mundo`: o idle (`engine/src/idle/`) joga o mundo inteiro sozinho; mostra nível, região e mortes por classe (veja o topo de `engine/sim/mundo.ts`)
- `npm run sim:curva`: vitória/morte/retirada por nível numa masmorra da região (veja o topo de `engine/sim/curva.ts`)
- `npm run build`: versão estática em `frontend/dist/`
