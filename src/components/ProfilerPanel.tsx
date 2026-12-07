import { useEffect, useRef, useState } from 'react';
import type { AndroidProject } from '../lib/types';
import { Icon } from './Icon';

type Props = {
  project: AndroidProject | null;
  deviceRunning: boolean;
  deviceName: string;
};

const SERIES = [
  { label: 'CPU', unit: '%', color: '#63b3ff', max: 100 },
  { label: 'Speicher', unit: 'MB', color: '#8f7bff', max: 640 },
  { label: 'Netzwerk', unit: 'KB/s', color: '#4fd1a5', max: 320 },
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function ProfilerPanel({ project, deviceRunning, deviceName }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dataRef = useRef<number[][]>([[], [], []]);
  const [recording, setRecording] = useState(true);
  const [values, setValues] = useState<number[]>([0, 0, 0]);
  const recordingRef = useRef(recording);

  useEffect(() => {
    recordingRef.current = recording;
  }, [recording]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let lastSample = 0;
    let ticks = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const draw = () => {
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const band = height / SERIES.length;

      SERIES.forEach((series, index) => {
        const top = index * band;
        const bottom = top + band;
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.lineWidth = 1;
        for (let g = 0; g <= 3; g += 1) {
          const y = top + (band * g) / 3;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }

        const data = dataRef.current[index];
        if (data.length < 2) return;
        const stepX = width / Math.max(1, 140 - 1);

        ctx.beginPath();
        data.forEach((value, i) => {
          const x = i * stepX;
          const y = bottom - (value / series.max) * (band - 14) - 6;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = series.color;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.lineTo((data.length - 1) * stepX, bottom);
        ctx.lineTo(0, bottom);
        ctx.closePath();
        const gradient = ctx.createLinearGradient(0, top, 0, bottom);
        gradient.addColorStop(0, `${series.color}44`);
        gradient.addColorStop(1, `${series.color}00`);
        ctx.fillStyle = gradient;
        ctx.fill();
      });
    };

    const loop = (now: number) => {
      if (deviceRunning && recordingRef.current && now - lastSample > 260) {
        lastSample = now;
        ticks += 1;
        const t = now / 1000;
        const cpu = clamp(16 + Math.sin(t * 1.4) * 13 + Math.sin(t * 4.9) * 7 + Math.random() * 7, 3, 96);
        const mem = clamp(238 + Math.sin(t * 0.35) * 26 + Math.sin(t * 1.6) * 9 + Math.random() * 6, 120, 600);
        const net = clamp(34 + Math.sin(t * 2.1) * 26 + Math.cos(t * 0.7) * 18 + Math.random() * 22, 0, 300);
        dataRef.current[0].push(cpu);
        dataRef.current[1].push(mem);
        dataRef.current[2].push(net);
        for (const arr of dataRef.current) {
          if (arr.length > 140) arr.shift();
        }
        if (ticks % 3 === 0) setValues([cpu, mem, net]);
      }
      draw();
      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [deviceRunning]);

  const format = (value: number, index: number): string => {
    if (index === 1) return value.toFixed(0);
    if (index === 2) return value.toFixed(0);
    return value.toFixed(1);
  };

  return (
    <div className="tool-surface profiler-panel">
      <div className="surface-head">
        <div>
          <h2>Profiler</h2>
          <p>
            {deviceRunning ? `Live-Daten von ${deviceName} · ${project?.applicationId ?? 'App'}` : 'Kein laufendes Gerät — Starte den Emulator für Live-Daten.'}
          </p>
        </div>
        <div className="device-actions">
          <button type="button" className={`mini-btn${recording ? ' on' : ''}`} onClick={() => setRecording(!recording)}>
            {recording ? 'Aufzeichnung pausieren' : 'Aufzeichnung fortsetzen'}
          </button>
          <button
            type="button"
            className="mini-btn"
            onClick={() => {
              dataRef.current = [[], [], []];
              setValues([0, 0, 0]);
            }}
          >
            Leeren
          </button>
        </div>
      </div>

      <div className="profiler-cards">
        {SERIES.map((series, index) => (
          <div className="profiler-card" key={series.label}>
            <div className="profiler-card-head">
              <span className="legend-dot" style={{ background: series.color }} />
              <span>{series.label}</span>
              <strong className="mono">
                {format(values[index] ?? 0, index)} <small>{series.unit}</small>
              </strong>
            </div>
            <div className={`spark-meter-wrap${!deviceRunning ? ' idle' : ''}`}>
              <div
                className="spark-meter"
                style={{ width: `${Math.max(1, Math.min(100, (values[index] / series.max) * 100))}%`, background: series.color }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="profiler-body">
        <div className="profiler-chart-wrap">
          <canvas ref={canvasRef} className="profiler-canvas big" aria-label="Profiler-Diagramm" />
          {!deviceRunning && (
            <div className="chart-overlay">
              <Icon name="profiler" size={22} />
              <span>Emulator starten, um CPU, Speicher und Netzwerk zu messen.</span>
            </div>
          )}
        </div>
        <aside className="profiler-side">
          <h3>Sitzung</h3>
          <dl>
            <div>
              <dt>Gerät</dt>
              <dd>{deviceName}</dd>
            </div>
            <div>
              <dt>Prozess</dt>
              <dd className="mono ellipsis">{project?.applicationId ?? '—'}</dd>
            </div>
            <div>
              <dt>Aufzeichnung</dt>
              <dd>{recording ? 'aktiv' : 'pausiert'}</dd>
            </div>
            <div>
              <dt>Abtastrate</dt>
              <dd>250 ms</dd>
            </div>
          </dl>
          <h3>Hinweise</h3>
          <p className="muted small">
            Der Profiler zeigt Momentaufnahmen des Debug-Prozesses. Für Release-Profile ist ein
            <code> debuggable</code>-Build nötig.
          </p>
        </aside>
      </div>
    </div>
  );
}
