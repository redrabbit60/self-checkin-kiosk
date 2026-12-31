'use client';

import { useState } from 'react';
import Image from 'next/image';
import { STAFF_TEXT } from '@/lib/kiosk/messages';
import { Alert, primaryButton } from './ui';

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

  const field = 'h-18 w-full rounded-control border-2 border-line bg-white px-5 text-h4 text-title outline-none focus:border-brand select-text';
  return (
    <form onSubmit={submit} className="my-auto flex flex-col gap-7 px-10 py-12">
      <Image src="/logo.svg" alt="" width={72} height={72} className="size-18" />
      <h1 className="text-h3 font-bold text-title">{STAFF_TEXT.loginTitle}</h1>
      <div className="flex flex-col gap-2 text-note text-subtle">
        {STAFF_TEXT.loginHint.map(({ lang, text }) => <p key={lang} lang={lang}>{text}</p>)}
      </div>
      <label className="flex flex-col gap-2.5 text-h5 text-body">
        {STAFF_TEXT.loginId}
        <input className={field} value={username} onChange={(e) => setUsername(e.target.value)} autoCapitalize="none" autoComplete="username" autoCorrect="off" />
      </label>
      <label className="flex flex-col gap-2.5 text-h5 text-body">
        {STAFF_TEXT.password}
        <input className={field} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
      </label>
      {failed && <Alert tone="error" role="alert">{STAFF_TEXT.failed}</Alert>}
      <button type="submit" disabled={busy || !username || !password} className={primaryButton}>{STAFF_TEXT.submit}</button>
    </form>
  );
}
