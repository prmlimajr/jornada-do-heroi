import { useEffect, useRef } from 'react';

export type LogKind =
  | 'narration'
  | 'choice'
  | 'success'
  | 'failure'
  | 'danger'
  | 'reward'
  | 'miss'
  | 'combat'
  | 'system';

export interface LogEntry {
  id: number;
  kind: LogKind;
  text: string;
}

export function LogPanel({ entries }: { entries: readonly LogEntry[] }) {
  const box = useRef<HTMLDivElement>(null);

  // Rola só o próprio log até o fim, sem mexer na rolagem da página.
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries.length]);

  return (
    <div className="log" role="log" aria-live="polite" ref={box}>
      {entries.map((entry) => (
        <p key={entry.id} className={`log-entry log-${entry.kind}`}>
          {entry.text}
        </p>
      ))}
    </div>
  );
}
