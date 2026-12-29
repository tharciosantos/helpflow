'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import BrandMark from './BrandMark';
import ThemeToggle from './ThemeToggle';
import SidebarNav from './SidebarNav';
import UserProfile from './UserProfile';
import MobileHeader from './MobileHeader';

export default function DashboardShell({ children }) {
  // App shell: enquanto o dashboard esta montado, o scroll pertence ao <main>,
  // nunca ao <body> nem ao <html>. Travar apenas o body nao bastava em alguns
  // navegadores: o viewport continuava com scroll proprio e apareciam duas
  // barras (uma do main e outra da janela), com a de fora passando do layout.
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    const previousRootOverflow = root.style.overflow;
    const previousBodyOverflow = body.style.overflow;

    root.style.overflow = 'hidden';
    body.style.overflow = 'hidden';

    return () => {
      root.style.overflow = previousRootOverflow;
      body.style.overflow = previousBodyOverflow;
    };
  }, []);

  return (
    <div id="hf-shell" className="flex h-dvh overflow-hidden bg-canvas text-text-primary">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col justify-between p-5 border-r border-border-default bg-surface text-text-primary">
        <div>
          <div className="flex items-center justify-between mb-7">
            <Link href="/dashboard" className="group">
              <BrandMark size="md" />
            </Link>
            <ThemeToggle />
          </div>
          <SidebarNav />
        </div>
        <div className="border-t border-border-default pt-4">
          <UserProfile />
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        <MobileHeader />
        <main className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:p-7">
          {children}
        </main>
      </div>
    </div>
  );
}
