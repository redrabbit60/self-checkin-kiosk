'use client';

import { useState } from 'react';
import { STAFF_TEXT } from '@/lib/kiosk/messages';

// 직원이 키오스크를 세팅할 때 한 번만 보는 화면. 로그인하면 90일 동안 유지됨
export default function KioskLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch('/api/kiosk/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      if (response.ok) {
        window.location.reload();
        return;
      }
      setFailed(true);
    } catch {
      setFailed(true);
    }
    setBusy(false);
  }

  const field = 'h-16 w-full rounded border border-cloud-gray px-5 text-xl outline-none focus:border-mint select-text';
  return (
    <form onSubmit={submit} className="my-auto flex flex-col gap-6">
      <h1 className="text-3xl font-bold">{STAFF_TEXT.loginTitle}</h1>
      <p className="text-base text-black/60">{STAFF_TEXT.loginHint}</p>
      <label className="flex flex-col gap-2 text-base font-semibold">
        {STAFF_TEXT.loginId}
        <input className={field} value={username} onChange={(e) => setUsername(e.target.value)} autoCapitalize="none" autoComplete="username" autoCorrect="off" />
      </label>
      <label className="flex flex-col gap-2 text-base font-semibold">
        {STAFF_TEXT.password}
        <input className={field} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
      </label>
      {failed && <p role="alert" className="text-base font-medium text-error">{STAFF_TEXT.failed}</p>}
      <button type="submit" disabled={busy || !username || !password} className="h-16 rounded bg-ink-black text-xl font-semibold text-white disabled:opacity-40">
        {STAFF_TEXT.submit}
      </button>
    </form>
  );
}
