import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ChipGroup, ColorSwatches, MultiChips, TextField } from '@/components/ui/Fields';
import { CostumeStage, HouseStage, PumpkinStage, type CostumeDesign, type HouseDesign, type PumpkinDesign } from '@/three/previews';
import {
  COSTUME_COLORS, COSTUME_EXTRAS, COSTUME_HEADS, COSTUME_TOPS, HOUSE_COLORS, HOUSE_DECOR, HOUSE_ROOFS, HOUSE_STYLES, INSPIRATION_SETS, PUMPKIN_COLORS, PUMPKIN_DECOR, PUMPKIN_FACES, PUMPKIN_SHAPES, SKIN_TONES, type InspirationSet,
} from '@/content/studio';
import { validateName } from '@/lib/validation';
import { newId } from '@/lib/id';
import { useApp } from '@/store/useApp';
import type { Creation, CreationKind } from '@/types';

interface EditorProps {
  initial?: Creation | null;
  preset?: Partial<PumpkinDesign>;
  inspiration?: string;
  saveLabel?: string;
  onSaved?: (c: Creation) => void;
  onCancel?: () => void;
  stageClass?: string;
}

function InspirationPicker({ value, onPick }: { value?: string; onPick: (s: InspirationSet) => void }) {
  return (
    <div>
      <span className="label">Start from a place</span>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Destination-inspired starting points">
        {INSPIRATION_SETS.map((s) => (
          <button key={s.id} type="button" className="chip" aria-pressed={value === s.id} onClick={() => onPick(s)} title={s.note}>
            <span aria-hidden="true">{s.emoji}</span> {s.label}
          </button>
        ))}
      </div>
      {value && <p className="mt-1 text-sm">{INSPIRATION_SETS.find((s) => s.id === value)?.note}</p>}
    </div>
  );
}

function useSaver(kind: CreationKind, initial: Creation | null | undefined, onSaved?: (c: Creation) => void) {
  const save = useApp((s) => s.save);
  const toast = useApp((s) => s.toast);
  const [name, setName] = useState(initial?.name ?? '');
  const [error, setError] = useState<string | null>(null);
  const [inspiredBy, setInspiredBy] = useState<string | undefined>(initial?.inspiredBy);
  const submit = async (params: Creation['params']) => {
    const v = validateName(name, `${kind}`, 28);
    if (!v.ok) return setError(v.message ?? 'Please add a name.');
    const now = Date.now();
    const item: Creation = { id: initial?.id ?? newId('cr'), kind, name: v.value, params, inspiredBy, createdAt: initial?.createdAt ?? now, updatedAt: now };
    if (await save('creations', item)) {
      toast('success', initial ? `“${item.name}” was updated!` : `“${item.name}” was added to your gallery!`);
      onSaved?.(item);
    }
  };
  return { name, setName, error, setError, inspiredBy, setInspiredBy, submit };
}

/* ---------------------------------------------------------------- Pumpkin */
export function PumpkinEditor({ initial, preset, inspiration, saveLabel = '💾 Save to gallery', onSaved, onCancel, stageClass = 'h-72 lg:h-96' }: EditorProps) {
  const p = (initial?.params as Partial<PumpkinDesign> | undefined) ?? preset;
  const [d, setD] = useState<PumpkinDesign>({ color: p?.color ?? '#ff8a1f', face: p?.face ?? 'smile', shape: p?.shape ?? 'round', decor: (p?.decor as string[]) ?? [] });
  const s = useSaver('pumpkin', initial, onSaved);
  const set = <K extends keyof PumpkinDesign>(k: K, v: PumpkinDesign[K]) => setD((x) => ({ ...x, [k]: v }));
  const fromSet = INSPIRATION_SETS.find((x) => x.id === (inspiration ?? s.inspiredBy));
  return (
    <form className="grid gap-5 lg:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void s.submit({ ...d }); }} noValidate aria-label="Pumpkin designer">
      <div><PumpkinStage design={d} className={stageClass} testId="pumpkin-stage" /></div>
      <div className="panel space-y-4 p-5">
        <TextField label="Pumpkin name" value={s.name} onChange={(v) => { s.setName(v); s.setError(null); }} error={s.error} maxLength={28} placeholder="Sir Grinsalot" />
        <InspirationPicker value={s.inspiredBy ?? inspiration} onPick={(x) => { s.setInspiredBy(x.id); setD({ ...x.pumpkin }); }} />
        <ChipGroup label="Shape" value={d.shape} onChange={(v) => set('shape', v)} options={PUMPKIN_SHAPES} />
        <ColorSwatches label="Colour" value={d.color} onChange={(v) => set('color', v)} colors={PUMPKIN_COLORS} />
        <ChipGroup label="Friendly face" value={d.face} onChange={(v) => set('face', v)} options={PUMPKIN_FACES} />
        <MultiChips label="Decorations" values={d.decor} onChange={(v) => set('decor', v)} options={PUMPKIN_DECOR} />
        {fromSet && <p className="text-sm">Inspired by: {fromSet.label}</p>}
        <div className="flex flex-wrap gap-3"><Button type="submit" data-testid="save-pumpkin">{saveLabel}</Button>{onCancel && <Button variant="secondary" onClick={onCancel}>Cancel</Button>}</div>
      </div>
    </form>
  );
}

