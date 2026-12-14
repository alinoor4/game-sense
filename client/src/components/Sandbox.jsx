import { useState } from 'react';

// Copies `text`. The icon turns into a tick for a moment.
function CopyConfig({ text }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <>
      <button type="button" className="btn btn-small copy-config" data-copied={copied || undefined} disabled={!text} onClick={copy}>
        <span className="icon-swap" aria-hidden="true">
          <svg viewBox="0 0 16 16">
            <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
            <path d="M10.5 3v-.5h-7a1 1 0 0 0-1 1v7H3" />
          </svg>
          <svg viewBox="0 0 16 16">
            <path d="m3 8.5 3.2 3L13 4.5" />
          </svg>
        </span>
        Copy config
      </button>
      <span className="sr-only" role="status">
        {copied ? 'Copied' : ''}
      </span>
    </>
  );
}

// The frame of an interactive tool: a toolbar with its name, Reset and Copy config, above the controls and preview.
export default function Sandbox({ title, onReset, config, children }) {
  return (
    <section className="sandbox" aria-label={title}>
      <div className="sandbox-bar">
        <span className="badge">{title}</span>
        <button type="button" className="btn btn-small" onClick={onReset}>
          Reset
        </button>
        <CopyConfig text={config} />
      </div>
      {children}
    </section>
  );
}
