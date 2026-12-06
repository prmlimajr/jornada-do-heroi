import { useEffect } from 'react';

export interface ChoiceOption {
  id: string;
  label: string;
  disabled?: boolean;
}

interface Props {
  choices: readonly ChoiceOption[];
  onChoose: (id: string) => void;
}

/** Lista de escolhas. As teclas 1–9 escolhem a opção correspondente. */
export function ChoicePanel({ choices, onChoose }: Props) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }
      const index = Number(event.key) - 1;
      const choice = choices[index];
      if (choice && !choice.disabled) onChoose(choice.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choices, onChoose]);

  return (
    <ol className="choices">
      {choices.map((choice, i) => (
        <li key={choice.id}>
          <button type="button" disabled={choice.disabled} onClick={() => onChoose(choice.id)}>
            <span className="choice-key">{i + 1}</span> {choice.label}
          </button>
        </li>
      ))}
    </ol>
  );
}
