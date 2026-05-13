'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, ClipboardList, BookOpen, BarChart3, Trophy, CheckSquare, Library } from 'lucide-react';

const NAV = [
  { path: '/', label: 'ראשי', icon: LayoutDashboard },
  { path: '/tasks', label: 'משימות', icon: ClipboardList },
  { path: '/torah', label: 'תורה', icon: BookOpen },
  { path: '/trading', label: 'מסחר', icon: BarChart3 },
  { path: '/running', label: 'ריצה', icon: Trophy },
  { path: '/habits', label: 'הרגלים', icon: CheckSquare },
  { path: '/books', label: 'ספרים', icon: Library },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 flex justify-around items-center px-1 py-2"
      style={{
        background: 'rgba(15,23,42,0.95)',
        borderTop: '1px solid #1e293b',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
      }}
    >
      {NAV.map(({ path, label, icon: Icon }) => {
        const active = path === '/' ? pathname === '/' : pathname.startsWith(path);
        return (
          <Link
            key={path}
            href={path}
            className="flex flex-col items-center gap-0.5 flex-1 py-1 rounded-xl transition-all"
            style={{ color: active ? '#3b82f6' : '#64748b', minWidth: 0 }}
          >
            <Icon size={18} strokeWidth={active ? 2.5 : 1.6} />
            <span style={{ fontSize: '8px', fontWeight: 600, letterSpacing: '0.02em' }}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}