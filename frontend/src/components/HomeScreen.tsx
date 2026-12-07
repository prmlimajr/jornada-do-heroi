import { useRef } from 'react';
import {
  DIFFICULTIES,
  LEGACY_UPGRADES,
  adventureTitle,
  getAdventure,
  getClass,
  getItem,
  getRace,
  isDifficulty,
  itemLabel,
  legacyAvailable,
  maxHp,
  nextUpgradeCost,
  upgradeTier,
} from '@jornada/engine';
import type { Profile, RunSummary } from '@jornada/engine';
import { useGameStore } from '../state/gameStore';
import type { RunListing } from '../storage/types';

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const formatDate = (iso: string) => (iso ? dateFormat.format(new Date(iso)) : '—');

function RunCard({ run }: { run: RunListing }) {
  const continueRun = useGameStore((s) => s.continueRun);
  const deleteRun = useGameStore((s) => s.deleteRun);
  const remove = (name: string) => {
    if (window.confirm(`Apagar a jornada de ${name}? Isso não pode ser desfeito.`)) {
      void deleteRun(run.id);
    }
  };

  if (!run.record) {
    return (
      <li className="run-card broken">
        <div>
          <strong>Jornada danificada</strong>
          <p className="muted">{run.error}</p>
        </div>
        <div className="run-actions">
          {run.hasSnapshots && (
            <button type="button" className="btn" onClick={() => void continueRun(run.id)}>
              Restaurar autosave
            </button>
          )}
          <button type="button" className="btn" onClick={() => remove('herói desconhecido')}>
            Apagar
          </button>
        </div>
      </li>
    );
  }

  const { state, updatedAt } = run.record;
  const hero = state.character;
  return (
    <li className="run-card">
      <div>
        <strong>{hero.name}</strong>
        <p className="muted">
          {getRace(hero.raceId)?.name} · {getClass(hero.classId)?.name} · nível {hero.level}
        </p>
        <p className="run-meta">
          {adventureTitle(state)} · PV {hero.hp}/{maxHp(hero)}
          {state.combat && ' · em combate!'} · salvo em {formatDate(updatedAt)}
        </p>
      </div>
      <div className="run-actions">
        <button type="button" className="btn btn-primary" onClick={() => void continueRun(run.id)}>
          Continuar
        </button>
        <button type="button" className="btn" onClick={() => remove(hero.name)}>
          Apagar
        </button>
      </div>
    </li>
  );
}

