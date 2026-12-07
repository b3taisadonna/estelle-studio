import { useState } from 'react';
import type { AndroidProject, LogLine } from '../lib/types';
import { DEVICE_PROFILES } from '../lib/sdk';
import { Icon } from './Icon';

type DeviceState = 'off' | 'booting' | 'running';

type Props = {
  project: AndroidProject | null;
  state: DeviceState;
  logs: LogLine[];
  onStart: () => void;
  onStop: () => void;
  onOpenLogcat: () => void;
};

export function DevicePanel({ project, state, logs, onStart, onStop, onOpenLogcat }: Props) {
  const [profileIndex, setProfileIndex] = useState(0);
  const profile = DEVICE_PROFILES[profileIndex];
  const appName = project?.label ?? 'Demo-App';
  const pkg = project?.applicationId ?? 'com.example.demo';

  return (
    <div className="tool-surface device-panel">
      <div className="surface-head">
        <div>
          <h2>Device-Manager</h2>
          <p>Virtuelle Geräte starten, drehen und direkt mit Logcat verbinden.</p>
        </div>
        <div className="device-actions">
          <select
            className="select"
            value={profileIndex}
            onChange={(event) => setProfileIndex(Number(event.target.value))}
            aria-label="Gerät auswählen"
          >
            {DEVICE_PROFILES.map((device, index) => (
              <option key={device.id} value={index}>
                {device.name} · API {device.api}
              </option>
            ))}
          </select>
          {state === 'off' ? (
            <button type="button" className="btn primary" onClick={onStart}>
              <Icon name="run" size={13} /> Starten
            </button>
          ) : (
            <button type="button" className="btn danger-ghost" onClick={onStop}>
              <Icon name="stop" size={12} /> Stoppen
            </button>
          )}
        </div>
      </div>

      <div className="device-layout">
        <div className={`device-stage form-${profile.form}`}>
          <div className={`device-frame form-${profile.form} state-${state}`}>
            {profile.form === 'wear' && <div className="wear-crown" />}
            <div className="device-screen">
              {state === 'off' && (
                <div className="screen-off">
                  <Icon name="device" size={26} />
                  <span>Gerät aus</span>
                </div>
              )}
              {state === 'booting' && (
                <div className="screen-boot">
                  <div className="boot-logo">E</div>
                  <div className="boot-track">
                    <div className="boot-bar" />
                  </div>
                  <span className="boot-text">Android wird gestartet …</span>
                </div>
              )}
              {state === 'running' && profile.form === 'phone' && <PhoneScreen appName={appName} pkg={pkg} />}
              {state === 'running' && profile.form === 'tablet' && <TabletScreen appName={appName} pkg={pkg} />}
              {state === 'running' && profile.form === 'wear' && <WearScreen appName={appName} />}
              {state === 'running' && profile.form === 'tv' && <TvScreen appName={appName} />}
            </div>
            {profile.form === 'phone' && state !== 'off' && <div className="device-notch" />}
          </div>
          <div className="device-hint">
            {state === 'off'
              ? 'Gerät starten, um die App zu installieren.'
              : state === 'booting'
                ? 'Bootvorgang läuft …'
                : `${appName} läuft auf ${profile.name}`}
          </div>
        </div>

        <div className="device-info">
          <div className="device-specs">
            <h3>AVD-Konfiguration</h3>
            <dl>
              <div>
                <dt>Gerät</dt>
                <dd>{profile.name}</dd>
              </div>
              <div>
                <dt>System</dt>
                <dd>Android {profile.api}</dd>
              </div>
              <div>
                <dt>Auflösung</dt>
                <dd>{profile.resolution}</dd>
              </div>
              <div>
                <dt>Dichte</dt>
                <dd>{profile.density}</dd>
              </div>
              <div>
                <dt>RAM</dt>
                <dd>{profile.ram}</dd>
              </div>
              <div>
                <dt>ABI</dt>
                <dd>{profile.abi}</dd>
              </div>
              <div>
                <dt>Paket</dt>
                <dd className="mono ellipsis">{pkg}</dd>
              </div>
            </dl>
          </div>

          <div className="device-log">
            <div className="device-log-head">
              <span>ADB / logcat</span>
              <button type="button" className="mini-btn" onClick={onOpenLogcat}>
                Logcat öffnen
              </button>
            </div>
            <div className="device-log-body">
              {logs.slice(-8).map((line) => (
                <div key={line.id} className={`device-log-line level-${line.level.toLowerCase()}`}>
                  <span>{line.tag}</span>
                  <span>{line.message}</span>
                </div>
              ))}
              {logs.length === 0 && <p className="empty-hint">Noch keine Gerätemeldungen.</p>}
            </div>
          </div>

          <div className="adb-box">
            <code>adb install -r {project?.appModule ?? 'app'}/build/outputs/apk/debug/{project?.appModule ?? 'app'}-debug.apk</code>
            <code>adb shell am start -n {pkg}/{pkg}.MainActivity</code>
          </div>
        </div>
      </div>
    </div>
  );
}

