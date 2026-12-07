import { useEffect } from 'react';

export interface ChoiceOption {
  id: string;
  label: string;
  /** Detalhe mostrado ao lado, ex.: "Atletismo +6, CD 15". */
  detail?: string;
  disabled?: boolean;
}

interface Props {
  choices: readonly ChoiceOption[];
  onChoose: (id: string) => void;
}

/** Lista de escolhas. As teclas 1–9 e 0 (10ª) escolhem a opção correspondente. */
export function ChoicePanel({ choices, onChoose }: Props) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (!/^[0-9]$/.test(event.key)) return;
      const index = event.key === '0' ? 9 : Number(event.key) - 1;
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
            <span className="choice-key">{i < 9 ? i + 1 : i === 9 ? 0 : ''}</span> {choice.label}
            {choice.detail && <span className="choice-detail">{choice.detail}</span>}
          </button>
        </li>
      ))}
    </ol>
  );
}
