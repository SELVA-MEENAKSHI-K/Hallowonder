import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';
import { TextField } from '@/components/ui/Fields';
import { useApp } from '@/store/useApp';

export default function Grownups() {
  const profile = useApp((s) => s.profile);
  const mode = useApp((s) => s.mode);
  const backend = useApp((s) => s.backend);
  const exportData = useApp((s) => s.exportData);
  const deleteProfile = useApp((s) => s.deleteProfile);
  const toast = useApp((s) => s.toast);
  const nav = useNavigate();
  const [confirm, setConfirm] = useState(false);
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const linked = backend?.auth.parentEmail?.();

  const download = () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hallowonder-${profile?.nickname ?? 'explorer'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('success', 'Your download is ready.');
  };

  const link = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await backend?.auth.linkParent?.(email, pw);
      toast('success', 'Grown-up sign-in added. The explorer can return on another device.');
      setPw('');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'We could not add that sign-in.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 pb-28 pt-6 md:pb-16">
      <header>
        <h1 className="text-4xl font-extrabold">🔐 Grown-ups corner</h1>
        <p className="mt-1 text-lg">Everything a parent or carer may want to know and control, in plain language.</p>
      </header>

      <section className="panel space-y-3 p-6" aria-labelledby="priv">
        <h2 id="priv" className="text-2xl font-extrabold text-ink">What HALLOWONDER stores</h2>
        <ul className="list-disc space-y-1 pl-6">
          <li>An explorer <strong>nickname</strong> and a picture (an emoji). No real names, emails, photos or locations are asked from children.</li>
          <li>Things your child makes: characters, families, costumes, pumpkins, houses, memories and kindness progress.</li>
          <li>Free-text boxes reject web links, emails and phone numbers.</li>
          <li>There is no chat, no comments and no public sharing. Memories are private.</li>
          <li>The flat map loads map tiles from OpenStreetMap-compatible servers, which can see your device’s network address, as any website does. The globe works without any external requests.</li>
          <li>Where it saves: <strong>{mode === 'cloud' ? 'your Firebase project (Authentication + Firestore). Each explorer can only reach their own data.' : 'this browser only (local demonstration mode). Nothing is sent to a server.'}</strong></li>
        </ul>
        <p className="rounded-2xl bg-[#eee8ff] p-3 text-sm">HALLOWONDER is designed with children’s privacy in mind. It has not been independently audited and does not claim compliance with any specific law. If you run your own copy for a school or community, please review local requirements.</p>
      </section>

      <section className="panel space-y-3 p-6" aria-labelledby="mine">
        <h2 id="mine" className="text-2xl font-extrabold text-ink">Explorer: {profile?.avatar} {profile?.nickname}</h2>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={download} data-testid="export-data">⬇️ Download everything (JSON)</Button>
          <Button variant="danger" onClick={() => setConfirm(true)} data-testid="delete-data">🗑️ Delete this explorer and all their things</Button>
        </div>
      </section>

      {mode === 'cloud' && (
        <section className="panel space-y-3 p-6" aria-labelledby="acct">
          <h2 id="acct" className="text-2xl font-extrabold text-ink">Grown-up sign-in</h2>
          {linked ? (
            <p>Linked to <strong>{linked}</strong>. Use it on the welcome page to return on another device.</p>
          ) : (
            <form onSubmit={link} className="space-y-3">
              <p>Add an email and password so the explorer can come back on another device. The email belongs to the grown-up and is never shown in the app.</p>
              <TextField label="Grown-up email" value={email} onChange={setEmail} maxLength={80} />
              <div>
                <label className="label" htmlFor="gpw">Password (6+ characters)</label>
                <input id="gpw" type="password" className="field" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
              </div>
              <Button type="submit" variant="secondary">Add sign-in</Button>
            </form>
          )}
        </section>
      )}

      <ConfirmDialog
        open={confirm}
        title="Delete everything for this explorer?"
        message="This removes the explorer and every character, family, creation, memory and badge. It cannot be undone."
        confirmLabel="Yes, delete everything"
        onCancel={() => setConfirm(false)}
        onConfirm={async () => {
          setConfirm(false);
          await deleteProfile();
          toast('info', 'Everything was deleted.');
          nav('/hello');
        }}
      />
    </div>
  );
}