function PhoneScreen({ appName, pkg }: { appName: string; pkg: string }) {
  return (
    <div className="android-app">
      <div className="android-status">
        <span>9:41</span>
        <span className="status-icons">
          <i className="sig" />
          <i className="wifi" />
          <i className="batt" />
        </span>
      </div>
      <div className="android-appbar">
        <span className="material-mark" />
        <div>
          <strong>{appName}</strong>
          <span>{pkg}</span>
        </div>
        <span className="appbar-dots">⋮</span>
      </div>
      <div className="android-body">
        <div className="android-search">
          <span className="search-dot" />
          Suchen
        </div>
        {['Übersicht', 'Katalog', 'Favoriten'].map((title, index) => (
          <div className="android-card" key={title}>
            <span className={`card-thumb t${index}`} />
            <div className="card-lines">
              <strong>{title}</strong>
              <span />
              <span className="short" />
            </div>
          </div>
        ))}
        <div className="android-fab">+</div>
      </div>
      <div className="android-nav">
        <i />
        <i className="round" />
        <i />
      </div>
    </div>
  );
}

function TabletScreen({ appName, pkg }: { appName: string; pkg: string }) {
  return (
    <div className="android-app tablet">
      <div className="android-status">
        <span>9:41</span>
        <span className="status-icons">
          <i className="wifi" />
          <i className="batt" />
        </span>
      </div>
      <div className="android-appbar">
        <span className="material-mark" />
        <div>
          <strong>{appName}</strong>
          <span>{pkg}</span>
        </div>
        <span className="appbar-dots">⋮</span>
      </div>
      <div className="tablet-split">
        <div className="tablet-list">
          {['Übersicht', 'Katalog', 'Favoriten', 'Einstellungen'].map((item) => (
            <div className="tablet-row" key={item}>
              <span className="row-dot" />
              {item}
            </div>
          ))}
        </div>
        <div className="tablet-detail">
          <span className="detail-block" />
          <span className="detail-line" />
          <span className="detail-line short" />
          <span className="detail-line" />
        </div>
      </div>
    </div>
  );
}

function WearScreen({ appName }: { appName: string }) {
  return (
    <div className="wear">
      <div className="wear-time">9:41</div>
      <div className="wear-ring">
        <span>8.240</span>
        <small>Schritte</small>
      </div>
      <div className="wear-app">{appName}</div>
      <div className="wear-hint">↻</div>
    </div>
  );
}

function TvScreen({ appName }: { appName: string }) {
  return (
    <div className="tv">
      <div className="tv-head">
        <strong>{appName}</strong>
        <span>9:41</span>
      </div>
      <div className="tv-rows">
        {['Für dich', 'Weiterschauen', 'Beliebt', 'Apps'].map((row) => (
          <div key={row} className="tv-row">
            <span>{row}</span>
            <div className="tv-tiles">
              <i />
              <i />
              <i />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
