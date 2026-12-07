import { useMemo, useState } from 'react';
import type { AndroidProject, RepoInfo, TreeNode } from '../lib/types';
import { formatNumber, timeAgo } from '../lib/format';
import { Icon } from './Icon';

const EXT_COLORS: Record<string, string> = {
  kt: '#a97bff',
  kts: '#a97bff',
  java: '#e0a24a',
  xml: '#5aa9e6',
  gradle: '#7fbf7f',
  properties: '#9aa3ad',
  json: '#c9b26a',
  md: '#8b9098',
  png: '#d97fa8',
  jpg: '#d97fa8',
  webp: '#d97fa8',
  toml: '#9aa3ad',
  pro: '#9aa3ad',
};

function glyph(path: string): { label: string; color: string } {
  const name = path.split('/').pop() ?? path;
  const ext = name.includes('.') ? name.split('.').pop()!.toLowerCase() : '';
  if (name === 'AndroidManifest.xml') return { label: 'M', color: '#5ad0a0' };
  if (ext === 'xml') return { label: '<>', color: EXT_COLORS.xml };
  if (ext === 'kt') return { label: 'K', color: EXT_COLORS.kt };
  if (ext === 'java') return { label: 'J', color: EXT_COLORS.java };
  if (ext === 'gradle' || ext === 'kts') return { label: 'G', color: EXT_COLORS.gradle };
  if (ext === 'png' || ext === 'jpg' || ext === 'webp') return { label: '▣', color: EXT_COLORS.png };
  return { label: '·', color: EXT_COLORS[ext] ?? '#8b9098' };
}

type RowProps = {
  node: TreeNode;
  depth: number;
  expanded: Set<string>;
  activeFile: string | null;
  dirty: Set<string>;
  onToggle: (path: string) => void;
  onOpen: (path: string) => void;
};

function Row({ node, depth, expanded, activeFile, dirty, onToggle, onOpen }: RowProps) {
  const isOpen = expanded.has(node.path);
  const padding = { paddingLeft: `${8 + depth * 13}px` };

  if (node.type === 'dir') {
    return (
      <div>
        <button type="button" className="tree-row dir" style={padding} onClick={() => onToggle(node.path)}>
          <span className={`chev${isOpen ? ' open' : ''}`}>
            <Icon name="chevron" size={12} />
          </span>
          <Icon name="folder" size={14} />
          <span className="tree-name">{node.name}</span>
        </button>
        {isOpen && node.children?.map((child) => (
          <Row
            key={child.path}
            node={child}
            depth={depth + 1}
            expanded={expanded}
            activeFile={activeFile}
            dirty={dirty}
            onToggle={onToggle}
            onOpen={onOpen}
          />
        ))}
      </div>
    );
  }

  const g = glyph(node.path);
  return (
    <button
      type="button"
      className={`tree-row file${activeFile === node.path ? ' active' : ''}`}
      style={padding}
      onClick={() => onOpen(node.path)}
      title={node.path}
    >
      <span className="file-glyph" style={{ color: g.color }}>
        {g.label}
      </span>
      <span className="tree-name">{node.name}</span>
      {dirty.has(node.path) && <span className="dirty-dot" title="Lokale Änderung" />}
    </button>
  );
}

type Props = {
  repo: RepoInfo;
  project: AndroidProject;
  tree: TreeNode[];
  activeFile: string | null;
  dirty: Set<string>;
  syncing: boolean;
  truncated: boolean;
  onOpen: (path: string) => void;
  onRefresh: () => void;
};

