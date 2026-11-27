import { Suspense, useState } from 'react';
import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { MODULES, WONDERWORLD } from '@/content/modules';
import { Loader } from '@/components/ui/Loader';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { Toasts } from '@/components/ui/Toasts';
import { Modal } from '@/components/ui/Modal';
import { Button, LinkButton } from '@/components/ui/Button';
import { SettingsPanel } from './SettingsPanel';
import { useApp } from '@/store/useApp';
import { useSettings } from '@/store/useSettings';
import { translate } from '@/lib/i18n';

const ALL = [WONDERWORLD, ...MODULES];

function Logo() {
  const locale = useSettings((s) => s.locale);
  return (
    <Link to="/world" className="flex items-center gap-2" aria-label="HALLOWONDER home">
      <span aria-hidden="true" className="text-3xl">🎃</span>
      <span className="leading-none">
        <span className="font-display text-xl font-extrabold tracking-wide">HALLOWONDER</span>
        <span className="hidden text-xs font-semibold text-lavender sm:block">{translate('app.tagline', locale)}</span>
      </span>
    </Link>
  );
}

function NavBar({ onSettings }: { onSettings: () => void }) {
  const profile = useApp((s) => s.profile);
  const mode = useApp((s) => s.mode);
  const signOut = useApp((s) => s.signOut);
  const nav = useNavigate();
  const [menu, setMenu] = useState(false);
  return (
    <>
      <nav aria-label="Main" className="sticky top-0 z-40 border-b border-white/15 bg-[#2a1b6e]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2">
          <Logo />
          <ul className="hidden items-center gap-1 xl:flex">
            {ALL.map((m) => (
              <li key={m.id}>
                {/* Between 1280 and 1600 px the full labels do not fit next to Settings and the explorer menu,
                    so inactive items show only their emoji (the name stays available to screen readers and as a tooltip). */}
                <NavLink
                  to={m.path}
                  title={m.name}
                  className={({ isActive }) => `flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full px-2.5 py-1 text-sm font-bold transition-colors min-[1600px]:px-3 ${isActive ? 'bg-gold text-ink' : 'text-white hover:bg-white/15'}`}
                >
                  {({ isActive }) => (
                    <>
                      <span aria-hidden="true">{m.emoji}</span>
                      <span className={isActive ? '' : 'sr-only min-[1600px]:not-sr-only'}>{m.name}</span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full bg-white/15 px-3 py-1 text-xs font-bold md:inline" title={mode === 'cloud' ? 'Saved to your private cloud space' : 'Saved only in this browser'}>
              {mode === 'cloud' ? '☁️ Cloud sync' : '💾 Local demo'}
            </span>
            <Button variant="ghost" size="sm" className="btn-icon" onClick={onSettings} aria-label="Settings">⚙️</Button>
            {profile && (
              <Button variant="ghost" size="sm" onClick={() => setMenu(true)} aria-label={`Explorer menu for ${profile.nickname}`}>
                <span aria-hidden="true" className="text-xl">{profile.avatar}</span>
                <span className="hidden max-w-[8rem] truncate sm:inline">{profile.nickname}</span>
              </Button>
            )}
          </div>
        </div>
      </nav>
      <Modal open={menu} title={profile ? `Hi, ${profile.nickname}!` : 'Explorer'} onClose={() => setMenu(false)}>
        <div className="flex flex-col gap-3">
          <LinkButton to="/grownups" variant="secondary" onClick={() => setMenu(false)}>🔐 Grown-ups corner</LinkButton>
          <Button variant="secondary" onClick={async () => { setMenu(false); await signOut(); nav('/hello'); }}>🔄 Switch explorer</Button>
        </div>
      </Modal>
    </>
  );
}

function MobileTabs({ onMore }: { onMore: () => void }) {
  const items = [
    { to: '/world', emoji: '🌟', label: 'Home' },
    { to: '/happyhaunts', emoji: '👻', label: 'Friends' },
    { to: '/dreamland', emoji: '🌍', label: 'Map' },
    { to: '/kindness', emoji: '💛', label: 'Kind' },
  ];
  return (
    <nav aria-label="Quick navigation" className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-white/20 bg-[#2a1b6e]/95 backdrop-blur-md xl:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {items.map((i) => (
          <li key={i.to}>
            <NavLink to={i.to} className={({ isActive }) => `flex min-h-14 flex-col items-center justify-center text-xs font-bold ${isActive ? 'text-gold' : 'text-white'}`}>
              <span aria-hidden="true" className="text-2xl">{i.emoji}</span>
              {i.label}
            </NavLink>
          </li>
        ))}
        <li>
          <button onClick={onMore} className="flex min-h-14 w-full flex-col items-center justify-center text-xs font-bold text-white" aria-label="More modules">
            <span aria-hidden="true" className="text-2xl">☰</span>
            More
          </button>
        </li>
      </ul>
    </nav>
  );
}

export function AppLayout() {
  const [settings, setSettings] = useState(false);
  const [more, setMore] = useState(false);
  const loc = useLocation();
  return (
    <>
      <a href="#main" className="skip-link">{translate('nav.skip', useSettings.getState().locale)}</a>
      <NavBar onSettings={() => setSettings(true)} />
      <main id="main" tabIndex={-1}>
        <ErrorBoundary resetKey={loc.pathname}>
          <Suspense fallback={<Loader />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <MobileTabs onMore={() => setMore(true)} />
      <Modal open={more} title="All of HALLOWONDER" onClose={() => setMore(false)}>
        <ul className="grid grid-cols-2 gap-3">
          {ALL.map((m) => (
            <li key={m.id}>
              <Link to={m.path} onClick={() => setMore(false)} className="flex min-h-16 items-center gap-2 rounded-2xl p-3 font-display font-bold" style={{ background: `linear-gradient(135deg, ${m.from}, ${m.to})`, color: m.ink }}>
                <span aria-hidden="true" className="text-2xl">{m.emoji}</span>
                {m.name}
              </Link>
            </li>
          ))}
          <li className="col-span-2">
            <Link to="/grownups" onClick={() => setMore(false)} className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#e7defd] p-3 font-display font-bold text-ink">🔐 Grown-ups corner</Link>
          </li>
        </ul>
      </Modal>
      <SettingsPanel open={settings} onClose={() => setSettings(false)} />
      <Toasts />
    </>
  );
}
