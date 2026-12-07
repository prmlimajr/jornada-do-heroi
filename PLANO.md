# Jornada do Herói — Plano de Desenvolvimento

> Documento vivo. Ele guia o desenvolvimento incremental do jogo. Antes de cada sessão de trabalho,
> leia este arquivo, escolha a próxima tarefa não marcada da fase atual e, ao terminar, marque-a
> e registre decisões novas na seção 9.
>
> Requisitos de produto: [requisitos.md](requisitos.md).

---

## 1. Visão

Roguelike idle **baseado em texto**, jogado no navegador, com regras inspiradas no sistema d20 do
Tormenta20. O jogador cria um herói de nível 1 e explora o mundo: atravessa masmorras, enfrenta
monstros e encontra tesouros. Cada cena é descrita em texto e o jogador escolhe o que fazer
(caminhos, ações, diálogos). Ao subir de nível, o herói fica mais forte. Quando morre, a jornada
termina (roguelike), mas deixa um **legado** que fortalece as próximas.

### Pilares

1. **Escolhas significativas.** Toda cena oferece de 2 a 5 opções com consequências claras ou intuíveis.
2. **Uma rolagem resolve.** A incerteza vem do d20 (teste + bônus contra uma CD). As regras são simples e visíveis no log.
3. **Progresso sempre.** Mesmo quando o herói morre ou o jogo está no modo idle, algo avança (XP, ouro, legado, conquistas).
4. **Conteúdo orientado a dados.** Cenas, monstros, itens e eventos ficam em arquivos de dados, não espalhados pelo código.

### Nota sobre propriedade intelectual

O jogo é de **uso pessoal**: não será publicado nem monetizado. As mecânicas do sistema (d20,
atributos, CD, Defesa, PV/PM, perícias e poderes) servem de base. Os textos do jogo são escritos
com palavras próprias, sem transcrever trechos dos livros. Se um dia o jogo for publicado, revise
nomes e cenário antes.

---

## 2. Decisões técnicas

| Tema             | Decisão                                                                                                              | Motivo                                                       |
| ---------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Linguagem        | TypeScript (strict) em todo o projeto                                                                                | Tipos para estados complexos de jogo                         |
| Frontend         | Vite + React                                                                                                         | Rápido e simples. A UI é basicamente texto, botões e painéis |
| Estado na UI     | Zustand (um store fino que só chama o engine)                                                                        | Toda a lógica fica no engine                                 |
| Engine           | Pacote TS **puro**, sem DOM e sem React                                                                              | Testável, reutilizável no modo idle, no simulador e na API   |
| Testes           | Vitest                                                                                                               | Mesma toolchain do Vite                                      |
| Aleatoriedade    | PRNG com seed (mulberry32), guardado no estado                                                                       | Saves reproduzíveis, testes determinísticos, depuração       |
| Save             | IndexedDB no navegador (via `idb`), versionado com migrações, + exportar/importar `.json` (fase 4). Veja a seção 2.1 | Sem servidor nem banco de dados; jogo pessoal                |
| Backend (`api/`) | **Não previsto.** Só se um dia for preciso jogar em vários dispositivos (fase 14, opcional)                          | O navegador guarda tudo                                      |
| Estilo           | CSS simples com variáveis, tema "pergaminho" claro/escuro                                                            | Foco no texto                                                |

### Estrutura do repositório (npm workspaces)

```
jornada/
  PLANO.md            ← este arquivo
  requisitos.md
  package.json        ← workspaces: engine, frontend, api
  engine/             ← regras + conteúdo + simulador (TS puro)
    src/
      core/           rng.ts, dice.ts, checks.ts
      character/      atributos, raças, classes, derivados, progressão
      combat/         turnos, ações, IA dos inimigos
      scenes/         motor de cenas, condições, efeitos
      world/          mapa, masmorras procedurais, eventos
      items/          inventário, equipamento, crafting
      idle/           políticas automáticas, progresso offline
      meta/           legado, conquistas, dificuldade
      save/           serialização, versões, migrações
      content/        dados: monstros, itens, cenas, tabelas (JSON/TS)
      index.ts        API pública do engine
    sim/              scripts de balanceamento headless
  frontend/           Vite + React
  api/                (fase 14)
```

### 2.1 Dados do jogador sem servidor

Tudo fica no próprio navegador, no **IndexedDB**: um banco de dados embutido em todo navegador
moderno, com centenas de MB de espaço (o `localStorage` só guarda uns 5 MB, de forma síncrona).
Usamos a biblioteca `idb` (pequena, com Promises), isolada atrás de uma interface `Storage` no
frontend para que o engine não saiba onde os dados moram.

| Store (tabela) | Chave       | Conteúdo                                                                                                                              |
| -------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `profile`      | `'main'`    | Dados que sobrevivem à morte: pontos de legado, desbloqueios, conquistas, configurações, estatísticas gerais                          |
| `runs`         | `runId`     | Jornadas **em andamento**: o `GameState` completo + metadados (nome do herói, classe, nível, `updatedAt`). Cada jornada ocupa um slot |
| `history`      | `runId`     | Jornadas **encerradas** (morte ou final): resumo para o "Salão dos Heróis" (nível, causa da morte, final, data)                       |
| `snapshots`    | `runId + n` | Últimos 3 autosaves de cada jornada, para desfazer um save corrompido                                                                 |

- **Várias partidas:** cada herói vivo é um registro em `runs`. A tela inicial lista os slots
  (continuar, apagar, nova jornada) e o "Salão dos Heróis" com o histórico.
- **Autosave** após cada `step` relevante (fim de cena, fim de combate). Como o estado é JSON puro, salvar é uma escrita só.
- **Backup e transferência:** "Exportar tudo" gera um `.json` com `profile`, `runs` e `history`;
  "Importar" faz o caminho inverso. É assim que se leva o jogo para outro computador.
- **Proteção contra perda:** chamar `navigator.storage.persist()` para o navegador não apagar os dados
  por falta de espaço, e lembrar o jogador de exportar um backup de tempos em tempos. Limpar os dados
  do site no navegador **apaga os saves**; o backup `.json` é a defesa.
