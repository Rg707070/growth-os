import type { Metadata } from 'next';
import './globals.css';
import { BottomNav } from '@/components/BottomNav';

export const metadata: Metadata = {
  title: 'Growth OS v3.0',
  description: 'מערכת ניהול צמיחה אישית',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl">
      <body className="min-h-screen" style={{ background: '#030712', color: '#f1f5f9' }}>
        <main className="max-w-2xl mx-auto px-4 pb-28 pt-2">
          {children}
        </main>
        <BottomNav />
      </body>
    </html>
  );
}