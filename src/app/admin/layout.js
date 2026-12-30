import '../globals.css';
import { AdminLangProvider } from '@/components/admin/AdminLangContext';

export const metadata = { title: '管理画面' };

export default function AdminLayout({ children }) {
  return (
    <html lang="ja">
      <body><AdminLangProvider>{children}</AdminLangProvider></body>
    </html>
  );
}