- **Versões:** todo registro tem `version`; ao carregar, as migrações levam o dado até a versão atual.

### Arquitetura do engine: redutor puro

Todo o jogo passa por uma única função:

```ts
step(state: GameState, action: PlayerAction): { state: GameState; events: GameEvent[] }
```

- `GameState` é serializável (JSON puro) e contém o estado do RNG.
- `PlayerAction` pode ser `{ type: 'choose', choiceId }`, `{ type: 'attack', targetId }`,
  `{ type: 'useItem', itemId }` etc.
- `GameEvent[]` alimenta o **log narrativo** da UI ("Você rola 14 + 3 = 17 contra Defesa 15: acerto!").
- O modo idle e o simulador usam o mesmo `step`, mas uma **política** escolhe a ação no lugar do jogador.
- Para salvar, basta serializar o `GameState`. Para depurar, basta reproduzir a sequência de ações.

---

## 3. Regras do jogo (versão simplificada inspirada no d20)

### Personagem

- **Atributos:** Força, Destreza, Constituição, Inteligência, Sabedoria e Carisma, expressos
  diretamente como modificador (de -1 a +4 no nível 1). Criação por compra de pontos.
- **Raças (MVP: 3):** Humano, Anão e Elfo (nomes e descrições próprias), cada uma com bônus de atributo e uma habilidade.
- **Classes (MVP: 3):** Guerreiro, Ladino e Arcanista. Depois vêm Clérigo, Caçador e Bardo.
  Cada classe define PV e PM iniciais, PV e PM por nível, perícias treinadas e poderes.
- **Derivados:**
  - PV = PV da classe + Con (por nível)
  - PM = PM da classe por nível
  - Defesa = 10 + Des + armadura + escudo
  - Bônus de perícia = ½ nível (arredondado para baixo) + atributo + treino (+2 se treinado)

### Testes

- `d20 + bônus ≥ CD`. Um 20 natural em ataque é crítico (dano multiplicado pelo indicador da arma) e um 1 natural é falha automática.
- As CDs ficam nos dados das cenas: fácil 10, média 15, difícil 20, heroica 25.

### Combate estratégico em texto

- Turnos com **iniciativa** (d20 + Des).
- Ataque: `d20 + bônus de ataque` contra a Defesa do alvo. O dano usa os dados da arma + atributo.
- **Posicionamento por zonas** em vez de grid: cada combatente está em _Perto_ ou _Longe_, podendo estar em _Cobertura_.
  Mudar de zona gasta a ação de movimento. Corpo a corpo exige _Perto_; à distância sofre penalidade em _Perto_.
- Ações por turno: **padrão** (atacar, conjurar, usar item) + **movimento** (mudar de zona, sacar arma).
- **Habilidades** consomem PM. Inimigos têm **fraquezas e resistências** (fogo, frio, perfuração etc.) que o
  jogador descobre com um teste de perícia ou pelo uso.
- Opções sempre disponíveis: atacar, habilidade, item, mover, defender (+5 na Defesa até o próximo turno) e fugir (teste resistido).
- **0 PV = morte** (permadeath). Em dificuldades mais baixas, o herói fica "à beira da morte" antes de morrer: acorda com 1 PV, perde metade do ouro e a luta acaba como uma fuga. No Fácil isso vale sempre; no Normal, uma vez por jornada; no Difícil e no Lendário, cair é morrer (`meta/difficulty.ts`).

### Progressão

- XP por combate (pelo ND do inimigo), por missão e por descoberta. Nível máximo: **20**. XP total para o nível n: 25·n·(n−1) (0/50/150/300/500 ... 9500 no 20), em `progression/levels.ts`.
- Cada nível dá PV, PM e +1 **poder** escolhido de uma lista (de classe ou geral). Atributos sobem nos níveis 4, 8, 12...
- Cada classe ganha poderes automáticos de tempos em tempos (guerreiro e arcanista nos níveis 5/10/15/20; o ataque furtivo do ladino cresce nos 5/9/13/17). Armas mágicas (+1 a +3) somam no ataque e no dano; o cajado arcano soma o bônus também nas magias.

---

## 4. Modelo de conteúdo (orientado a dados)

### Cena

```ts
interface Scene {
  id: string; // 'cripta.entrada'
  text: string | TextVariant[]; // variações sorteadas ou condicionais
  choices: Choice[];
  onEnter?: Effect[]; // ex.: dar item, setar flag, iniciar combate
  tags?: string[]; // 'masmorra', 'cidade', 'evento'
}

interface Choice {
  id: string;
  label: string; // "Forçar a porta (Atletismo, CD 15)"
  requires?: Condition[]; // flag, item, classe, perícia, reputação
  check?: { skill: Skill; dc: number };
  success: Outcome; // { text, effects, next }
  failure?: Outcome;
}
```

- Os tipos reais estão em `engine/src/scenes/types.ts` (a versão acima é um resumo). Extras: `once`
  (escolha some depois de usada), `lockedLabel` (mostra a escolha bloqueada com uma dica) e flags numéricas.
- `Condition` e `Effect` são uniões discriminadas e pequenas, por exemplo
  `{ type: 'hasItem', id }`, `{ type: 'addXp', amount }`, `{ type: 'startCombat', encounter }`,
  `{ type: 'setFlag' }` e `{ type: 'changeRep', faction, amount }`.
- Um **validador de conteúdo** (teste automatizado) garante que todo `next` aponta para uma cena
  existente, que todo item e monstro referenciado existe e que nenhuma cena fica sem saída.

### Monstro, item e evento

Também ficam em dados: `content/monsters/`, `content/items/`, `content/tables/loot.ts`, `content/tables/events.ts` (eventos de masmorra) e `content/dungeons/` (temas de masmorra).
Monstros têm ND, PV, Defesa, ataques, resistências, comportamento de IA e tabela de loot.

### 4.1 Como adicionar conteúdo novo

