import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AdminCaseEditor } from './admin-case-editor';
import './layout.css';

function EditorApp() {
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    const update = async () => {
      try {
        const response = await fetch('/api/admin/rebuild');
        if (!response.ok) throw new Error('Start pnpm dev in html/ to use the local editor.');
        const data = await response.json();
        if (active) { setStatus(data.status); setError(data.output ?? ''); }
      } catch (error) {
        if (active) setError(error instanceof Error ? error.message : 'Editor unavailable.');
      }
    };
    void update();
    const timer = window.setInterval(update, 2500);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  async function rebuild() {
    setError(''); setStatus('building');
    try {
      const response = await fetch('/api/admin/rebuild', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
    } catch (error) { setStatus('failed'); setError(error instanceof Error ? error.message : 'Build failed.'); }
  }
  return <main className="editor-page">
    <header className="editor-toolbar"><a href="/">Tunca / Content workspace</a><nav aria-label="Preview links"><a href="/simple/" target="_blank" rel="noreferrer">Simple ↗</a><a href="/pardus/en/" target="_blank" rel="noreferrer">Surprise ↗</a></nav><button type="button" disabled={status === 'building'} onClick={rebuild}>{status === 'building' ? 'Rebuilding…' : 'Rebuild previews'}</button></header>
    <p className="editor-note">Save your edits, then rebuild to update both previews.</p>
    <p role="status">{status === 'ready' ? 'Both previews are updated. Refresh an open preview to see your changes.' : status === 'building' ? 'Building Simple and Surprise…' : ''}</p>
    {error && <pre className="editor-error" role="alert">{error}</pre>}
    <AdminCaseEditor />
  </main>;
}
createRoot(document.getElementById('admin-root')!).render(<EditorApp />);
