import { useState } from 'react';
import { ChipGroup, ColorSwatches, TextField } from '@/components/ui/Fields';
import { Button } from '@/components/ui/Button';
import { SPECIES, PERSONALITIES, PALETTE } from '@/content/characters';
import { PATTERNS } from '@/content/paints';
import { MOVES, TEMPOS, MAX_MOVES } from '@/content/moves';
import type { CharacterDraft } from '../data';
import { appliesTo, partLabel, RANGES, SHAPE_KEYS, type ShapeKey } from '../sculpt/shape';
import { STATION_IDS, STATION_LABELS, type StationId } from '../glade/gladeLayout';
import type { MoveId, Tempo } from '@/types';

interface Props {
  station: StationId;
  hatched: boolean;
  draft: CharacterDraft;
  onStation: (id: StationId) => void;
  nameError?: string | null;
  catchError?: string | null;
  onName: (v: string) => void;
  onCatchphrase: (v: string) => void;
  onColor: (v: string) => void;
  onShapeValue: (key: ShapeKey, v: number) => void;
  onResetShape: () => void;
  onUndo: () => void;
  canUndo: boolean;
  onPattern: (id: string) => void;
  onPersonality: (v: string) => void;
  moves: MoveId[];
  tempo: Tempo;
  onTempo: (t: Tempo) => void;
  onTeach: (id: MoveId) => void;
  onRemoveMove: (i: number) => void;
  onShowMe: () => void;
  playing: boolean;
  onSave: () => void;
  onBackToHatched: () => void;
}

/** The plain-DOM twin of every 3D action at the current station: sliders, radios, the name field and Save.
 * Always present (not just for no-WebGL), so every interaction has a keyboard and screen-reader path. */
export function StationTray({ station, hatched, draft, onStation, nameError, catchError, onName, onCatchphrase, onColor, onShapeValue, onResetShape, onUndo, canUndo, onPattern, onPersonality, moves, tempo, onTempo, onTeach, onRemoveMove, onShowMe, playing, onSave, onBackToHatched }: Props) {
  const shape = draft.shape;
  // On a narrow phone the full tray can cover most of the 3D stage, hiding the very friend being sculpted or dressed.
  // It starts collapsed to the station row there, so the character stays visible; "Controls" (below) expands it fully.
  const [expanded, setExpanded] = useState(true);
  return (
    <div className="pointer-events-auto glass-dark max-h-[48svh] w-[min(26rem,calc(100vw-1.5rem))] overflow-y-auto p-4" data-testid="station-tray">
      <div className="mb-3 flex items-center justify-between gap-2">
        <nav aria-label="Stations" className="flex flex-wrap gap-1.5" data-testid="station-nav">
          {STATION_IDS.map((id) => (
            <button
              key={id}
              type="button"
              className="chip"
              aria-current={station === id ? 'step' : undefined}
              aria-disabled={!hatched && id !== 'nest'}
              disabled={!hatched && id !== 'nest'}
              onClick={() => onStation(id)}
              data-testid={`station-${id}`}
            >
              {STATION_LABELS[id]}
            </button>
          ))}
        </nav>
        <button
          type="button"
          className="btn btn-ghost btn-icon hidden shrink-0 max-[480px]:inline-flex"
          aria-expanded={expanded}
          aria-label={expanded ? 'Hide sliders, show the friend' : 'Show sliders'}
          onClick={() => setExpanded((e) => !e)}
          data-testid="tray-toggle"
        >
          <span aria-hidden="true">{expanded ? '▾' : '▸'}</span>
        </button>
      </div>

      {expanded && station === 'pond' && (
        <div className="space-y-3">
          <Button size="sm" variant="secondary" onClick={onBackToHatched} data-testid="back-to-hatched">Back to how it hatched</Button>
          <Button size="sm" variant="secondary" onClick={onUndo} disabled={!canUndo} data-testid="sculpt-undo">Undo</Button>
          {SHAPE_KEYS.filter((k) => appliesTo(draft.species, k)).map((k) => (
            <div key={k} className="flex items-center gap-2">
              <label className="label w-28 shrink-0" htmlFor={`shape-${k}`}>{partLabel(draft.species, k)}</label>
              <input
                id={`shape-${k}`}
                type="range"
                min={RANGES[k].min}
                max={RANGES[k].max}
                step={RANGES[k].step}
                value={shape?.[k] ?? RANGES[k].def}
                onChange={(e) => onShapeValue(k, Number(e.target.value))}
                className="w-full"
                aria-label={partLabel(draft.species, k)}
              />
            </div>
          ))}
          <Button size="sm" variant="secondary" onClick={onResetShape} data-testid="sculpt-reset">Reset shape</Button>
          <ChipGroup label="Pattern" value={shape?.pattern ?? 'none'} onChange={onPattern} options={PATTERNS} />
        </div>
      )}

      {expanded && station === 'floor' && (
        <div className="space-y-3">
          <div role="group" aria-label="Add a move">
            <span className="label">Add a move</span>
            <div className="flex flex-wrap gap-2">
              {MOVES.map((m) => (
                <button key={m.id} type="button" className="chip" onClick={() => onTeach(m.id)} aria-label={`Add ${m.label}`}>
                  <span aria-hidden="true">{m.emoji}</span> {m.label}
                </button>
              ))}
            </div>
          </div>
          <ul className="flex flex-wrap gap-2" aria-label="Taught moves">
            {Array.from({ length: MAX_MOVES }, (_, i) => (
              <li key={i}>
                {moves[i] ? (
                  <button type="button" className="chip" onClick={() => onRemoveMove(i)} aria-label={`Remove move ${i + 1}: ${MOVES.find((m) => m.id === moves[i])?.label}`}>
                    {i + 1}. {MOVES.find((m) => m.id === moves[i])?.label} ✕
                  </button>
                ) : (
                  <span className="chip opacity-50">{i + 1}. empty</span>
                )}
              </li>
            ))}
          </ul>
          <ChipGroup label="Tempo" value={tempo} onChange={onTempo} options={TEMPOS} />
          <Button size="sm" onClick={onShowMe} disabled={moves.length === 0} data-testid="show-me-btn">{playing ? 'Dancing…' : 'Show me'}</Button>
        </div>
      )}

      {expanded && station === 'meadow' && (
        <div className="space-y-3">
          <TextField label="Name" value={draft.name} onChange={onName} maxLength={24} error={nameError} hint="Up to 24 letters." />
          <TextField label="Favourite saying" value={draft.catchphrase} onChange={onCatchphrase} maxLength={60} error={catchError} />
          <ChipGroup label="Personality" value={draft.personality} onChange={onPersonality} options={PERSONALITIES.map((p) => ({ id: p, label: p }))} />
          <ColorSwatches label="Body colour" value={draft.color} onChange={onColor} colors={PALETTE} />
          <Button onClick={onSave} data-testid="save-character">💾 Save my friend</Button>
        </div>
      )}

      {(station === 'nest' || station === 'tree') && <p className="text-sm text-lavender">{STATION_LABELS[station]}: use the 3D scene, or the Controls panel for a full keyboard list.</p>}
      <SpeciesHint species={draft.species} />
    </div>
  );
}

function SpeciesHint({ species }: { species: CharacterDraft['species'] }) {
  return <p className="sr-only" aria-live="off">{SPECIES.find((s) => s.id === species)?.label}</p>;
}
