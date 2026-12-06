import { NAME_MAX_LENGTH } from '@jornada/engine';
import type { StepProps } from './CharacterCreation';

export function NameStep({ draft, onChange, onSubmit }: StepProps & { onSubmit: () => void }) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <h2>Quem parte em jornada?</h2>
      <p className="muted">Todo herói começa com um nome. As lendas cuidam do resto.</p>
      <label className="field">
        Nome do herói
        <input
          type="text"
          value={draft.name}
          maxLength={NAME_MAX_LENGTH}
          autoFocus
          onChange={(event) => onChange({ ...draft, name: event.target.value })}
        />
      </label>
    </form>
  );
}
