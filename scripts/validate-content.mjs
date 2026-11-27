// Validates destination content. Run: npm run validate:content  (add --online to also check that source URLs respond)
import { readFileSync, existsSync } from 'node:fs';

const dir = 'public/content/destinations';
const KINDS = ['verified-fact', 'documented-practice', 'fictional-character', 'imaginary-scenario'];
const CELEBRATION = ['halloween-tradition', 'historical-festival', 'local-adaptation', 'distinct-festival'];
const ACTIVITY_TYPES = ['wonder-quiz', 'decorate', 'costume', 'remember', 'lantern'];
const FORBIDDEN = [/lorem ipsum/i, /coming soon/i, /\bTODO\b/, /\bgore\b/i, /\bblood/i, /\bmurder/i, /jump scare/i];
const errors = [];
const warn = [];
const err = (id, msg) => errors.push(`[${id}] ${msg}`);

const index = JSON.parse(readFileSync(`${dir}/index.json`, 'utf8'));
if (!Array.isArray(index.destinations) || !index.destinations.length) err('index', 'destinations must be a non-empty array');

const urls = [];
const seenIds = new Set();

for (const id of index.destinations) {
  const path = `${dir}/${id}.json`;
  if (!existsSync(path)) {
    err(id, `file missing: ${path}`);
    continue;
  }
  let d;
  try {
    d = JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    err(id, `invalid JSON: ${e.message}`);
    continue;
  }
  if (d.destinationId !== id) err(id, `destinationId "${d.destinationId}" must match file name`);
  if (seenIds.has(d.destinationId)) err(id, 'duplicate destinationId');
  seenIds.add(d.destinationId);

  for (const f of ['country', 'countryCode', 'city', 'festivalName', 'celebrationKind', 'celebrationKindNote', 'culturalDescription', 'historicalContext', 'narrative', 'environmentAssetReferences', 'discoveries', 'interactiveActivities', 'verifiedSources', 'festivalDateInformation', 'cities'])
    if (d[f] === undefined || d[f] === null || d[f] === '') err(id, `missing field ${f}`);

  const inRange = (lat, lon) => Number.isFinite(lat) && Number.isFinite(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
  if (!inRange(d.latitude, d.longitude)) err(id, 'latitude/longitude out of range');
  if (!CELEBRATION.includes(d.celebrationKind)) err(id, `celebrationKind must be one of ${CELEBRATION}`);
  for (const c of d.cities ?? []) if (!inRange(c.latitude, c.longitude)) err(id, `city ${c.name} coordinates out of range`);
  if (!(d.cities ?? []).some((c) => c.primary)) err(id, 'one city must be primary');

  const sourceIds = new Set((d.verifiedSources ?? []).map((s) => s.id));
  if (sourceIds.size !== (d.verifiedSources ?? []).length) err(id, 'duplicate source ids');
  for (const s of d.verifiedSources ?? []) {
    if (!/^https?:\/\//.test(s.url)) err(id, `source ${s.id} has an invalid url`);
    if (!s.title || !s.publisher) err(id, `source ${s.id} needs title and publisher`);
    urls.push([id, s.id, s.url]);
  }

  const checkStatement = (st, where) => {
    if (!st || typeof st.text !== 'string' || !st.text) return err(id, `${where}: statement needs text`);
    if (!KINDS.includes(st.kind)) err(id, `${where}: invalid kind ${st.kind}`);
    if ((st.kind === 'verified-fact' || st.kind === 'documented-practice') && !(st.sourceIds && st.sourceIds.length)) err(id, `${where}: factual statement needs sourceIds`);
    for (const sid of st.sourceIds ?? []) if (!sourceIds.has(sid)) err(id, `${where}: unknown source id ${sid}`);
  };
  (d.culturalDescription ?? []).forEach((s, i) => checkStatement(s, `culturalDescription[${i}]`));
  (d.historicalContext ?? []).forEach((s, i) => checkStatement(s, `historicalContext[${i}]`));

  if ((d.discoveries ?? []).length < 3) err(id, 'needs at least 3 discoveries');
  const dIds = new Set();
  for (const o of d.discoveries ?? []) {
    if (dIds.has(o.id)) err(id, `duplicate discovery id ${o.id}`);
    dIds.add(o.id);
    if (!Array.isArray(o.position) || o.position.length !== 3) err(id, `discovery ${o.id} needs position [x,y,z]`);
    if (!!o.fact === !!o.imaginary) err(id, `discovery ${o.id} must have exactly one of fact / imaginary (keep fact and fiction separate)`);
    if (o.fact) checkStatement(o.fact, `discovery ${o.id}`);
  }
  const chars = d.narrative?.characters ?? [];
  if (!chars.length) err(id, 'narrative needs a character');
  for (const c of chars) {
    if (c.kind !== 'fictional-character') err(id, `character ${c.id} must be marked fictional-character`);
    if (!c.lines?.length) err(id, `character ${c.id} needs lines`);
  }
  for (const f of ['title', 'introduction', 'contextIntro', 'characterIntro', 'environmentIntro', 'discoveryIntro', 'activityIntro', 'conclusion'])
    if (!d.narrative?.[f]) err(id, `narrative.${f} missing`);

  if (!(d.interactiveActivities ?? []).length) err(id, 'needs at least one activity');
  for (const a of d.interactiveActivities ?? []) {
    if (!ACTIVITY_TYPES.includes(a.type)) err(id, `activity ${a.id}: invalid type ${a.type}`);
    if (a.type === 'wonder-quiz')
      for (const q of a.config.questions ?? []) {
        if (!q.options?.some((o) => o.correct)) err(id, `quiz ${a.id}: question needs a correct option`);
        for (const sid of q.sourceIds ?? []) if (!sourceIds.has(sid)) err(id, `quiz ${a.id}: unknown source ${sid}`);
      }
  }
  for (const c of d.festivalDateInformation?.calendar ?? [])
    if (!(c.month >= 1 && c.month <= 12 && c.day >= 1 && c.day <= 31)) err(id, `calendar entry "${c.label}" has an invalid date`);

  const text = JSON.stringify(d);
  for (const re of FORBIDDEN) if (re.test(text)) err(id, `forbidden content pattern ${re}`);

  // Cultural guardrails
  if (id === 'mexico') {
    if (d.celebrationKind !== 'distinct-festival') err(id, 'Día de Muertos must be a distinct-festival');
    if (/halloween/i.test(d.festivalName)) err(id, 'Día de Muertos festivalName must not mention Halloween');
    if (!/not Halloween/i.test(d.celebrationKindNote)) err(id, 'celebrationKindNote must say it is not Halloween');
  }
  if (id === 'salem' && !/injustice|innocent/i.test(text)) err(id, 'Salem history must state the accused were innocent / the trials unjust');
}

if (process.argv.includes('--online')) {
  for (const [id, sid, url] of urls) {
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 15000);
      const res = await fetch(url, { method: 'GET', redirect: 'follow', signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0 HALLOWONDER-validator' } });
      clearTimeout(t);
      if (res.status >= 400) warn.push(`[${id}] source ${sid} responded ${res.status}: ${url}`);
    } catch (e) {
      warn.push(`[${id}] source ${sid} not reachable (${e.name}): ${url}`);
    }
  }
}

warn.forEach((w) => console.warn('WARN', w));
if (errors.length) {
  errors.forEach((e) => console.error('ERROR', e));
  console.error(`\n${errors.length} content error(s).`);
  process.exit(1);
}
console.log(`Content OK: ${index.destinations.length} destinations, ${urls.length} sources.`);
