/** Ficha do personagem. Placeholder até a fase 1 (criação de personagem). */
export function CharacterSheet() {
  return (
    <aside className="sheet" aria-label="Ficha do personagem">
      <h2>Ficha</h2>
      <p className="muted">Nenhum herói criado ainda.</p>
      <dl className="stats">
        <dt>PV</dt>
        <dd>—</dd>
        <dt>PM</dt>
        <dd>—</dd>
        <dt>Defesa</dt>
        <dd>—</dd>
      </dl>
    </aside>
  );
}