/* ---------------------------------------------------------------- Costume */
export function CostumeEditor({ initial, inspiration, saveLabel = '💾 Save to gallery', onSaved, onCancel, stageClass = 'h-80 lg:h-[26rem]' }: EditorProps) {
  const p = initial?.params as Partial<CostumeDesign> | undefined;
  const start = INSPIRATION_SETS.find((x) => x.id === inspiration);
  const [d, setD] = useState<CostumeDesign>({
    top: p?.top ?? start?.costume.top ?? 'cape',
    head: p?.head ?? start?.costume.head ?? 'wizard-hat',
    extras: (p?.extras as string[]) ?? start?.costume.extras ?? [],
    color: p?.color ?? start?.costume.color ?? '#7c4dff',
    skin: p?.skin ?? SKIN_TONES[1],
  });
  const s = useSaver('costume', initial, onSaved);
  const set = <K extends keyof CostumeDesign>(k: K, v: CostumeDesign[K]) => setD((x) => ({ ...x, [k]: v }));
  return (
    <form className="grid gap-5 lg:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void s.submit({ ...d }); }} noValidate aria-label="Costume designer">
      <div><CostumeStage design={d} className={stageClass} testId="costume-stage" /></div>
      <div className="panel space-y-4 p-5">
        <TextField label="Costume name" value={s.name} onChange={(v) => { s.setName(v); s.setError(null); }} error={s.error} maxLength={28} placeholder="The Marvellous Moon Cape" />
        <InspirationPicker value={s.inspiredBy ?? inspiration} onPick={(x) => { s.setInspiredBy(x.id); setD((c) => ({ ...c, ...x.costume })); }} />
        <ChipGroup label="Outfit" value={d.top} onChange={(v) => set('top', v)} options={COSTUME_TOPS} />
        <ChipGroup label="Hat" value={d.head} onChange={(v) => set('head', v)} options={COSTUME_HEADS} />
        <MultiChips label="Extras (up to 3)" values={d.extras} onChange={(v) => set('extras', v)} options={COSTUME_EXTRAS} max={3} />
        <ColorSwatches label="Costume colour" value={d.color} onChange={(v) => set('color', v)} colors={COSTUME_COLORS} />
        <ColorSwatches label="Model skin tone" value={d.skin} onChange={(v) => set('skin', v)} colors={SKIN_TONES} />
        <div className="flex flex-wrap gap-3"><Button type="submit" data-testid="save-costume">{saveLabel}</Button>{onCancel && <Button variant="secondary" onClick={onCancel}>Cancel</Button>}</div>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ House */
export function HouseEditor({ initial, inspiration, saveLabel = '💾 Save to gallery', onSaved, onCancel, stageClass = 'h-72 lg:h-96' }: EditorProps) {
  const p = initial?.params as Partial<HouseDesign> | undefined;
  const [d, setD] = useState<HouseDesign>({ style: p?.style ?? 'cottage', color: p?.color ?? '#ffb35c', roof: p?.roof ?? '#7c4dff', decor: (p?.decor as string[]) ?? ['lanterns'] });
  const s = useSaver('house', initial, onSaved);
  const set = <K extends keyof HouseDesign>(k: K, v: HouseDesign[K]) => setD((x) => ({ ...x, [k]: v }));
  return (
    <form className="grid gap-5 lg:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void s.submit({ ...d }); }} noValidate aria-label="House decorator">
      <div><HouseStage design={d} className={stageClass} testId="house-stage" /></div>
      <div className="panel space-y-4 p-5">
        <TextField label="House name" value={s.name} onChange={(v) => { s.setName(v); s.setError(null); }} error={s.error} maxLength={28} placeholder="Lantern Lane Number 5" />
        <InspirationPicker value={s.inspiredBy ?? inspiration} onPick={(x) => { s.setInspiredBy(x.id); setD({ ...x.house }); }} />
        <ChipGroup label="House style" value={d.style} onChange={(v) => set('style', v)} options={HOUSE_STYLES} />
        <ColorSwatches label="Wall colour" value={d.color} onChange={(v) => set('color', v)} colors={HOUSE_COLORS} />
        <ColorSwatches label="Roof colour" value={d.roof} onChange={(v) => set('roof', v)} colors={HOUSE_ROOFS} />
        <MultiChips label="Decorations" values={d.decor} onChange={(v) => set('decor', v)} options={HOUSE_DECOR} />
        <div className="flex flex-wrap gap-3"><Button type="submit" data-testid="save-house">{saveLabel}</Button>{onCancel && <Button variant="secondary" onClick={onCancel}>Cancel</Button>}</div>
      </div>
    </form>
  );
}
