import { useEffect, useRef } from 'react';

export interface LogEntry {
  id: number;
  kind: 'narration' | 'roll' | 'system';
  text: string;
}

export function LogPanel({ entries }: { entries: readonly LogEntry[] }) {
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView?.({ block: 'end' });
  }, [entries.length]);

  return (
    <div className="log" role="log" aria-live="polite">
      {entries.map((entry) => (
        <p key={entry.id} className={`log-entry log-${entry.kind}`}>
          {entry.text}
        </p>
      ))}
      <div ref={end} />
    </div>
  );
}
