import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PageShell } from '@/components/layout/PageShell';
import { Button, LinkButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { Reveal } from '@/components/ui/Reveal';
import { CostumeStage, HouseStage, PumpkinStage, type CostumeDesign, type HouseDesign, type PumpkinDesign } from '@/three/previews';
import { CostumeEditor, HouseEditor, PumpkinEditor } from './editors';
import { INSPIRATION_SETS } from '@/content/studio';
import { SPECIES } from '@/content/characters';
import { useApp } from '@/store/useApp';
import { useAmbient } from '@/three/useAmbient';
import type { Creation, CreationKind } from '@/types';

type Tab = 'gallery' | CreationKind | 'character';
const TABS: { id: Tab; label: string; emoji: string }[] = [
  { id: 'gallery', label: 'My gallery', emoji: '🖼️' },
  { id: 'pumpkin', label: 'Pumpkin designer', emoji: '🎃' },
  { id: 'costume', label: 'Costume designer', emoji: '🎭' },
  { id: 'house', label: 'Magical house', emoji: '🏡' },
  { id: 'character', label: 'Character designer', emoji: '👻' },
];
const KIND_EMOJI: Record<CreationKind, string> = { pumpkin: '🎃', costume: '🎭', house: '🏡' };

function CreationView({ c }: { c: Creation }) {
  if (c.kind === 'pumpkin') return <PumpkinStage design={c.params as unknown as PumpkinDesign} className="h-80" />;
  if (c.kind === 'costume') return <CostumeStage design={c.params as unknown as CostumeDesign} className="h-96" />;
  return <HouseStage design={c.params as unknown as HouseDesign} className="h-80" />;
}

function Thumb({ c }: { c: Creation }) {
  const p = c.params as Record<string, string>;
  const bg = p.color ?? '#b9a4ff';
  return (
    <span className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl border-4 border-white text-4xl shadow" style={{ background: bg }} aria-hidden="true">
      {KIND_EMOJI[c.kind]}
    </span>
  );
}

export default function Studio() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) ?? 'gallery';
  const inspiration = params.get('set') ?? undefined;
  const creations = useApp((s) => s.creations);
  const characters = useApp((s) => s.characters);
  const remove = useApp((s) => s.remove);
  const toast = useApp((s) => s.toast);
  const [editing, setEditing] = useState<Creation | null>(null);
  const [view, setView] = useState<Creation | null>(null);
  const [del, setDel] = useState<Creation | null>(null);
  useAmbient('wonder');

  const go = (t: Tab, extra?: Record<string, string>) => {
    setEditing(null);
    setParams({ tab: t, ...(extra ?? {}) });
  };

  const afterSave = () => {
    setEditing(null);
    go('gallery');
  };
  const editorKey = editing?.id ?? `new-${tab}-${inspiration ?? ''}`;

  return (
    <PageShell moduleId="studio" subtitle="Design pumpkins, costumes and magical houses. Mix colours, decorations and ideas from places around the world." actions={<span className="rounded-full bg-white/60 px-4 py-2 font-bold" style={{ color: '#352080' }}>{creations.length} creations · {characters.length} characters</span>}>
      <div role="tablist" aria-label="Studio" className="mb-5 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => go(t.id)} className={`btn btn-sm ${tab === t.id ? 'btn-primary' : 'btn-ghost'}`} data-testid={`studio-tab-${t.id}`}>
            <span aria-hidden="true">{t.emoji}</span> {t.label}
          </button>
        ))}
      </div>

      {tab === 'gallery' && (
        <section aria-labelledby="gal">
          <h2 id="gal" className="sr-only">My gallery</h2>
          {creations.length === 0 && characters.length === 0 ? (
            <EmptyState emoji="🖼️" title="Your gallery is waiting" text="Design a pumpkin, a costume or a magical house and it will appear here for you to enjoy and edit any time." action={<div className="flex flex-wrap justify-center gap-3"><Button onClick={() => go('pumpkin')}>🎃 Design a pumpkin</Button><Button variant="secondary" onClick={() => go('costume')}>🎭 Design a costume</Button></div>} />
          ) : (
            <>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="gallery">
                {creations.map((c, i) => (
                  <li key={c.id}>
                    <Reveal delay={i * 0.03}>
                      <article className="panel flex h-full flex-col gap-3 p-4" aria-label={c.name}>
                        <div className="flex items-center gap-3">
                          <Thumb c={c} />
                          <div className="min-w-0">
                            <h3 className="truncate text-xl font-extrabold text-ink">{c.name}</h3>
                            <p className="text-sm font-semibold capitalize text-violet">{c.kind}{c.inspiredBy ? ` · ${INSPIRATION_SETS.find((s) => s.id === c.inspiredBy)?.label ?? c.inspiredBy}` : ''}</p>
                          </div>
                        </div>
                        <div className="mt-auto flex flex-wrap gap-2">
                          <Button size="sm" variant="secondary" onClick={() => setView(c)}>👀 View in 3D</Button>
                          <Button size="sm" variant="secondary" onClick={() => { setEditing(c); setParams({ tab: c.kind }); }}>✏️ Edit</Button>
                          <Button size="sm" variant="danger" onClick={() => setDel(c)} aria-label={`Delete ${c.name}`}>🗑️</Button>
                        </div>
                      </article>
                    </Reveal>
                  </li>
                ))}
                {characters.map((c) => (
                  <li key={c.id}>
                    <article className="panel flex h-full flex-col gap-3 p-4" aria-label={c.name}>
                      <div className="flex items-center gap-3">
                        <span className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl border-4 border-white text-4xl shadow" style={{ background: c.color }} aria-hidden="true">{SPECIES.find((s) => s.id === c.species)?.emoji}</span>
                        <div className="min-w-0"><h3 className="truncate text-xl font-extrabold text-ink">{c.name}</h3><p className="text-sm font-semibold text-violet">character</p></div>
                      </div>
                      <LinkButton to="/happyhaunts" size="sm" variant="secondary" className="mt-auto">Open in HappyHaunts</LinkButton>
                    </article>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      {tab === 'pumpkin' && <PumpkinEditor key={editorKey} initial={editing?.kind === 'pumpkin' ? editing : null} inspiration={inspiration} onSaved={afterSave} onCancel={editing ? afterSave : undefined} saveLabel={editing ? '💾 Save changes' : '💾 Save to gallery'} />}
      {tab === 'costume' && <CostumeEditor key={editorKey} initial={editing?.kind === 'costume' ? editing : null} inspiration={inspiration} onSaved={afterSave} onCancel={editing ? afterSave : undefined} saveLabel={editing ? '💾 Save changes' : '💾 Save to gallery'} />}
      {tab === 'house' && <HouseEditor key={editorKey} initial={editing?.kind === 'house' ? editing : null} inspiration={inspiration} onSaved={afterSave} onCancel={editing ? afterSave : undefined} saveLabel={editing ? '💾 Save changes' : '💾 Save to gallery'} />}
      {tab === 'character' && (
        <EmptyState emoji="👻" title="Character designer lives in HappyHaunts" text="Characters share their own special workshop, with expressions, costumes and favourite moves. Anything you create there also shows up in your gallery." action={<Link to="/happyhaunts?new=1" className="btn btn-primary" data-testid="open-character-designer">Open the character designer</Link>} />
      )}

      <Modal open={!!view} title={view?.name ?? ''} onClose={() => setView(null)} wide>{view && <CreationView c={view} />}</Modal>
      <ConfirmDialog open={!!del} title={`Remove “${del?.name}”?`} message="This creation will be removed from your gallery." onCancel={() => setDel(null)} onConfirm={async () => { if (del && (await remove('creations', del.id))) toast('info', 'The creation was removed.'); setDel(null); }} />
    </PageShell>
  );
}
