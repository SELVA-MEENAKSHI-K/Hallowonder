# HALLOWONDER – Product Steering

**Name:** HALLOWONDER – The Happier Side of Halloween
**Tagline for the globe:** One World, Many Celebrations, Endless Happiness.

## Vision
A positive, imaginative 3D universe for children. Ghosts are friends, haunted houses are magical homes, dark forests are friendship forests. The globe shows how different communities celebrate, remember and share happiness.

## Hard rules (never violate)
- No horror, blood, violence, jump scares or dark psychological themes. Midnight blue is only a sky colour.
- No competitive pressure: no leaderboards, punishments, stressful timers or aggressive scoring.
- No public messaging, no chat, no sharing of children's personal details. Nicknames only, never real names, no email for children.
- Do not claim every country celebrates Halloween. Every destination carries a **celebration kind**: `halloween-tradition`, `historical-festival`, `local-adaptation` or `distinct-festival`. Día de Muertos is `distinct-festival` and must never be called Halloween.
- Salem history is told accurately and age-appropriately; never romanticise the 1692 trials or persecution.
- Fiction is labelled as fiction. Factual statements carry source references.
- Do not claim legal compliance (COPPA, GDPR-K, etc.). Describe the privacy measures actually implemented.

## Modules
01 WonderWorld (gateway), 02 HappyHaunts (characters), 03 PumpkinFamilies, 04 Dreamland Explorer (fantasy places + WonderMap global explorer), 05 Kindness Carnival, 06 Imagination Studio, 07 Memory Garden, 08 WonderFest.

## Content rules
Original, warm, short sentences, inclusive. No placeholder text. UI strings go through `src/lib/i18n.ts` (English and Tamil ready). Destination content lives in `public/content/destinations/*.json`, never in React components.
