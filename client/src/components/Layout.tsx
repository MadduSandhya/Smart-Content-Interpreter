import { useState, type ReactNode } from 'react';
import {
  Clock,
  Home,
  Info,
  Menu,
  Moon,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import type { NavPage } from '../types/content';
import type { ThemeMode } from '../hooks/useTheme';
import { BrandLogo } from './BrandLogo';

interface LayoutProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  historyCount: number;
  apiOnline: boolean | null;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: NavPage; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'workspace', label: 'Workspace', icon: Sparkles },
  { id: 'history', label: 'History', icon: Clock },
  { id: 'about', label: 'About', icon: Info },
];

export function Layout({
  activePage,
  onNavigate,
  theme,
  onToggleTheme,
  historyCount,
  apiOnline,
  children,
}: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (page: NavPage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-40 border-b border-border-subtle bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-3 text-left transition-opacity hover:opacity-85 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas rounded-lg"
            id="brand-home-button"
          >
            <BrandLogo />
            <div className="flex flex-col">
              <span className="text-[15px] font-bold tracking-tight text-ink leading-tight">
                Smart Content Interpreter
              </span>
              <span className="hidden text-[11px] font-medium text-ink-muted sm:block leading-tight">
                Clear knowledge from any source
              </span>
            </div>
          </button>

          {/* Desktop nav */}
          <nav
            className="hidden items-center gap-1 md:flex"
            aria-label="Main navigation"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-${item.id}`}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-accent-soft text-accent-text font-semibold'
                      : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                  {item.id === 'history' && historyCount > 0 && (
                    <span className="rounded-full bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink-muted">
                      {historyCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right controls */}
          <div className="flex items-center gap-2">
            {apiOnline !== null && (
              <span
                className="hidden items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-2.5 py-1 text-xs font-medium text-ink-muted sm:inline-flex"
                title={
                  apiOnline
                    ? 'Backend API is reachable'
                    : 'Backend API is unreachable'
                }
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    apiOnline ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                {apiOnline ? 'API ready' : 'API offline'}
              </span>
            )}

            <button
              id="theme-toggle-button"
              type="button"
              onClick={onToggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-surface text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>

            <button
              id="mobile-menu-toggle"
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-surface text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink md:hidden"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile drawer */}
        {mobileMenuOpen && (
          <nav
            className="border-t border-border-subtle bg-surface px-4 py-3 md:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-accent-soft text-accent-text font-semibold'
                        : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    {item.id === 'history' && historyCount > 0 && (
                      <span className="rounded-full bg-surface-muted px-2 py-0.5 font-mono text-xs text-ink-muted">
                        {historyCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {children}
      </main>

      <footer className="mt-12 border-t border-border-subtle bg-surface/60">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="font-semibold text-ink">Smart Content Interpreter</span>
            <span aria-hidden="true">·</span>
            <span>Transform Any Content Into Clear Knowledge.</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => handleNavClick('workspace')}
              className="transition-colors hover:text-ink"
            >
              Workspace
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('history')}
              className="transition-colors hover:text-ink"
            >
              History
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('about')}
              className="transition-colors hover:text-ink"
            >
              About & Privacy
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
