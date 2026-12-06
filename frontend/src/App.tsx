import { useRef, useState } from 'react';
import { Rng, createRngState, roll } from '@jornada/engine';
import { LogPanel, type LogEntry } from './components/LogPanel';
import { ChoicePanel } from './components/ChoicePanel';
import { CharacterSheet } from './components/CharacterSheet';

export function App() {
  // Provisório (fase 0): o RNG vive na UI só para o botão de teste.
  // A partir da fase 2 ele fica dentro do GameState e só o engine o usa.
  const [rng] = useState(() => new Rng(createRngState(Date.now())));
  const nextId = useRef(1);
  const [log, setLog] = useState<LogEntry[]>([
    {
      id: 0,
      kind: 'narration',
      text: 'Você está à beira da estrada. A aventura ainda não começou, mas os dados já estão na mesa.',
    },
  ]);

  const rollD20 = () => {
    const { total } = roll('d20', rng);
    const flavor = total === 20 ? ' Crítico!' : total === 1 ? ' Falha crítica!' : '';
    setLog((entries) => [
      ...entries,
      { id: nextId.current++, kind: 'roll', text: `Você rola o d20: ${total}.${flavor}` },
    ]);
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Jornada do Herói</h1>
      </header>
      <main className="app-main">
        <section className="story" aria-label="História">
          <LogPanel entries={log} />
          <ChoicePanel choices={[{ id: 'd20', label: 'Rolar d20' }]} onChoose={rollD20} />
        </section>
        <CharacterSheet />
      </main>
    </div>
  );
}
