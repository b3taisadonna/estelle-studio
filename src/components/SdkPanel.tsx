import { useEffect, useMemo, useState } from 'react';
import type { AndroidProject } from '../lib/types';
import { SDK_COMPONENTS, SDK_GROUPS, type SdkComponent } from '../lib/sdk';
import { loadJson, saveJson } from '../lib/storage';
import { formatNumber } from '../lib/format';
import { Icon } from './Icon';

type Props = {
  project: AndroidProject | null;
};

const STORAGE_KEY = 'sdk.installed';

export function SdkPanel({ project }: Props) {
  const [installed, setInstalled] = useState<Record<string, boolean>>(() => {
    const stored = loadJson<Record<string, boolean>>(STORAGE_KEY, {});
    const base: Record<string, boolean> = {};
    for (const component of SDK_COMPONENTS) base[component.id] = component.installed;
    return { ...base, ...stored };
  });
  const [pending, setPending] = useState<Record<string, number>>({});

  useEffect(() => {
    saveJson(STORAGE_KEY, installed);
  }, [installed]);

  const totalMb = useMemo(
    () => SDK_COMPONENTS.reduce((sum, c) => (installed[c.id] ? sum + c.sizeMb : sum), 0),
    [installed],
  );
  const missing = useMemo(
    () => SDK_COMPONENTS.filter((c) => c.required && !installed[c.id]),
    [installed],
  );

  const toggle = (component: SdkComponent) => {
    if (component.required && installed[component.id]) return;
    if (installed[component.id]) {
      setInstalled((prev) => ({ ...prev, [component.id]: false }));
      return;
    }
    setPending((prev) => ({ ...prev, [component.id]: 4 }));
    let progress = 4;
    const timer = window.setInterval(() => {
      progress += Math.max(3, Math.round((100 - progress) / 6));
      if (progress >= 100) {
        window.clearInterval(timer);
        setPending((prev) => {
          const next = { ...prev };
          delete next[component.id];
          return next;
        });
        setInstalled((prev) => ({ ...prev, [component.id]: true }));
      } else {
        setPending((prev) => ({ ...prev, [component.id]: progress }));
      }
    }, 220);
  };

  return (
    <div className="tool-surface sdk-panel">
      <div className="surface-head">
        <div>
          <h2>SDK-Manager</h2>
          <p>Pakete für Compile, Build und Emulator dieses Projekts.</p>
        </div>
        <div className="surface-stat">
          <strong>{formatNumber(totalMb)} MB</strong>
          <span>installiert</span>
        </div>
      </div>

      {project && (
        <div className="sdk-target">
          <div>
            <span className="muted small">Projekt benötigt</span>
            <strong>
              Platform {project.compileSdk} · Build-Tools · Platform-Tools
            </strong>
          </div>
          <div className="sdk-target-chips">
            <span className="tag">compileSdk {project.compileSdk}</span>
            <span className="tag">minSdk {project.minSdk}</span>
            {project.usesNdk && <span className="tag accent">NDK</span>}
          </div>
          {missing.length > 0 && (
            <div className="sdk-warning">
              <Icon name="warning" size={14} />
              {missing.length} erforderliche(s) Paket(e) fehlen — z. B. {missing[0].name}.
            </div>
          )}
        </div>
      )}

      <div className="sdk-groups">
        {SDK_GROUPS.map((group) => {
          const items = SDK_COMPONENTS.filter((c) => c.group === group.id);
          return (
            <section key={group.id} className="sdk-group">
              <header>
                <h3>{group.title}</h3>
                <span className="muted small">{group.hint}</span>
              </header>
              <div className="sdk-rows">
                {items.map((component) => {
                  const isInstalled = installed[component.id];
                  const progress = pending[component.id];
                  const installing = progress !== undefined;
                  const needed = project ? componentNeeded(component, project) : false;
                  return (
                    <div key={component.id} className={`sdk-row${needed ? ' needed' : ''}`}>
                      <div className="sdk-row-main">
                        <div className="sdk-row-title">
                          <span>{component.name}</span>
                          <span className="sdk-version mono">{component.version}</span>
                          {needed && <span className="tag accent">benötigt</span>}
                          {component.required && <span className="tag">Pflicht</span>}
                        </div>
                        <p>{component.description}</p>
                        {installing && (
                          <div className="install-track">
                            <div className="install-bar" style={{ width: `${progress}%` }} />
                            <span>{progress < 100 ? 'wird installiert …' : 'fertig'}</span>
                          </div>
                        )}
                      </div>
                      <div className="sdk-row-side">
                        <span className="muted small">{component.sizeMb} MB</span>
                        <button
                          type="button"
                          className={`sdk-btn${isInstalled ? ' installed' : ''}`}
                          onClick={() => toggle(component)}
                          disabled={installing || (component.required && isInstalled)}
                          title={component.required && isInstalled ? 'Pflichtpaket kann nicht entfernt werden' : undefined}
                        >
                          {installing ? '…' : isInstalled ? 'Installiert' : 'Installieren'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function componentNeeded(component: SdkComponent, project: AndroidProject): boolean {
  if (component.id === `platform-${project.compileSdk}`) return true;
  if (component.id === 'ndk' && project.usesNdk) return true;
  return false;
}