Todo conteúdo é **dado** em `engine/src/content/`. Adicionar uma cena, classe ou inimigo é criar ou
editar um arquivo ali; o código do engine e da UI não muda. Os arquivos são TypeScript (não JSON
solto) para que o editor e o `typecheck` acusem erros de digitação, campo faltando ou ID inexistente.

```
engine/src/content/
  classes/      guerreiro.ts, ladino.ts, arcanista.ts, ...   → registradas em classes/index.ts
  races/        humano.ts, anao.ts, elfo.ts, ...
  powers/       poderes gerais e de cada classe
  monsters/     por faixa de ND: nd0-2.ts, nd3-6.ts, ...
  items/        armas.ts, armaduras.ts (e escudos), consumiveis.ts, outros.ts (materiais e tesouros)
  scenes/       uma pasta por local: cripta-do-moinho/, cidade/, eventos/
  dungeons/     temas de masmorra (cripta, caverna, covil) e peças comuns (armadilhas, enigmas, baús)
  tables/       loot, eventos aleatórios de masmorra, eventos de estrada (road.ts)
  world/        regiões (regions.ts) e modelos de missão (quests.ts)
```

| Quero...                 | Faço...                                                                                                                                                                                                                                                                          |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nova cena                | Criar o objeto `Scene` na pasta do local e ligar a ela pelo `next` de alguma escolha (ou incluí-la numa tabela de eventos)                                                                                                                                                       |
| Novo inimigo             | Adicionar o objeto `Monster` no arquivo da faixa de ND e incluí-lo na tabela de encontros de uma região                                                                                                                                                                          |
| Nova classe              | Criar `classes/<nome>.ts` (PV/PM, perícias, poderes por nível) e registrá-la em `classes/index.ts`; a tela de criação a lista sozinha                                                                                                                                            |
| Novo item                | Adicionar em `items/` e, se quiser que caia em loot, numa tabela de `tables/`                                                                                                                                                                                                    |
| Novo poder               | Adicionar em `powers/<classe>.ts` (ou `gerais.ts`) com efeitos passivos e/ou uma ação; para a classe ganhar sozinho, listar em `features`                                                                                                                                        |
| Novo tema de masmorra    | Criar `dungeons/<tema>.ts` (nomes, salas com descrição, passagens, monstros e chefes) e registrar em `dungeons/index.ts`; o teste de 1000 seeds valida as cenas geradas                                                                                                          |
| Novo evento de masmorra  | Escrever o `build` (texto e escolhas) em `tables/events.ts`, com peso no sorteio                                                                                                                                                                                                 |
| Nova melhoria de legado  | Adicionar em `legacy.ts` (preço por nível, o que libera ou o bônus de início); raça, classe ou dificuldade com `unlocks` passam a nascer bloqueadas                                                                                                                              |
| Traço de raça com poder  | Criar o poder em `powers/racas.ts` com `source: 'raca'` e citar no traço com `{ type: 'power', powerId }`                                                                                                                                                                        |
| Nova armadilha ou enigma | Adicionar o texto em `dungeons/comum.ts`                                                                                                                                                                                                                                         |
| Nova região              | Adicionar em `world/regions.ts` (faixa de níveis, cidade com textos e quem dá missões, boatos, masmorras com monstros e chefes por tema, caçadas, monstros da estrada, loja) e ligar `neighbors` nos dois sentidos; os testes do mundo validam as masmorras e as cenas da cidade |
| Novo tipo de missão      | Escrever o modelo de texto em `world/quests.ts` (com `{quem}`, `{local}`, `{objeto}`...); mudar o peso do sorteio em `QUEST_WEIGHTS`                                                                                                                                             |
| Novo evento de estrada   | Adicionar em `tables/road.ts`, com peso; ele pode só dar texto ou montar cenas (combate, teste, mascate)                                                                                                                                                                         |

**Fluxo de uma mudança:**

1. Editar o arquivo de conteúdo (ou pedir ao Claude: "crie uma cena de emboscada na estrada").
2. `npm test` roda o **validador de conteúdo**: IDs únicos, referências existentes, cenas sem beco sem saída,
   classes com poderes do nível 1 ao 20, monstros com estatísticas coerentes para o ND.
3. Com `npm run dev` aberto, o navegador recarrega na hora e o conteúdo já aparece no jogo.
4. Para a versão "de jogar" (fora do modo dev), `npm run build` gera os arquivos estáticos em `frontend/dist/`.

**Então sim: conteúdo novo = nova versão do frontend**, mas isso é só recompilar (segundos), sem
servidor nem deploy complexo. Como os saves guardam **IDs** (não cópias do conteúdo), uma jornada em
andamento passa a enxergar a cena, o inimigo ou a classe nova assim que a versão nova é aberta.

**Regras para não quebrar saves:**

- Nunca renomear nem reutilizar o `id` de algo que já existe. Para "trocar", crie um novo ID.
- Ao **remover** algo, adicione uma migração que substitui o ID antigo (ex.: item removido vira ouro, cena removida leva à cena-cidade).
- Mudar números (dano, PV, preço) é livre: os saves leem o valor atual.

**Futuro (opcional):** um _pacote de conteúdo_ em JSON importável pela tela de opções, validado pelo
mesmo validador, permitiria adicionar conteúdo sem recompilar. Só vale a pena se você quiser criar
conteúdo fora do código; não está no plano por enquanto.

---

## 5. Loop de jogo

```
Cidade (hub) ──► escolher missão/destino ──► Masmorra/Região
   ▲                                          │
   │                                cena → escolha → teste → resultado
   │                                          │   ↘ combate ↘ evento aleatório
   └──── voltar, vender, comprar, craftar ◄───┘
                         │
                       morte → Legado → novo herói
```

**Idle:** o jogador ativa a _auto-exploração_ com uma política (cautelosa, equilibrada ou agressiva,
usar poção abaixo de X% de PV, voltar à cidade se o inventário encher). O engine roda `step` sozinho
e mostra o log acelerado. **Decisões narrativas importantes** (cenas marcadas `important`) **pausam o idle**
e esperam o jogador. O progresso offline é simulado ao reabrir o jogo, com teto de horas e de risco
(o idle nunca mata o herói offline).

