import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Fields';
import { Loader } from '@/components/ui/Loader';
import { AVATARS } from '@/content/avatars';
import { validateName } from '@/lib/validation';
import { useApp } from '@/store/useApp';

export default function Hello() {
  const { ready, profile, profiles, mode, backend } = useApp();
  const createProfile = useApp((s) => s.createProfile);
  const selectProfile = useApp((s) => s.selectProfile);
  const toast = useApp((s) => s.toast);
  const nav = useNavigate();
  const loc = useLocation();
  const from = (loc.state as { from?: string } | null)?.from ?? '/world';
  const [nick, setNick] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [consentError, setConsentError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [parent, setParent] = useState({ open: false, email: '', password: '' });

  if (!ready) return <Loader />;
  if (profile) return <Navigate to={from} replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = validateName(nick, 'explorer nickname', 16);
    if (!v.ok) return setError(v.message ?? 'Please choose a nickname.');
    if (!consent) return setConsentError(true);
    setError(null);
    setBusy(true);
    const p = await createProfile(v.value, avatar);
    setBusy(false);
    if (p) {
      toast('success', `Welcome, ${p.nickname}! Your explorer badge is ready.`);
      nav(from, { replace: true });
    }
  };

  const parentSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const p = await backend?.auth.signInParent?.(parent.email, parent.password);
      if (p) {
        await selectProfile(p.id);
        nav(from, { replace: true });
      } else toast('info', 'We could not find an explorer for that account.');
    } catch {
      toast('error', 'That email and password did not work. Please check them and try again.');
    }
  };

  return (
    <div className="mx-auto grid min-h-[80vh] w-full max-w-5xl items-center gap-8 px-4 py-10 md:grid-cols-2">
      <div>
        <p className="text-7xl animate-floaty" aria-hidden="true">👻</p>
        <h1 className="mt-2 text-4xl font-extrabold md:text-5xl">Let’s make your explorer badge!</h1>
        <p className="mt-3 text-lg">Pick a nickname and a friend to be your picture. Please do not use your real name. Your things are saved just for you.</p>
        <ul className="panel-soft mt-5 space-y-2 p-4 text-base" aria-label="What we save">
          <li>✅ We only save your nickname and your creations.</li>
          <li>✅ No chat. No sharing with other people.</li>
          <li>✅ A grown-up can download or delete everything in the Grown-ups corner.</li>
          <li>💾 {mode === 'cloud' ? 'Saved in a private cloud space with Firebase.' : 'Saved only in this browser (local demo mode).'}</li>
        </ul>
        {profiles.length > 0 && (
          <div className="mt-6">
            <h2 className="text-xl font-bold">Welcome back! Who is exploring?</h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {profiles.map((p) => (
                <li key={p.id}>
                  <Button variant="secondary" onClick={async () => { await selectProfile(p.id); nav(from, { replace: true }); }}>
                    <span aria-hidden="true" className="text-2xl">{p.avatar}</span> {p.nickname}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <form onSubmit={submit} className="panel space-y-5 p-6" noValidate aria-label="Create explorer">
          <TextField label="Your explorer nickname" value={nick} onChange={(v) => { setNick(v); setError(null); }} maxLength={16} error={error} hint="Like Starry, Pumpkin Pie or Captain Giggles." placeholder="Type a magical nickname" />
          <div role="radiogroup" aria-labelledby="avatar-label">
            <span id="avatar-label" className="label">Choose your picture</span>
            <div className="flex flex-wrap gap-2">
              {AVATARS.map((a) => (
                <button key={a} type="button" role="radio" aria-checked={avatar === a} aria-label={`Picture ${a}`} onClick={() => setAvatar(a)} className={`grid h-14 w-14 place-items-center rounded-2xl border-2 text-3xl transition-transform hover:scale-110 ${avatar === a ? 'border-violet bg-[#eee8ff] ring-4 ring-gold' : 'border-[#cdbff7] bg-white'}`}>
                  {a}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-[#eee8ff] p-3">
              <input type="checkbox" className="mt-1 h-6 w-6 accent-[#7c4dff]" checked={consent} onChange={(e) => { setConsent(e.target.checked); setConsentError(false); }} aria-describedby="consent-help" />
              <span id="consent-help" className="text-base font-semibold text-ink">A grown-up has seen this page and says it is okay for me to explore HALLOWONDER.</span>
            </label>
            {consentError && <p role="alert" className="mt-1 text-sm font-bold text-[#a01030]">Please ask a grown-up to say okay, then tick the box.</p>}
          </div>
          <Button type="submit" disabled={busy} className="w-full text-xl" data-testid="create-explorer">{busy ? 'Making your badge…' : '✨ Start exploring'}</Button>
        </form>

        {mode === 'cloud' && (
          <div className="panel p-4">
            <button className="font-display font-bold text-ink underline" onClick={() => setParent((p) => ({ ...p, open: !p.open }))} aria-expanded={parent.open}>Grown-up sign in (returning on a new device)</button>
            {parent.open && (
              <form onSubmit={parentSignIn} className="mt-3 space-y-3">
                <TextField label="Grown-up email" value={parent.email} onChange={(v) => setParent((p) => ({ ...p, email: v }))} maxLength={80} />
                <div>
                  <label className="label" htmlFor="pw">Password</label>
                  <input id="pw" type="password" className="field" value={parent.password} onChange={(e) => setParent((p) => ({ ...p, password: e.target.value }))} autoComplete="current-password" />
                </div>
                <Button type="submit" variant="secondary">Sign in</Button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
