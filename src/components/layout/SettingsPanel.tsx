import { Modal } from '@/components/ui/Modal';
import { useSettings } from '@/store/useSettings';
import { useApp } from '@/store/useApp';
import { LOCALES } from '@/lib/i18n';

function Toggle({ label, desc, checked, onChange }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl bg-white p-3">
      <div>
        <p className="font-display text-lg font-bold">{label}</p>
        <p className="text-sm">{desc}</p>
      </div>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-9 w-16 shrink-0 rounded-full border-2 transition-colors ${checked ? 'border-violet bg-violet' : 'border-[#cdbff7] bg-[#ece6ff]'}`}
      >
        <span className={`absolute top-0.5 h-7 w-7 rounded-full bg-white shadow transition-all ${checked ? 'left-8' : 'left-0.5'}`} />
      </button>
    </div>
  );
}

export function SettingsPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useSettings();
  const mode = useApp((a) => a.mode);
  return (
    <Modal open={open} title="Settings" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <Toggle label="Sound" desc="Soft ambient music in the 3D places. Off until you turn it on." checked={s.sound} onChange={s.setSound} />
        <Toggle label="Calm motion" desc="Fewer moving things and no camera swoops." checked={s.calmMotion} onChange={s.setCalmMotion} />
        <div className="rounded-2xl bg-white p-3">
          <p className="label">Language</p>
          <div className="flex gap-2" role="radiogroup" aria-label="Language">
            {LOCALES.map((l) => (
              <button key={l.id} role="radio" aria-checked={s.locale === l.id} className="chip" onClick={() => s.setLocale(l.id)}>
                {l.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm">Tamil covers a few menu words so far. Stories are written in English.</p>
        </div>
        <p className="rounded-2xl bg-[#eee8ff] p-3 text-sm">
          <strong>{mode === 'cloud' ? 'Cloud sync is on.' : 'Local demo mode.'}</strong>{' '}
          {mode === 'cloud' ? 'Your creations are saved to your private cloud space.' : 'Your creations are saved only in this browser on this device.'}
        </p>
      </div>
    </Modal>
  );
}
