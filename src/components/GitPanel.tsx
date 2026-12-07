import type { CommitInfo, RepoInfo } from '../lib/types';
import { timeAgo } from '../lib/format';
import { Icon } from './Icon';

type Props = {
  repo: RepoInfo;
  commits: CommitInfo[];
  loading: boolean;
  branches: string[];
  branchesLoading: boolean;
  switching: boolean;
  error: string | null;
  onBranch: (branch: string) => void;
  onRefreshBranches: () => void;
};

export function GitPanel({
  repo,
  commits,
  loading,
  branches,
  branchesLoading,
  switching,
  error,
  onBranch,
  onRefreshBranches,
}: Props) {
  const options = branches.length > 0 ? branches : [repo.defaultBranch];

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

      <div className="branch-row">
        <Icon name="git" size={13} />
        <select
          className="branch-select"
          aria-label="Branch auswählen"
          title="Branch auswählen"
          value={repo.defaultBranch}
          onChange={(event) => onBranch(event.target.value)}
          disabled={switching || branchesLoading}
        >
          {options.map((branch) => (
            <option key={branch} value={branch}>
              {branch}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={`icon-btn small${branchesLoading ? ' spinning' : ''}`}
          onClick={onRefreshBranches}
          disabled={branchesLoading || switching}
          title="Branches neu laden"
        >
          <Icon name="sync" size={13} />
        </button>
      </div>

      {error && <p className="branch-error">{error}</p>}
      {switching && <p className="empty-hint">Branch wird gewechselt …</p>}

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
