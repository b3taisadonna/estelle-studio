import type { AndroidProject, BuildArtifact, ReleaseInfo, RepoInfo } from '../lib/types';
import { workflowYaml } from '../lib/build';
import { downloadText, formatBytes, formatNumber, timeAgo } from '../lib/format';
import { Icon } from './Icon';

type Props = {
  project: AndroidProject | null;
  repo: RepoInfo | null;
  artifact: BuildArtifact | null;
  releases: ReleaseInfo[];
  onBuild: () => void;
  onInstall: () => void;
  onOpenDevice: () => void;
};

export function ApkPanel({ project, repo, artifact, releases, onBuild, onInstall, onOpenDevice }: Props) {
  const workflow = project && repo ? workflowYaml(project, repo.defaultBranch) : '';
  const withApk = releases.filter((release) => release.apks.length > 0);

  function copyWorkflow() {
    if (!workflow) return;
    void navigator.clipboard?.writeText(workflow);
  }

  return (
    <div className="tool-surface apk-panel">
      <div className="surface-head">
        <div>
          <h2>APK-Analyzer</h2>
          <p>Artefakt, Aufbau, Release-Downloads und echter CI-Build.</p>
        </div>
        <div className="device-actions">
          <button type="button" className="btn" onClick={onBuild} disabled={!project}>
            <Icon name="build" size={14} /> Debug bauen
          </button>
          <button type="button" className="btn primary" onClick={onInstall} disabled={!artifact}>
            <Icon name="apk" size={14} /> Installieren
          </button>
        </div>
      </div>

      {!project ? (
        <p className="empty-hint">Importiere ein Projekt, um APKs zu analysieren.</p>
      ) : (
        <div className="apk-grid">
          <section className="apk-card span-2">
            <header>
              <h3>Artefakt</h3>
              {artifact ? (
                <span className="tag accent">assemble{artifact.variant === 'debug' ? 'Debug' : 'Release'}</span>
              ) : (
                <span className="tag">noch nicht gebaut</span>
              )}
            </header>
            {artifact ? (
              <>
                <div className="apk-file-head">
                  <span className="apk-file-icon">
                    <Icon name="apk" size={20} />
                  </span>
                  <div>
                    <strong className="mono">{artifact.path.split('/').pop()}</strong>
                    <span className="muted small">{artifact.path}</span>
                  </div>
                  <span className="apk-size">{formatBytes(artifact.size)}</span>
                </div>

                <div className="apk-bars">
                  {artifact.files.map((file) => (
                    <div className="apk-bar-row" key={file.name}>
                      <span className="apk-bar-name mono">{file.name}</span>
                      <div className="apk-bar-track">
                        <div className="apk-bar-fill" style={{ width: `${Math.max(2, file.share * 100)}%` }} />
                      </div>
                      <span className="apk-bar-value">{formatBytes(file.bytes)}</span>
                      <span className="apk-bar-share">{Math.round(file.share * 100)}%</span>
                    </div>
                  ))}
                </div>

                <dl className="apk-meta">
                  <div>
                    <dt>Paket</dt>
                    <dd className="mono">{project.applicationId}</dd>
                  </div>
                  <div>
                    <dt>Version</dt>
                    <dd>
                      {project.versionName} ({project.versionCode})
                    </dd>
                  </div>
                  <div>
                    <dt>min / target SDK</dt>
                    <dd>
                      {artifact.minSdk} / {artifact.targetSdk}
                    </dd>
                  </div>
                  <div>
                    <dt>Signatur</dt>
                    <dd>{artifact.signedWith}</dd>
                  </div>
                  <div>
                    <dt>SHA-1</dt>
                    <dd className="mono ellipsis">{artifact.sha1}</dd>
                  </div>
                  <div>
                    <dt>Erstellt</dt>
                    <dd>{new Date(artifact.builtAt).toLocaleTimeString('de-DE')}</dd>
                  </div>
                </dl>

                <div className="apk-actions">
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() =>
                      downloadText(
                        `${artifact.module}-${artifact.variant}-report.json`,
                        JSON.stringify({ ...artifact, package: project.applicationId }, null, 2),
                        'application/json',
                      )
                    }
                  >
                    <Icon name="download" size={13} /> Analysebericht
                  </button>
                  <button type="button" className="mini-btn" onClick={onOpenDevice}>
                    <Icon name="device" size={13} /> Gerät anzeigen
                  </button>
                </div>
              </>
            ) : (
              <div className="apk-empty">
                <p>Für dieses Projekt wurde in dieser Sitzung noch kein APK erzeugt.</p>
                <button type="button" className="btn primary" onClick={onBuild}>
                  <Icon name="build" size={14} /> assemble{project.variants[0] === 'debug' ? 'Debug' : 'Debug'} starten
                </button>
              </div>
            )}
          </section>

          <section className="apk-card">
            <header>
              <h3>APK-Inhalt</h3>
              <span className="muted small">{artifact ? `${artifact.files.length} Einträge` : '—'}</span>
            </header>
            <table className="apk-table">
              <tbody>
                <tr>
                  <td>classes.dex</td>
                  <td>Bytecode aller Kotlin- und Java-Klassen</td>
                </tr>
                <tr>
                  <td>res/</td>
                  <td>Layouts, Drawables, Strings</td>
                </tr>
                <tr>
                  <td>resources.arsc</td>
                  <td>Kompilierte Ressourcentabelle</td>
                </tr>
                <tr>
                  <td>AndroidManifest.xml</td>
                  <td>Binäres Manifest (aapt2)</td>
                </tr>
                <tr>
                  <td>META-INF/</td>
                  <td>Signaturen (v2/v3), Zipalign</td>
                </tr>
                <tr>
                  <td>lib/</td>
                  <td>Native Bibliotheken je ABI</td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="apk-card span-2">
            <header>
              <h3>Release-APKs aus GitHub</h3>
              <span className="muted small">{repo?.fullName}</span>
            </header>
            {withApk.length === 0 ? (
              <p className="empty-hint">
                Dieses Repository veröffentlicht keine APK-Dateien in seinen Releases. Über den CI-Workflow unten
                lassen sich echte APKs bauen.
              </p>
            ) : (
              <div className="release-list">
                {withApk.map((release) => (
                  <div className="release" key={release.tag}>
                    <div className="release-head">
                      <div>
                        <strong>{release.name}</strong>
                        <span className="muted small">
                          {release.tag} · {timeAgo(release.publishedAt)}
                          {release.prerelease ? ' · Pre-Release' : ''}
                        </span>
                      </div>
                      <a className="mini-btn" href={release.htmlUrl} target="_blank" rel="noreferrer noopener">
                        <Icon name="external" size={12} /> Release
                      </a>
                    </div>
                    {release.apks.map((asset) => (
                      <a className="release-asset" key={asset.name} href={asset.url} target="_blank" rel="noreferrer noopener">
                        <span className="asset-icon">
                          <Icon name="apk" size={15} />
                        </span>
                        <span className="asset-name mono">{asset.name}</span>
                        <span className="muted small">{formatBytes(asset.size)}</span>
                        <span className="muted small">{formatNumber(asset.downloads)} Downloads</span>
                        <Icon name="download" size={14} />
                      </a>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="apk-card span-2">
            <header>
              <h3>Echte APK-Builds per GitHub Actions</h3>
              <div className="apk-actions">
                <button type="button" className="mini-btn" onClick={copyWorkflow}>
                  Kopieren
                </button>
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() => downloadText('android.yml', workflow, 'text/yaml')}
                >
                  <Icon name="download" size={13} /> android.yml
                </button>
              </div>
            </header>
            <p className="apk-note">
              Dieser Workflow baut im Repository tatsächlich eine Debug-APK mit dem Android SDK von GitHub. Datei
              unter <code>.github/workflows/android.yml</code> ablegen, pushen — nach dem Lauf liegt die APK als
              Artifact bereit.
            </p>
            <pre className="yaml-preview">{workflow}</pre>
          </section>
        </div>
      )}
    </div>
  );
}