function HallOfHeroes({ history }: { history: RunSummary[] }) {
  if (history.length === 0) {
    return (
      <p className="muted">Nenhuma jornada terminou ainda. As lendas começam em algum lugar.</p>
    );
  }
  return (
    <table className="hall">
      <thead>
        <tr>
          <th>Herói</th>
          <th>Aventura</th>
          <th>Desfecho</th>
          <th>XP</th>
          <th>Legado</th>
          <th>Data</th>
        </tr>
      </thead>
      <tbody>
        {history.map((h) => (
          <tr key={h.id} className={h.status === 'dead' ? 'dead' : 'victory'}>
            <td>
              <strong>{h.heroName}</strong>
              <br />
              <span className="muted">
                {getRace(h.raceId)?.name ?? h.raceId} · {getClass(h.classId)?.name ?? h.classId} ·
                nível {h.level}
              </span>
            </td>
            <td>
              {getAdventure(h.adventureId)?.name ?? h.adventureId}
              {h.difficulty && isDifficulty(h.difficulty) && (
                <>
                  <br />
                  <span className="muted">{DIFFICULTIES[h.difficulty].label}</span>
                </>
              )}
            </td>
            <td>
              {h.status === 'dead'
                ? `Morreu${h.deathCause ? `: ${h.deathCause}` : ''}`
                : h.result === 'victory'
                  ? 'Vitória'
                  : 'Retirada'}
            </td>
            <td>{h.xp}</td>
            <td>{h.legacyPoints ?? '—'}</td>
            <td>{formatDate(h.endedAt)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function LegacyPanel({ profile }: { profile: Profile | null }) {
  const buy = useGameStore((s) => s.buyLegacy);
  const points = profile ? legacyAvailable(profile) : 0;
  return (
    <section className="home-section" aria-label="Legado">
      <div className="home-title">
        <h2>Legado</h2>
        <p className="legacy-points">
          <strong>{points}</strong> ponto(s) de legado
        </p>
      </div>
      <p className="muted">
        Todo herói que termina a jornada, vivo ou morto, deixa pontos de legado: pelo nível, pelos
        chefes vencidos, pelas missões e regiões. Eles ficam para os próximos.
      </p>
      <ul className="legacy-list">
        {LEGACY_UPGRADES.map((u) => {
          const tier = profile ? upgradeTier(profile, u.id) : 0;
          const cost = profile ? nextUpgradeCost(profile, u.id) : (u.costs[0] ?? null);
          const done = cost === null;
          const levels = u.costs.length > 1 ? ` (${tier}/${u.costs.length})` : '';
          return (
            <li key={u.id} className={`legacy-item${tier > 0 ? ' owned' : ''}`}>
              <div>
                <strong>
                  {u.name}
                  {levels}
                </strong>
                <p className="muted">{u.description}</p>
              </div>
              {done ? (
                <span className="legacy-done">{u.costs.length > 1 ? 'Completo' : 'Liberado'}</span>
              ) : (
                <button
                  type="button"
                  className="btn"
                  disabled={points < cost}
                  onClick={() => void buy(u.id)}
                >
                  {tier > 0 ? 'Melhorar' : 'Liberar'} ({cost})
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {profile && profile.heirlooms.length > 0 && (
        <p className="muted">
          No cofre:{' '}
          {profile.heirlooms
            .map((h) => {
              const item = getItem(h.itemId);
              return `${item ? itemLabel(item) : h.itemId} (de ${h.heroName})`;
            })
            .join(', ')}
          .
        </p>
      )}
    </section>
  );
}

function BackupPanel() {
  const exportBackup = useGameStore((s) => s.exportBackup);
  const importBackup = useGameStore((s) => s.importBackup);
  const persistent = useGameStore((s) => s.persistent);
  const fileInput = useRef<HTMLInputElement>(null);

  const download = async () => {
    const backup = await exportBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jornada-do-heroi-${backup.exportedAt.slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    await importBackup(await file.text());
    if (fileInput.current) fileInput.current.value = '';
  };

  return (
    <section className="home-section">
      <h2>Backup</h2>
      <p className="muted">
        Os saves ficam só neste navegador.{' '}
        {persistent
          ? 'O armazenamento persistente está ativo.'
          : 'O navegador pode apagá-los se faltar espaço, ou se você limpar os dados do site.'}{' '}
        Exporte um backup de vez em quando; é também assim que se leva o jogo para outro computador.
      </p>
      <div className="backup-actions">
        <button type="button" className="btn" onClick={() => void download()}>
          Exportar tudo
        </button>
        <label className="btn file-btn">
          Importar backup
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void upload(e.target.files?.[0])}
          />
        </label>
      </div>
    </section>
  );
}

export function HomeScreen() {
  const runs = useGameStore((s) => s.runs);
  const history = useGameStore((s) => s.history);
  const profile = useGameStore((s) => s.profile);
  const newRun = useGameStore((s) => s.newRun);

  return (
    <div className="home">
      <section className="home-section">
        <div className="home-title">
          <h2>Jornadas em andamento</h2>
          <button type="button" className="btn btn-primary" onClick={newRun} autoFocus>
            Nova jornada
          </button>
        </div>
        {runs.length === 0 ? (
          <p className="muted">Nenhum herói na estrada. Crie um para começar.</p>
        ) : (
          <ul className="run-list">
            {runs.map((run) => (
              <RunCard key={run.id} run={run} />
            ))}
          </ul>
        )}
      </section>

      <section className="home-section">
        <h2>Salão dos Heróis</h2>
        {profile && (
          <p className="totals">
            {profile.totals.runsStarted} jornada(s) iniciada(s) · {profile.totals.victories}{' '}
            vitória(s) · {profile.totals.deaths} morte(s)
          </p>
        )}
        <HallOfHeroes history={history} />
      </section>

      <LegacyPanel profile={profile} />

      <BackupPanel />
    </div>
  );
}
