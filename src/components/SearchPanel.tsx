import { useMemo, useState } from 'react';
import type { FlatFile } from '../lib/android';

type Props = {
  files: FlatFile[];
  loaded: Map<string, string>;
  onOpen: (path: string) => void;
};

type Hit = {
  path: string;
  line: number;
  text: string;
};

export function SearchPanel({ files, loaded, onOpen }: Props) {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<'content' | 'path'>('content');

  const q = query.trim().toLowerCase();

  const pathHits = useMemo(() => {
    if (!q) return [];
    return files.filter((file) => file.path.toLowerCase().includes(q)).slice(0, 60);
  }, [files, q]);

  const contentHits = useMemo<Hit[]>(() => {
    if (q.length < 2) return [];
    const hits: Hit[] = [];
    for (const [path, text] of loaded) {
      const lines = text.split('\n');
      for (let i = 0; i < lines.length && hits.length < 80; i += 1) {
        const line = lines[i];
        if (line.toLowerCase().includes(q)) {
          hits.push({ path, line: i + 1, text: line.trim().slice(0, 180) });
        }
      }
      if (hits.length >= 80) break;
    }
    return hits;
  }, [loaded, q]);

  return (
    <div className="panel search-panel">
      <div className="panel-head">
        <span className="panel-title">Suche</span>
        <span className="panel-badge">{files.length} Dateien</span>
      </div>
      <div className="filter-row strong">
        <span className="search-glyph">⌕</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Im Projekt suchen"
          spellCheck={false}
          autoFocus
        />
      </div>
      <div className="segmented small">
        <button type="button" className={scope === 'content' ? 'on' : ''} onClick={() => setScope('content')}>
          Inhalt
        </button>
        <button type="button" className={scope === 'path' ? 'on' : ''} onClick={() => setScope('path')}>
          Dateiname
        </button>
      </div>

      {!q && <p className="empty-hint">Mindestens zwei Zeichen eingeben. Die Inhaltssuche läuft über die bereits geladenen Dateien.</p>}

      {q && scope === 'path' && (
        <div className="result-list">
          {pathHits.length === 0 && <p className="empty-hint">Keine Datei gefunden.</p>}
          {pathHits.map((file) => (
            <button type="button" key={file.path} className="result-path" onClick={() => onOpen(file.path)} title={file.path}>
              <span className="result-name">{file.name}</span>
              <span className="result-dir">{file.dir}</span>
            </button>
          ))}
        </div>
      )}

      {q && scope === 'content' && (
        <div className="result-list">
          {contentHits.length === 0 && (
            <p className="empty-hint">
              Keine Treffer in den geladenen Dateien. Öffne weitere Dateien, damit Estelle sie durchsuchen kann.
            </p>
          )}
          {contentHits.map((hit) => (
            <button type="button" key={`${hit.path}:${hit.line}`} className="result-hit" onClick={() => onOpen(hit.path)}>
              <span className="result-dir">
                {hit.path}:{hit.line}
              </span>
              <code>{hit.text}</code>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
