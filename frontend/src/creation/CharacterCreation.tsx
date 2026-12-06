import { useState } from 'react';
import { validateDraft, type CharacterDraft, type DraftStep } from '@jornada/engine';
import { NameStep } from './NameStep';
import { RaceStep } from './RaceStep';
import { ClassStep } from './ClassStep';
import { AttributesStep } from './AttributesStep';
import { SkillsStep } from './SkillsStep';
import { SummaryStep } from './SummaryStep';

type Step = DraftStep | 'summary';

const STEPS: { id: Step; label: string }[] = [
  { id: 'name', label: 'Nome' },
  { id: 'race', label: 'Raça' },
  { id: 'class', label: 'Classe' },
  { id: 'attributes', label: 'Atributos' },
  { id: 'skills', label: 'Perícias' },
  { id: 'summary', label: 'Resumo' },
];

export interface StepProps {
  draft: CharacterDraft;
  onChange: (draft: CharacterDraft) => void;
}

interface Props extends StepProps {
  onCreate: () => void;
  onCancel: () => void;
}

export function CharacterCreation({ draft, onChange, onCreate, onCancel }: Props) {
  const [index, setIndex] = useState(0);
  const step = STEPS[index]!;
  const errors = validateDraft(draft);
  const stepErrors = step.id === 'summary' ? [] : (errors[step.id] ?? []);
  const isLast = index === STEPS.length - 1;
  const canAdvance = stepErrors.length === 0;

  const next = () => {
    if (!canAdvance) return;
    if (isLast) onCreate();
    else setIndex(index + 1);
  };

  return (
    <div className="wizard">
      <ol className="wizard-steps" aria-label="Etapas da criação">
        {STEPS.map((s, i) => (
          <li key={s.id} className={i === index ? 'current' : i < index ? 'done' : ''}>
            {s.label}
          </li>
        ))}
      </ol>

      <div className="wizard-body">
        {step.id === 'name' && <NameStep draft={draft} onChange={onChange} onSubmit={next} />}
        {step.id === 'race' && <RaceStep draft={draft} onChange={onChange} />}
        {step.id === 'class' && <ClassStep draft={draft} onChange={onChange} />}
        {step.id === 'attributes' && <AttributesStep draft={draft} onChange={onChange} />}
        {step.id === 'skills' && <SkillsStep draft={draft} onChange={onChange} />}
        {step.id === 'summary' && <SummaryStep draft={draft} errors={errors} />}
      </div>

      {stepErrors.length > 0 && (
        <ul className="hints" aria-live="polite">
          {stepErrors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}

      <div className="wizard-nav">
        <button
          type="button"
          className="btn"
          onClick={() => (index === 0 ? onCancel() : setIndex(index - 1))}
        >
          {index === 0 ? 'Cancelar' : 'Voltar'}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={next}
          disabled={!canAdvance || (isLast && Object.keys(errors).length > 0)}
        >
          {isLast ? 'Começar a jornada' : 'Próximo'}
        </button>
      </div>
    </div>
  );
}