export function ProjectPanel({ repo, project, tree, activeFile, dirty, syncing, truncated, onOpen, onRefresh }: Props) {
  const [filter, setFilter] = useState('');
  const [filterClosed, setFilterClosed] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    for (const node of tree) {
      if (node.type === 'dir' && ['app', 'gradle', 'buildSrc', 'core', 'feature'].includes(node.name)) initial.add(node.path);
    }
    if (project.manifestPath) {
      const parts = project.manifestPath.split('/');
      for (let i = 1; i < parts.length; i += 1) initial.add(parts.slice(0, i).join('/'));
    }
    const first = tree[0];
    if (first && first.type === 'dir') initial.add(first.path);
    return initial;
  });

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return tree;
    const keep = (node: TreeNode): TreeNode | null => {
      if (node.type === 'file') return node.name.toLowerCase().includes(q) || node.path.toLowerCase().includes(q) ? node : null;
      const children = (node.children ?? []).map(keep).filter((n): n is TreeNode => n !== null);
      if (children.length || node.name.toLowerCase().includes(q)) return { ...node, children };
      return null;
    };
    return tree.map(keep).filter((n): n is TreeNode => n !== null);
  }, [tree, filter]);

  const toggle = (path: string) => {
    if (filter) {
      // Beim Filtern sind alle Treffer-Ordner offen; Schließen wird separat gemerkt.
      setFilterClosed((prev) => {
        const next = new Set(prev);
        if (next.has(path)) next.delete(path);
        else next.add(path);
        return next;
      });
      return;
    }
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const filteredExpanded = useMemo(
    () => (filter ? new Set(collectDirs(filtered).filter((path) => !filterClosed.has(path))) : expanded),
    [filter, filtered, filterClosed, expanded],
  );

  return (
    <div className="panel project-panel">
      <div className="panel-head">
        <span className="panel-title">Projekt</span>
        <button type="button" className={`icon-btn small${syncing ? ' spinning' : ''}`} onClick={onRefresh} title="Neu synchronisieren">
          <Icon name="sync" size={14} />
        </button>
      </div>

      <div className="project-meta">
        <div className="project-app">
          <span className="app-avatar">{project.label.slice(0, 1).toUpperCase()}</span>
          <div>
            <strong>{project.label}</strong>
            <span className="mono small">{project.applicationId}</span>
          </div>
        </div>
        <div className="meta-tags">
          <span className="tag">Android</span>
          <span className="tag">API {project.compileSdk}</span>
          {project.usesCompose && <span className="tag accent">Compose</span>}
          {project.usesNdk && <span className="tag">NDK</span>}
        </div>
        <div className="project-facts">
          <span>{formatNumber(project.fileCount)} Dateien</span>
          <span>·</span>
          <span>{project.modules.length} Modul(e)</span>
          <span>·</span>
          <span>Gradle {project.gradleVersion}</span>
        </div>
        <a className="repo-line" href={repo.htmlUrl} target="_blank" rel="noreferrer noopener">
          <Icon name="git" size={13} /> {repo.fullName}
          <span className="muted">· {timeAgo(repo.pushedAt)}</span>
        </a>
      </div>

      <div className="filter-row">
        <Icon name="search" size={13} />
        <input
          value={filter}
          onChange={(event) => {
            setFilter(event.target.value);
            setFilterClosed(new Set());
          }}
          placeholder="Dateien filtern"
          spellCheck={false}
        />
        {filter && (
          <button type="button" className="icon-btn tiny" onClick={() => setFilter('')} title="Filter löschen">
            <Icon name="close" size={12} />
          </button>
        )}
      </div>

      <div className="tree">
        {filtered.length === 0 && <p className="empty-hint">Keine Datei passt zum Filter.</p>}
        {filtered.map((node) => (
          <Row
            key={node.path}
            node={node}
            depth={0}
            expanded={filteredExpanded}
            activeFile={activeFile}
            dirty={dirty}
            onToggle={toggle}
            onOpen={onOpen}
          />
        ))}
        {truncated && <p className="empty-hint">Der Baum wurde von GitHub gekürzt (sehr großes Repository).</p>}
      </div>

      <div className="panel-foot">
        <span>{project.kotlinFiles.length} Kotlin</span>
        <span>{project.javaFiles.length} Java</span>
        <span>{repo.private ? 'privat' : 'öffentlich'}</span>
      </div>
    </div>
  );
}

function collectDirs(nodes: TreeNode[]): string[] {
  const out: string[] = [];
  const walk = (list: TreeNode[]) => {
    for (const node of list) {
      if (node.type === 'dir') {
        out.push(node.path);
        if (node.children) walk(node.children);
      }
    }
  };
  walk(nodes);
  return out;
}
