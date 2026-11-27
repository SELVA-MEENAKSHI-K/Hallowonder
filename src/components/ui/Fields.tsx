import { useId, type ReactNode } from 'react';

interface FieldWrapProps {
  label: string;
  error?: string | null;
  hint?: string;
  children: (id: string, describedBy: string | undefined) => ReactNode;
}
export function FieldWrap({ label, error, hint, children }: FieldWrapProps) {
  const id = useId();
  const descId = error || hint ? `${id}-desc` : undefined;
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {children(id, descId)}
      {(error || hint) && (
        <p id={descId} className={`mt-1 text-sm font-semibold ${error ? 'text-[#a01030]' : 'text-[#5a4a8a]'}`} role={error ? 'alert' : undefined}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

export function TextField({ label, value, onChange, error, hint, maxLength = 40, placeholder }: { label: string; value: string; onChange: (v: string) => void; error?: string | null; hint?: string; maxLength?: number; placeholder?: string }) {
  return (
    <FieldWrap label={label} error={error} hint={hint}>
      {(id, d) => (
        <input id={id} className="field" value={value} onChange={(e) => onChange(e.target.value)} maxLength={maxLength} placeholder={placeholder} aria-invalid={!!error} aria-describedby={d} autoComplete="off" />
      )}
    </FieldWrap>
  );
}

export function TextArea({ label, value, onChange, error, hint, maxLength = 280, placeholder, rows = 4 }: { label: string; value: string; onChange: (v: string) => void; error?: string | null; hint?: string; maxLength?: number; placeholder?: string; rows?: number }) {
  return (
    <FieldWrap label={label} error={error} hint={hint}>
      {(id, d) => (
        <textarea id={id} className="field" rows={rows} value={value} onChange={(e) => onChange(e.target.value)} maxLength={maxLength} placeholder={placeholder} aria-invalid={!!error} aria-describedby={d} />
      )}
    </FieldWrap>
  );
}

export function SelectField<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { id: T; label: string }[] }) {
  return (
    <FieldWrap label={label}>
      {(id) => (
        <select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value as T)}>
          {options.map((o) => (
            <option key={o.id} value={o.id}>{o.label}</option>
          ))}
        </select>
      )}
    </FieldWrap>
  );
}

/** Radio-like chip group. */
export function ChipGroup<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { id: T; label: string; emoji?: string }[] }) {
  const gid = useId();
  return (
    <div role="radiogroup" aria-labelledby={gid}>
      <span id={gid} className="label">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={value === o.id} className="chip" onClick={() => onChange(o.id)}>
            {o.emoji && <span aria-hidden="true">{o.emoji}</span>}
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Multi-select chips. */
export function MultiChips({ label, values, onChange, options, max }: { label: string; values: string[]; onChange: (v: string[]) => void; options: { id: string; label: string; emoji?: string }[]; max?: number }) {
  const gid = useId();
  return (
    <div role="group" aria-labelledby={gid}>
      <span id={gid} className="label">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = values.includes(o.id);
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              className="chip"
              onClick={() => onChange(on ? values.filter((v) => v !== o.id) : max && values.length >= max ? values : [...values, o.id])}
            >
              {o.emoji && <span aria-hidden="true">{o.emoji}</span>}
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const colorName = (hex: string) => `colour ${hex}`;
export function ColorSwatches({ label, value, onChange, colors }: { label: string; value: string; onChange: (v: string) => void; colors: string[] }) {
  const gid = useId();
  return (
    <div role="radiogroup" aria-labelledby={gid}>
      <span id={gid} className="label">{label}</span>
      <div className="flex flex-wrap gap-3 p-1">
        {colors.map((c) => (
          <button key={c} type="button" role="radio" aria-checked={value === c} aria-label={colorName(c)} className="swatch" style={{ background: c }} onClick={() => onChange(c)} />
        ))}
      </div>
    </div>
  );
}
