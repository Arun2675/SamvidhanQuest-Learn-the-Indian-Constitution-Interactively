import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useProgress } from '../context/ProgressContext.jsx';
import { dateKey, displayedStreak } from '../lib/progress.js';
import { loadTheme, saveTheme } from '../lib/storage.js';

const NAV = [
  { to: '/', label: 'Map', icon: '🗺️', end: true },
  { to: '/tutor', label: 'AI Tutor', icon: '💬' },
  { to: '/cases', label: 'Cases', icon: '⚖️' },
  { to: '/profile', label: 'Profile', icon: '🏅' },
];

function useTheme() {
  const [theme, setTheme] = useState(
    () => loadTheme() ?? (document.documentElement.classList.contains('dark') ? 'dark' : 'light'),
  );
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);
  const toggle = () =>
    setTheme((t) => {
      const next = t === 'dark' ? 'light' : 'dark';
      saveTheme(next);
      return next;
    });
  return [theme, toggle];
}

export default function Layout() {
  const { progress } = useProgress();
  const [theme, toggleTheme] = useTheme();
  const streak = displayedStreak(progress.streak, dateKey());

  const linkClass = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
    }`;

  return (
    <div className="min-h-screen pb-20 sm:pb-0">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <NavLink to="/" className="flex items-center gap-2 font-bold tracking-tight">
            <img src="/favicon.svg" alt="" className="h-8 w-8" />
            <span className="text-lg">
              Samvidhan<span className="text-indigo-600 dark:text-indigo-400">Quest</span>
            </span>
          </NavLink>
          <nav className="ml-4 hidden gap-1 sm:flex" aria-label="Main">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={linkClass}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 text-sm">
            <span className="rounded-full bg-amber-100 px-2.5 py-1 font-semibold text-amber-900 dark:bg-amber-900/40 dark:text-amber-200" title="Experience points">
              ⭐ {progress.xp} XP
            </span>
            <span className="hidden rounded-full bg-orange-100 px-2.5 py-1 font-semibold text-orange-900 min-[400px]:inline dark:bg-orange-900/40 dark:text-orange-200" title="Daily streak">
              🔥 {streak}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg p-2 text-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>

      {/* Bottom tab bar on small screens */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 sm:hidden"
        aria-label="Main"
      >
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 py-2 text-xs font-medium ${
                isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'
              }`
            }
          >
            <span className="text-lg" aria-hidden="true">{n.icon}</span>
            {n.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