Como ficou (fase 9, `engine/src/idle/`):

- **Política sem memória** (`idleDecision`): decide só pelo estado, então a mesma jornada salva toma a mesma decisão em qualquer máquina. Cuida da cidade (templo, taverna, loja, portão, estrada), das masmorras geradas, dos eventos de estrada e do combate; equipa versões melhores do que usa, vende o que sobra e compra poções.
- **Estilos:** cautelosa, equilibrada e agressiva (limites de poção, fuga, saída da masmorra e quantas poções carregar, em `IDLE_PROFILES`).
- **Pausas:** cena com a marca `important` (`tags`), aventura escrita à mão (a Cripta), subida de nível (a menos que "escolher poderes sozinho" esteja ligado), herói pronto para a próxima região (a menos que "viajar sozinho" esteja ligado), qualquer escolha que encerraria a jornada e a mesma escolha repetida 25 vezes no mesmo lugar.
- **Offline:** ao continuar uma jornada que ficou com o idle ligado (ou ao voltar a uma aba escondida por mais de 1 min), roda uma ação a cada 15 s de ausência, com teto de 8 h (1920 ações), e mostra "Enquanto você estava fora...".
- **Segurança offline:** o lote guarda o último estado fora de combate; se uma ação mataria o herói, volta para ele e para ali. Na tela (idle visível) não há essa rede: o herói pode morrer, como jogando à mão.

---

## 6. Fases incrementais

Cada fase termina com algo **jogável no navegador** e com testes passando. Não comece uma fase
antes de concluir a anterior, a menos que a seção 9 registre o contrário.

### Fase 0 — Fundação

- [x] `package.json` raiz com workspaces (`engine`, `frontend`; `api` entra só se a fase 14 acontecer)
- [x] `engine/` com TS strict, Vitest e exports em `index.ts`
- [x] `frontend/` com Vite + React + TS, importando o engine via workspace
- [x] ESLint + Prettier e scripts `npm run dev`, `npm test`, `npm run typecheck` na raiz
- [x] `core/rng.ts` (mulberry32 com seed serializável) + `core/dice.ts` (`roll('2d6+3')`) com testes
- [x] Layout base da UI: painel de texto (log), área de escolhas, painel lateral (ficha)
- **Pronto quando:** `npm run dev` abre a página e um botão "Rolar d20" escreve o resultado no log.

### Fase 1 — Criação de personagem

- [x] Tipos `Character`, `Attributes`, `Race`, `Class`
- [x] Dados: 3 raças e 3 classes
- [x] Compra de pontos de atributo com validação
- [x] Cálculo de derivados (PV, PM, Defesa, perícias) com testes
- [x] Tela de criação (nome → raça → classe → atributos → perícias → resumo) e ficha no painel lateral
- **Pronto quando:** dá para criar um herói nível 1 e ver a ficha correta.

### Fase 2 — Motor de cenas

- [x] Tipos `Scene`, `Choice`, `Condition`, `Effect`, `Outcome`
- [x] `step` com a ação `choose` e testes de perícia (d20 + bônus contra CD)
- [x] Eventos de log formatados ("Atletismo: 12 + 4 = 16 contra CD 15, sucesso")
- [x] Masmorra escrita à mão com 9 cenas ("A Cripta do Moinho"), com ramificações e flags
- [x] Validador de conteúdo rodando nos testes
- **Pronto quando:** dá para atravessar a masmorra fazendo escolhas e o log mostra as rolagens.

### Fase 3 — Combate

- [x] Estado de combate: participantes, iniciativa, zonas, turno atual
- [x] Ações: atacar, defender, mover, fugir (habilidades e itens entram depois)
- [x] IA simples dos inimigos (atacar o herói e se aproximar se estiver longe)
- [x] 5 monstros de ND ¼ a 2, com fraquezas e resistências
- [x] Morte → tela de fim de jornada (resumo da run)
- [x] `sim/combat.ts`: roda N combates do herói nível X contra o monstro Y e mostra a taxa de vitória
- [x] Extra: habilidades de nível 1 (Ataque Especial, Ataque Furtivo, Raio Arcano), armas e armaduras iniciais por classe, descanso na cripta, exame de inimigos e bestiário
- **Pronto quando:** a masmorra da fase 2 tem 2 ou 3 combates, e o herói pode vencer ou morrer.

- [x] `engine/save/`: serializar `GameState` com `version` e lista de migrações (puro, testável)
- [x] `frontend/storage/`: interface `Storage` + implementação IndexedDB (`idb`) com os stores `profile`, `runs`, `history`, `snapshots` (seção 2.1)
- [x] Autosave após cada cena/combate, mantendo os 3 últimos snapshots por jornada
- [x] Tela inicial com slots de jornadas (continuar, nova, apagar) e `navigator.storage.persist()`
- [x] Exportar e importar tudo como arquivo `.json`
- [x] Teste: salvar → carregar → estado idêntico, inclusive o RNG
- **Pronto quando:** recarregar a página continua a jornada exatamente de onde parou, e duas jornadas coexistem.

### Fase 5 — Itens, inventário e economia

- [x] Tipos de item: arma, armadura, escudo, consumível, material, tesouro
- [x] Converter `startingWeapons`/`startingArmor` das classes em itens do inventário inicial
- [x] Inventário com limite (por Força) e equipar/desequipar afetando os derivados
- [x] Poções e itens usáveis dentro e fora do combate
- [x] Ouro e tabelas de loot por ND
- [x] UI de inventário
- **Pronto quando:** derrotar monstros dá loot e equipar uma espada melhor muda o dano.

### Fase 6 — Progressão e poderes

- [x] XP por combate e cena, com tabela de níveis (até o 5). XP de missão entra com as missões, na fase 8
- [x] Subida de nível: PV, PM e escolha de 1 poder entre 3 opções
- [x] De 4 a 6 poderes por classe, incluindo habilidades ativas que gastam PM
- [x] Generalizar as habilidades de nível 1 da fase 3 (hoje tratadas pelo id em `combat/`) num sistema de poderes orientado a dados
- **Pronto quando:** o herói sobe até o nível 5 e cada classe joga de um jeito diferente.

