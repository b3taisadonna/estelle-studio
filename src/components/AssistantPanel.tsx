import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { AssistantActionId, AssistantMessage } from '../lib/assistant';
import { Icon } from './Icon';

const CHIPS = [
  'Was ist der nächste Schritt?',
  'O-Notation erklären',
  'Was ist eine HashMap?',
  'Build erklären',
  'APK analysieren',
];

type Props = {
  messages: AssistantMessage[];
  onSend: (text: string) => void;
  onAction: (id: AssistantActionId) => void;
  onClear: () => void;
};

export function AssistantPanel({ messages, onSend, onAction, onClear }: Props) {
  const [value, setValue] = useState('');
  const logRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = value.trim();
    if (!text) return;
    onSend(text);
    setValue('');
  };

  return (
    <div className="tool-surface assistant-surface">
      <div className="surface-head assistant-head">
        <div>
          <h2>
            <Icon name="spark" size={17} /> Informatik-Meister
          </h2>
          <p>Prozessbegleiter & Informatik-Wissen · arbeitet lokal, ohne Cloud · kennt Projekt, Build, Emulator und Logcat</p>
        </div>
        <button type="button" className="icon-btn small" onClick={onClear} title="Verlauf leeren" aria-label="Verlauf leeren">
          <Icon name="trash" size={14} />
        </button>
      </div>

      <div className="assistant-log" ref={logRef} aria-live="polite">
        {messages.map((message) => (
          <div key={message.id} className={`msg ${message.from}${message.tone ? ` ${message.tone}` : ''}`}>
            {message.from === 'bot' && (
              <span className="msg-avatar" aria-hidden="true">
                <Icon name="spark" size={13} />
              </span>
            )}
            <div className="msg-bubble">
              <p>{message.text}</p>
              {message.actions && message.actions.length > 0 && (
                <div className="msg-actions">
                  {message.actions.map((action) => (
                    <button key={action.id} type="button" className="mini-btn" onClick={() => onAction(action.id)}>
                      {action.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="assistant-chips">
        {CHIPS.map((chip) => (
          <button key={chip} type="button" className="assistant-chip" onClick={() => onSend(chip)}>
            {chip}
          </button>
        ))}
      </div>

      <form className="assistant-input" onSubmit={submit}>
        <input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Frage zu Build, Emulator, APK oder Git …"
          aria-label="Nachricht an den Assistenten"
          spellCheck={false}
        />
        <button type="submit" className="btn primary small" disabled={!value.trim()}>
          Senden
        </button>
      </form>
    </div>
  );
}
