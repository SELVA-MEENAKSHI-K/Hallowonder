import { ACCESSORIES, COSTUMES } from '@/content/characters';

/** What a friend wears: one costume and one accessory at a time, as it always has been. */
export interface Outfit {
  costume: string;
  accessory: string;
}

const costumeIds = COSTUMES.map((c) => c.id);
const accessoryIds = ACCESSORIES.map((a) => a.id);

/** Puts a costume on, or takes it off if it is already on. An unknown id changes nothing. */
export function toggleCostume(o: Outfit, id: string): Outfit {
  if (!costumeIds.includes(id)) return o;
  return { ...o, costume: id === o.costume ? 'none' : id };
}

export function toggleAccessory(o: Outfit, id: string): Outfit {
  if (!accessoryIds.includes(id)) return o;
  return { ...o, accessory: id === o.accessory ? 'none' : id };
}

const labelOf = (list: { id: string; label: string }[], id: string) => list.find((x) => x.id === id)?.label ?? id;

/** For the live region: "Wizard hat on", "Hero cape off". */
export function announceWear(kind: 'costume' | 'accessory', id: string, on: boolean): string {
  const label = labelOf(kind === 'costume' ? COSTUMES : ACCESSORIES, id);
  return `${label} ${on ? 'on' : 'off'}`;
}