### Fase 7 — Masmorras procedurais e eventos aleatórios

- [x] Gerador de masmorra: grafo de 6 a 15 salas a partir de seed, com tema e ND alvo
- [x] Templates de sala (corredor, armadilha, tesouro, combate, enigma, chefe) com texto variável
- [x] Tabela de eventos aleatórios (mercador errante, emboscada, santuário, ferido pedindo ajuda)
- [x] Mapa textual da masmorra ("salas visitadas" e saídas)
- **Pronto quando:** cada nova masmorra é diferente e o validador aprova 1000 seeds geradas.

### Fase 8 — Mundo, cidade e missões

- [x] Mapa-múndi com 5 regiões por faixa de nível (1–4, 5–8, 9–12, 13–16, 17–20)
- [x] Tabela de XP e poderes de classe até o nível 20; monstros de ND alto para as últimas regiões
- [x] Cidade hub: loja (comprar e vender), taverna (boatos e missões), templo (cura)
- [x] Sistema de missões: objetivo, progresso, recompensa e diário de missões
- [x] Viagem entre regiões com chance de evento
- **Pronto quando:** existe um ciclo completo de cidade → missão → masmorra → cidade.

### Fase 9 — Modo idle

- [x] `idle/policy.ts`: políticas que escolhem a ação a partir do estado
- [x] Botão de auto-exploração com velocidade configurável e pausa em cenas `important`
- [x] Progresso offline com timestamp, teto e resumo "Enquanto você estava fora..."
- [x] Regras de segurança (recuar com PV baixo, nunca morrer offline)
- **Pronto quando:** dá para deixar o herói explorando sozinho e voltar com loot e XP.

### Fase 10 — Roguelike, legado e dificuldade

- [x] Fim de jornada calcula **pontos de legado** (nível, conquistas, chefes)
- [x] Loja de legado: desbloquear raças e classes, bônus iniciais pequenos, itens de herança
- [x] Dificuldade (Fácil, Normal, Difícil, Lendário) afetando a força dos inimigos, a frequência de eventos, os recursos e a regra de morte
- **Pronto quando:** morrer leva a uma nova jornada visivelmente diferente e mais rica.

### Fase 11 — Reputação e narrativa dinâmica

- [ ] Facções (3 ou 4) com reputação de -100 a +100 e alinhamento do herói
- [ ] Condições e efeitos de reputação nas cenas, preços e missões que dependem dela
- [ ] Arco principal em 3 atos com flags e de 3 a 4 finais diferentes
- **Pronto quando:** duas jornadas com escolhas opostas chegam a finais diferentes.

### Fase 12 — Crafting

- [ ] Materiais no loot e receitas (descobertas ou compradas)
- [ ] Bancada na cidade: craft com teste de Ofício contra CD
- [ ] Melhoria de equipamento (+1, +2, runas elementais)
- **Pronto quando:** dá para craftar uma poção e melhorar uma arma usando materiais coletados.

### Fase 13 — Onboarding, dicas e conquistas

- [ ] Tutorial interativo na primeira jornada (cenas especiais com explicações)
- [ ] Dicas contextuais, como "Este inimigo parece resistente a corte" ou "Seu PV está baixo"
- [ ] Sistema de conquistas (de 20 a 30) persistente entre jornadas, com recompensas de legado
- **Pronto quando:** um jogador novo entende o jogo sem ler nada fora dele.

### Fase 14 — API (opcional, fora do escopo atual)

- [ ] `api/` com Fastify: contas (e-mail + senha ou link mágico) e saves na nuvem
- [ ] Sincronização: o save local é a fonte, o envio é manual ou automático, e há resolução de conflito por `updatedAt`
- [ ] Ranking de jornadas (validado reexecutando ações com o engine no servidor)
- **Pronto quando:** dá para continuar o mesmo save em outro navegador.

### Fase 15 — Polimento

- [ ] Balanceamento com o simulador (curvas de vitória por nível e por classe)
- [ ] Acessibilidade: navegação por teclado (1–9 para escolhas), leitor de tela e tamanho de fonte
- [ ] Efeito de digitação opcional, sons simples e tema claro/escuro
- [ ] PWA (jogar offline e instalar)

### Cobertura dos requisitos

| Requisito ([requisitos.md](requisitos.md)) | Fase                  |
| ------------------------------------------ | --------------------- |
| Combate / combate estratégico              | 3, 6                  |
| Exploração                                 | 2, 7, 8               |
| Itens e inventário                         | 5                     |
| Progressão por XP e habilidades            | 6                     |
| Missões e objetivos                        | 8                     |
| Eventos aleatórios                         | 7                     |
| Save/Load                                  | 4 (local), 14 (nuvem) |
| Dificuldade ajustável                      | 10                    |
| Tutorial                                   | 13                    |
| Feedback e dicas contextuais               | 13 (e log desde a 2)  |
| Conquistas                                 | 13                    |
| Narrativa dinâmica e múltiplos finais      | 11                    |
| Economia                                   | 5, 8                  |
| Reputação e alinhamento                    | 11                    |
| Crafting                                   | 12                    |
| Talentos e especialização                  | 6                     |
| Idle                                       | 9                     |
| Roguelike (permadeath + legado)            | 3, 10                 |

---

## 7. Convenções de trabalho (para o Claude)

1. **Uma tarefa por vez.** Pegue a próxima `[ ]` da fase atual, implemente, teste e marque `[x]`.
2. **Engine primeiro, UI depois.** Lógica nova nasce no `engine/` com testes. A UI só chama `step` e renderiza.
3. **Nada de `Math.random()`** no engine. Toda aleatoriedade passa pelo RNG do estado.
4. **Conteúdo em dados.** Novas cenas, monstros e itens entram em `content/` e passam pelo validador.
5. **Saves compatíveis.** Mudou o formato do `GameState`? Incremente `SAVE_VERSION` e escreva uma migração com teste.
6. **Antes de concluir qualquer tarefa:** `npm run typecheck && npm test` sem erros. Se mexeu na UI, abra no navegador e jogue o trecho alterado.
7. **Textos do jogo em português do Brasil**, no tom de fantasia aventuresca, escritos de forma original (veja a nota de PI na seção 1).
8. **Escopo pequeno.** Se uma tarefa crescer demais, quebre-a em subtarefas neste arquivo antes de continuar.
9. **Registre decisões** relevantes na seção 9 (data, decisão, motivo).

