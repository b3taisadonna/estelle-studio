import type { CommitInfo, RepoInfo } from '../lib/types';
import { timeAgo } from '../lib/format';
import { Icon } from './Icon';

type Props = {
  repo: RepoInfo;
  commits: CommitInfo[];
  loading: boolean;
};

export function GitPanel({ repo, commits, loading }: Props) {
  return (
    <div className="panel git-panel">
      <div className="panel-head">
        <span className="panel-title">Git</span>
        <span className="tag accent">{repo.defaultBranch}</span>
      </div>

      <div className="git-head">
        <div className="git-repo">{repo.fullName}</div>
        <div className="git-sub">
          <span>{repo.stars.toLocaleString('de-DE')} ★</span>
          <span>{repo.forks.toLocaleString('de-DE')} Forks</span>
          {repo.license && <span>{repo.license}</span>}
        </div>
      </div>

      <div className="panel-subhead">
        <span>Letzte Commits</span>
        <span className="muted">{repo.defaultBranch}</span>
      </div>

      {loading && <p className="empty-hint">Commits werden geladen …</p>}

      <div className="commit-list">
        {commits.map((commit) => (
          <a
            key={commit.sha}
            className="commit"
            href={`${repo.htmlUrl}/commit/${commit.sha}`}
            target="_blank"
            rel="noreferrer noopener"
          >
            <span className="commit-graph">
              <span className="commit-node" />
            </span>
            <span className="commit-body">
              <span className="commit-msg">{commit.message}</span>
              <span className="commit-meta">
                {commit.author} · {timeAgo(commit.date)}
              </span>
              <span className="commit-sha mono">{commit.sha.slice(0, 7)}</span>
            </span>
          </a>
        ))}
      </div>

      {!loading && commits.length === 0 && <p className="empty-hint">Keine Commits gefunden.</p>}

      <a className="git-open" href={repo.htmlUrl} target="_blank" rel="noreferrer noopener">
        <Icon name="external" size={14} /> Repository öffnen
      </a>
    </div>
  );
}
