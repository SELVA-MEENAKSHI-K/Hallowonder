import { useSettings } from '@/store/useSettings';
import { translate } from '@/lib/i18n';

export function Loader({ label, fullscreen = false }: { label?: string; fullscreen?: boolean }) {
  const locale = useSettings((s) => s.locale);
  const text = label ?? translate('loading.default', locale);
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 text-white ${fullscreen ? 'fixed inset-0 z-50 bg-[#2a1b6e]' : 'min-h-[40vh] w-full'}`}
    >
      <div className="relative h-20 w-20 animate-floaty" aria-hidden="true">
        <div className="absolute inset-x-1 bottom-0 top-3 rounded-[50%] bg-pumpkin shadow-[0_0_40px_#ff8a1f88]" />
        <div className="absolute bottom-1 left-2 top-3 w-6 rounded-[50%] bg-[#ffb35c]" />
        <div className="absolute left-1/2 top-0 h-5 w-3 -translate-x-1/2 rounded-full bg-mint" />
        <div className="absolute left-5 top-8 h-3 w-3 rounded-full bg-[#3a1a00]" />
        <div className="absolute right-5 top-8 h-3 w-3 rounded-full bg-[#3a1a00]" />
        <div className="absolute bottom-5 left-1/2 h-3 w-8 -translate-x-1/2 rounded-b-full border-b-4 border-[#3a1a00]" />
      </div>
      <p className="font-display text-lg">{text}</p>
    </div>
  );
}