---

## 8. Riscos e perguntas em aberto

- **Muitas opções no combate.** Cada técnica gera uma opção por alvo; com 2 inimigos e alguns poderes passa de 10 opções, e só as 10 primeiras têm atalho de teclado (1–9 e 0). Quando incomodar: agrupar por alvo ou escolher a técnica num segundo passo.
- **Curva de XP provisória.** 0/50/150/300/500 foi escolhida para que o nível 2 chegue antes do chefe da cripta. Na fase 7, uma masmorra de ND 1 rende ~80 XP a um guerreiro (nível 2 no fim) e três masmorras seguidas ~320 XP (nível 3 a 4). Na fase 8 a curva vai até o 20 (25·n·(n−1)); missões dão 15–25 XP por ND, menos que uma masmorra inteira, para que explorar continue sendo o principal.
- **Sair da masmorra encerra a jornada.** Até a cidade da fase 8, não há onde se curar entre masmorras além do acampamento da entrada (cura total, uma vez por masmorra). Recuar ferido termina a jornada como "retirada". Resolvido na fase 8: no mundo, a saída da masmorra leva à cidade da região; a masmorra avulsa continua encerrando a jornada.
- **Masmorras salvas com as cenas.** A masmorra gerada fica inteira no save (~30 cenas). Mudar o gerador não quebra jornadas em andamento, mas elas só veem o texto novo na masmorra seguinte. Se um monstro ou item usado numa masmorra salva for removido, o carregamento acusa (o validador roda nas cenas salvas).

- **Escrever conteúdo dá muito trabalho.** O ritmo de escrita de cenas limita o jogo. Mitigação: templates com variações e geradores, e priorizar sistemas que reaproveitam texto.
- **Idle contra escolhas.** O idle pode esvaziar as decisões. Mitigação: o idle cuida do "grind" (salas comuns), e decisões narrativas sempre pausam.
- **Legado e dificuldade (fase 10).** `npm run sim:mundo -- --dificuldade <id>` (idle equilibrado, 30 jornadas), morte: Fácil ninguém morre e todos chegam ao 20; Normal guerreiro 0%, clérigo 20%, ladino 50%, arcanista 100%; Difícil guerreiro 33%, clérigo 80%, ladino e arcanista 100%; Lendário guerreiro ~70%, o resto 100%. O arcanista só joga no Fácil. Legado típico: morte no nível 3 com um chefe ≈ 8 pontos; jornada longa no mundo, 40 a 80. A primeira raça custa 25 e o clérigo 40.
- **Ritmo de XP rápido.** Monstros dão 30·ND de XP e o nível n pede 50·n a mais, então bastam cerca de 2 lutas do ND do herói por nível. Pelo `npm run sim:mundo` (idle equilibrado, 40 jornadas), o guerreiro chega ao nível 20 em ~4500 ações (cerca de 1 h de idle na velocidade normal). Por isso o offline anda devagar (1 ação a cada 15 s). Rever a curva (ou o XP por monstro) junto com a dificuldade na fase 10.
- **Idle por classe (fase 9).** `npm run sim:mundo` com o idle equilibrado, viajando e escolhendo poderes sozinho, 40 jornadas: na tela, guerreiro morre em 28% (nível médio 17), ladino em 85% (nível médio 7,8), arcanista em 100% (nível médio 1,4). Com `--seguro` (como no offline) ninguém morre: o herói para antes da luta fatal, quase sempre caçando no Vale.
- **Balanceamento.** Mitigação: simulador headless desde a fase 3.
- **Classes frágeis no nível 1.** Pelo `npm run sim`, atravessar a Cripta pela rota dos 3 combates, descansando antes do chefe: na fase 3, guerreiro 99%, ladino 41%, arcanista 27%. Na fase 5, com uma poção no kit e a política bebendo com metade dos PV: guerreiro 99%, ladino ~53%, arcanista ~27%; explorando e equipando o que acha (escudo, maça), ladino ~56%. A poção ajudou o ladino; o arcanista (8 PV) morre antes de precisar dela, sobretudo no esqueleto. Próximos ajustes: mais poderes (fase 6) e talvez PV iniciais maiores. As rotas não violentas (diário, amuleto, magia) continuam valendo. Na fase 6 (500 jornadas por linha), explorando a cripta e subindo para o nível 2 antes do chefe: guerreiro ~99%, ladino ~68%, arcanista ~38%. A morte do arcanista é quase sempre no esqueleto, ainda no nível 1. Um poder já no nível 1 não ajudou no simulador; o que falta é PV (8). Nos níveis 3 e 5, descansando antes do chefe: arcanista ~55% e ~87%, as outras classes acima de 95%. Na fase 7, pelo `npm run sim:masmorra` (300 jornadas, herói de nível 1, uma masmorra de ND 1, fugindo abaixo de 30% PV e saindo abaixo de 35% sem poção): guerreiro ~94% vitória / ~3% morte, ladino ~55% / ~37%, arcanista ~19% / ~78%. Descendo até a 3ª masmorra: guerreiro ~36% vitória / ~20% morte / ~44% retirada, ladino ~7% / ~69%, arcanista quase sempre morre na primeira. O arcanista morre de desgaste, uma luta comum atrás da outra, com 9 PV (cada luta sozinha ele vence ~80%).
- **Curva do mundo (fase 8).** `npm run sim:curva` (60 masmorras por linha, herói com equipamento da região, 2 poções, ND da masmorra = nível − 1 dentro da faixa da região), vitória/morte: guerreiro 92–100% / 0–8% em todos os níveis; ladino ~62–97% / 2–33%, com muitas retiradas no ermos (~45%); arcanista 2–35% / 45–95%. `npm run sim:mundo` (jornada inteira com política automática, sem aposentar): guerreiro morre em ~65% das jornadas, chega em média ao nível 10 e 16% ao ermos; ladino morre em ~94% (nível médio 3,5); arcanista em 100% (nível médio 1,4). **Decisão pendente:** o arcanista precisa de mais PV (hoje 9 + 2 por nível) ou de outra forma de sobreviver; as outras classes estão jogáveis.

