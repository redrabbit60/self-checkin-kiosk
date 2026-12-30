'use client';

import { createContext, useContext, useState } from 'react';

const AdminLangContext = createContext({ lang: 'JP' });

export const useAdminLang = () => useContext(AdminLangContext);

export function AdminLangProvider({ children }) {
  const [lang, setLang] = useState('JP');
  return (
    <AdminLangContext value={{ lang }}>
      <div className="flex justify-end gap-2 p-4">
        {[['JP', '日本語'], ['KR', '한국어']].map(([code, label]) => (
          <button key={code} type="button" aria-pressed={lang === code} onClick={() => setLang(code)} className={`rounded px-3 py-1.5 text-sm font-semibold ${lang === code ? 'bg-ink-black text-white' : 'bg-mist-gray'}`}>{label}</button>
        ))}
      </div>
      {children}
    </AdminLangContext>
  );
}