---

## 9. Registro de decisões

| Data       | Decisão                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Motivo                                                                                                                                                                                           |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-05 | Plano inicial criado. Engine TS puro com redutor `step`, frontend Vite+React, API adiada para a fase 14                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | MVP jogável sem backend; engine testável e reaproveitável no idle                                                                                                                                |
| 2026-12-06 | Jogo de uso pessoal (sem publicação nem monetização)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Resposta do usuário; nota de PI simplificada                                                                                                                                                     |
| 2026-12-06 | Dados do jogador em IndexedDB (`profile`, `runs`, `history`, `snapshots`) + export/import `.json`; sem backend                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Sem banco de dados no servidor; várias jornadas e legado no próprio navegador                                                                                                                    |
| 2026-12-06 | Nível máximo 20; regiões em 5 faixas de 4 níveis                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Resposta do usuário                                                                                                                                                                              |
| 2026-12-06 | Conteúdo em arquivos TS em `engine/src/content/`, validado nos testes; conteúdo novo = rebuild do frontend                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Tipagem pega erros cedo; saves guardam só IDs, então continuam válidos                                                                                                                           |
| 2026-12-06 | Fase 0 concluída. RNG é uma classe `Rng` criada a partir de `RngState` (`{ s }`) e devolvida ao estado com `rng.state`; ESLint proíbe `Math.random` no engine; o frontend importa o engine direto do código-fonte TS                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Uso simples dentro do `step` sem perder a serialização; sem etapa de build do engine                                                                                                             |
| 2026-12-06 | Fase 1 concluída. Compra de pontos: 10 pontos, valores de -1 a +4, custos -1/0/1/2/4/7. Etapa extra de perícias na criação (fixas da classe + escolhidas + extra do humano). Traços raciais como efeitos em dados (`maxHp`, `maxMp`, `extraTrainedSkills`). Zustand adiado para a fase 2, quando o `GameState` existir                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Regras simples e orientadas a dados; o estado da UI ainda é pequeno demais para um store                                                                                                         |
| 2026-12-06 | Fase 2 concluída. `step` copia o estado (JSON) e nunca o altera; `newGame`/`step`/`availableChoices` aceitam um `SceneLookup` opcional para testes com cenas próprias. Flags são números (ausente = 0). Textos do log gerados no engine (`describeEvent`). Zustand entra como store fino no frontend. Primeira aventura com 9 cenas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Engine testável e reutilizável no idle; o validador e um fuzz de 300 partidas aleatórias protegem o conteúdo                                                                                     |
| 2026-12-06 | Fase 3 concluída. Zonas perto/longe (mudar custa o turno). Exame é ação livre e alimenta um bestiário. Fuga é teste resistido. Habilidades de nível 1 implementadas já (antes da fase 6) e armas e armaduras iniciais como dados da classe (antes da fase 5). Ataque Furtivo vale contra quem ainda não agiu na rodada ou está longe. Descanso único no pátio e um fôlego no corredor. `npm run sim` com `tsx`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Sem as habilidades e a armadura, ladino e arcanista perdiam quase todas as lutas no simulador                                                                                                    |
| 2026-12-06 | Fase 4 concluída. A jornada é gravada a cada passo (fila sequencial); snapshots só em marcos (troca de cena, início/fim de combate), 3 por jornada. O log vai junto com a jornada (até 300 linhas). Jornada encerrada sai de `runs` e vira um resumo em `history`; o perfil conta iniciadas/vitórias/mortes. Save corrompido é restaurado do snapshot mais recente. Importar mescla: por jornada fica a versão com `updatedAt` mais novo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Recarregar no meio de um combate não perde nada; o backup pode ser importado em cima de dados existentes sem duplicar                                                                            |
| 2026-12-06 | Fase 5 concluída. Itens em `content/items/` por categoria (arma, armadura, escudo, consumível, material, tesouro); armas viraram itens. Inventário e equipamento ficam no `Character` (`inventory`, `equipment` com espaços melee/ranged/armor/shield); classes têm `proficiencies` e `startingItems`. Capacidade = 10 + 2 × For espaços (mínimo 6); o que não cabe fica para trás. Equipar exige proficiência; arma de duas mãos guarda o escudo; armadura pesada ignora Des; armadura e escudo dão penalidade em Acrobacia, Furtividade e Ladinagem. Sem arma corpo a corpo, luta-se com os punhos (1d3). Consumíveis usam os efeitos das cenas; em combate gastam o turno; equipar e largar só fora de combate. Loot: cada inimigo derrubado rola na tabela da sua faixa de ND (`treasure`: nenhum/padrão/dobro); cenas usam `addItem`, `removeItem`, `rollLoot` e a condição `hasItem`. `SAVE_VERSION` 2, com migração que dá o kit da classe. Preços já existem, mas comprar e vender fica para a loja da fase 8                                                                                                                                                                                                               | Itens como dados reaproveitam o validador e os efeitos; equipamento no personagem deixa os derivados (Defesa, perícias, dano) puros                                                              |
| 2026-12-06 | Fase 6 concluída. Poderes em dados (`content/powers/`): efeitos passivos (PV, PM, Defesa, perícia, ataque, dano, ataque mágico, dado furtivo, magia conhecida, bônus de defender-se, recuo livre, proficiência) e ações (técnica de arma com bônus, dado extra ou atordoar; cura; proteção até o fim do combate). As habilidades de nível 1 viraram poderes que a classe ganha em `features`; magias vêm de efeitos `spell` (o campo `spells` da classe saiu). Magias novas: seta infalível (acerta sempre) e explosão arcana (área). Ao atingir o XP (fora de combate), nível, PV e PM sobem na hora; as escolhas ficam em `pendingChoices` e bloqueiam as escolhas da cena até o jogador decidir: 1 poder entre 3 sorteados (da classe ou gerais, respeitando pré-requisitos) e, no nível 4, +1 num atributo. Um nível por vez. Curva de XP 0/50/150/300/500. `SAVE_VERSION` 3                                                                                                                                                                                                                                                                                                                                                    | Poderes como dados reaproveitam os cálculos existentes; escolhas pendentes no estado mantêm o `step` puro e o save consistente no meio de uma subida de nível                                    |
| 2026-12-06 | Fase 7 concluída. Masmorras geradas por seed em `world/dungeon/`: árvore de salas (6 a 15, mais salas em ND alto), com entrada, chefe na sala mais funda e pelo menos 2 combates, 1 tesouro e 1 evento. Salas com guarda (encontro, armadilha, enigma, chefe, emboscada) viram duas cenas: a guarda e a sala; uma flag `<sala>.livre` libera a passagem. Tudo vira `Scene` comum, então o validador, o `step` e o fuzz valem igual; a masmorra gerada (com as cenas) fica em `GameState.dungeon` e o `step` procura nela primeiro. Temas em dados (`content/dungeons/`: cripta, caverna, covil), eventos em `content/tables/events.ts` (mercador errante, emboscada, santuário, ferido, fonte). Novos no motor de cenas: rótulo de escolha com variações, condições `visited` e `gold`, efeito `if`, `Outcome.dungeon` (gera e entra na próxima masmorra). Aventura "Masmorras aleatórias" escolhida no fim da criação; depois do chefe, sair vitorioso ou descer (ND + 1, até nível + 1). Encontros por orçamento de ND (comum: 0,6 × ND × ½/¾/1; chefe: ND + ¼), atiradores começam longe. Monstros novos de ND ½ a 5 e loot `nd-3` e `nd-alto`. Mapa em árvore na aba "Mapa". `SAVE_VERSION` 4. Simulador `npm run sim:masmorra` | Cenas geradas reaproveitam todo o motor e o validador (1000 seeds nos testes); guardar as cenas no save mantém a jornada estável mesmo se o gerador mudar                                        |
| 2026-12-07 | Fase 8 concluída. Aventura nova `mundo` (padrão): 5 regiões em `content/world/regions.ts` ligadas em linha, cada uma com cidade, masmorras por tema (pool de monstros e chefes próprio), caçadas, monstros de estrada e loja. A cidade é gerada do estado (`world/city.ts`, ids `cidade.<regiao>[.lugar]`), nunca vai para o save: praça, loja (comprar e vender; tesouros pelo preço cheio, o resto pela metade), taverna (quadro com 3 missões, boatos, palheiro grátis até metade dos PV/PM), templo (5 PO por nível) e portão. Missões (`world/quests.ts`): limpar, recuperar, caçar e entregar, até 3 aceitas, recompensa em ouro e XP por ND, entregues na taverna. A masmorra do mundo usa prefixo `m<n>`, sai para a cidade e é apagada (flags e visitas) ao sair. Viagem com evento sorteado (`tables/road.ts`). ND do mundo = nível − 1, dentro da faixa da região. XP até o 20 (25·n·(n−1)), poderes automáticos e escolhíveis até o 20, magias de nível alto, itens mágicos +1 a +3, 33 monstros novos (ND 2–20), temas ruínas e fortaleza. Simuladores `sim:mundo` e `sim:curva`. `SAVE_VERSION` 5 (`world: null` nos saves antigos)                                                                                   | A cidade como cenas geradas reaproveita o motor de cenas e o validador; um degrau abaixo do nível compensa o desgaste de uma masmorra inteira (com ND = nível, guerreiro morria ~28% no nível 3) |
| 2026-12-07 | Fase 9 concluída. Idle em `engine/src/idle/`: política sem memória (`idleDecision`) com três estilos, pausa em cenas `important`, cenas escritas à mão, escolhas de nível, viagem e saídas que encerram a jornada; `runIdle` em lote com modo seguro (volta ao último estado fora de combate se a ação mataria) e trava contra laço (25 repetições). Os ajustes ficam no save (`GameState.idle`, `SAVE_VERSION` 6), assim o progresso offline sabe se o idle estava ligado; ele roda 1 ação a cada 15 s fora, até 8 h, e mostra um resumo. A política de masmorra e as preferências de poder saíram dos simuladores para o engine; o `sim:mundo` agora joga com o próprio idle (opções `--estilo` e `--seguro`). Na tela, o idle grava no máximo a cada 2 s                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Uma política só, testada pelo simulador, para a tela, o offline e o balanceamento; sem memória, o save basta para retomar                                                                        |
| 2026-12-07 | Fase 10 concluída. Dificuldade no `GameState` (`meta/difficulty.ts`): PV ×0,75/1/1,25/1,5 e ataque e dano −1/0/+1/+2 dos inimigos, ouro ×1,5/1/0,75/0,5, viagem tranquila ×2/1/0,5/0,25 e a regra de morte (resgate à beira da morte: sempre, 1 vez, nunca, nunca; perde metade do ouro e a luta acaba como fuga). Legado (`meta/legacy.ts`): pontos por nível (a partir do 2º), chefes (combates com `boss`), inimigos/5, missões, regiões novas e final vitorioso (só com chefe ou nível 5), vezes a dificuldade; loja em `content/legacy.ts` (raças meio-orc e pequenino, classe clérigo, Lendário, bolsa de ouro, poções e cofre de heranças: o melhor item mágico de cada herói fica no cofre). Traços de raça podem dar poderes (`source: 'raca'`). `SAVE_VERSION` 7 (jornadas antigas viram Normal com o resgate já usado) e perfil versão 2 (`loadProfile`). A política do idle não bebe mais de fontes quando ferida                                                                                                                                                                                                                                                                                                       | O legado dá motivo para a próxima jornada e o resgate no Normal suaviza a morte sem tirar o risco; aposentar no 1º turno não rende pontos                                                        |
