# HALLOWONDER – Requirements

## 1. Product overview and objectives
HALLOWONDER is an immersive 3D web universe that shows children the happier side of Halloween: friendly ghosts, magical homes, creativity, kindness and family. Its Global Festival Explorer ("WonderMap") extends this to real celebrations around the world under the idea **"One World, Many Celebrations, Endless Happiness."**

Objectives
- O1. Joyful, safe, non-scary experience across eight integrated modules.
- O2. Accurate, sourced cultural learning, clearly separating fact from fiction.
- O3. Everything a child makes is saved and can be revisited.
- O4. Works on desktop, laptop, tablet and Android phones, with graceful degradation.

## 2. Audience and child-friendly design principles
Primary audience: children about 5–12, often with a grown-up nearby. Secondary: parents/educators.
- P1 No fear imagery, no competition, no timers, no punishment.
- P2 Short, warm sentences. Icons paired with words.
- P3 Large touch targets (≥ 48px), clear Back navigation everywhere.
- P4 Minimal data: nickname + avatar only.

## 3. Glossary
Explorer = child profile. Destination = a WonderMap place with a story experience. Celebration kind = `halloween-tradition | historical-festival | local-adaptation | distinct-festival`.

## 4. Functional requirements
EARS notation is used. "The system" is the HALLOWONDER web app.

### 4.1 Module 01 – WonderWorld
- R1.1 WHEN the app opens at `/`, the system SHALL show a 3D scene with a pumpkin village, floating particles, animated friendly ghosts, and an interactive portal.
- R1.2 WHEN the child activates the Enter portal or the Explore button, the system SHALL play a camera-dive transition and open the WonderWorld hub (`/world`); WHEN reduced motion is on, it SHALL cross-fade instead.
- R1.3 The hub SHALL present all eight modules as labelled entry points and the WonderMap gateway.
- R1.4 WHERE WebGL is unavailable or the device is low-power, the system SHALL show an illustrated 2D fallback with identical navigation.
- *Acceptance:* every module link on the hub navigates to a working module page; the Enter button works by mouse, touch and keyboard.

### 4.2 Module 02 – HappyHaunts
- R2.1 The system SHALL let an explorer create a character with name, species (ghost, pumpkin, bat, cat, cloud, dragon…), personality, colours, costume, accessory, expression and animation.
- R2.2 The system SHALL show a live 3D preview that updates as options change.
- R2.3 IF the name is empty or exceeds 24 characters or looks like contact information, THEN the system SHALL show a friendly validation message and not save.
- R2.4 The system SHALL save, edit, duplicate and delete characters; deleting SHALL require confirmation.
- R2.5 The system SHALL show a profile card per character and offer culture-inspired starter friends (imaginary creatures, not depictions of real communities).
- *Acceptance:* create → appears in list after reload → edit persists → delete removes.

### 4.3 Module 03 – PumpkinFamilies
- R3.1 The system SHALL create imaginary families with name, motto and a home (style, colour, location).
- R3.2 The system SHALL add parents, grandparents, siblings, friends and pets, each with name, trait and colour; members can be edited or removed.
- R3.3 The system SHALL render an interactive family tree whose nodes open a member profile.
- R3.4 The system SHALL generate a warm family introduction and offer positive family activities that can be marked done.
- R3.5 Families SHALL persist and be revisitable.

### 4.4 Module 04 – Dreamland Explorer
- R4.1 The system SHALL provide five fantasy locations (Pumpkin Town, Friendship Forest, Candy Castle, Moonlight Garden, Rainbow Cloud Village) with a 3D world map, unique 3D environments, discoverable objects, characters and location text.
- R4.2 WHEN a location is clicked the system SHALL animate a transition into its environment.
- R4.3 The Dreamland page SHALL also contain WonderMap (section 4.9).
- *Acceptance:* each of five locations opens, shows ≥ 3 discoverable objects; discoveries persist.

### 4.5 Module 05 – Kindness Carnival
- R5.1 The system SHALL offer daily, friendship, sharing, helping-imaginary-characters and appreciation activities.
- R5.2 WHEN an activity is completed the system SHALL show encouraging feedback and record it; there SHALL be no score ranking, timers or penalties.
- R5.3 The system SHALL award badges for gentle milestones and show progress as a growing lantern string.
- R5.4 Daily suggestion SHALL rotate by date and be re-doable.

### 4.6 Module 06 – Imagination Studio
- R6.1 The system SHALL provide a pumpkin designer, costume designer, magical-house decorator and character designer (shared with HappyHaunts).
- R6.2 Designs SHALL have names, SHALL be saved, edited and deleted, and SHALL appear in a personal gallery.
- R6.3 The studio SHALL offer destination-inspired decoration/costume sets.

### 4.7 Module 07 – Memory Garden
- R7.1 The system SHALL create memory cards (title, message, kind, mood, colour, optional destination).
- R7.2 Each memory SHALL grow a plant in a 3D garden; plants grow when watered (once per day each).
- R7.3 The system SHALL list, edit and delete memories, and celebrate creative achievements as garden lanterns.
- R7.4 Memories SHALL NOT be shared publicly.

### 4.8 Module 08 – WonderFest
- R8.1 The system SHALL provide a costume showcase (the explorer's characters/costumes in a parade), an interactive pumpkin festival, character performances, a decorated celebration environment, seasonal activities and celebration messages.
- R8.2 It SHALL include international showcases linked to WonderMap destinations.
- R8.3 Lights SHALL never flash more than three times per second and effects SHALL be toggleable.

### 4.9 WonderMap and Global Festival Explorer
- R9.1 The system SHALL render an interactive 3D globe from real GeoJSON country data (Natural Earth, public domain), rotatable and zoomable.
- R9.2 Destination markers SHALL be placed at verified real latitude/longitude and SHALL be clickable and keyboard accessible (a parallel list is provided).
- R9.3 WHEN a destination is chosen the globe SHALL animate to it, and the system SHALL show country information, festival name, celebration kind, dates, and city selection.
- R9.4 The system SHALL provide a flat MapLibre map (OpenStreetMap-compatible tiles + local GeoJSON) with the same markers; IF tiles fail to load THEN the local GeoJSON map SHALL remain usable and a notice SHALL appear.
- R9.5 The system SHALL provide a festival calendar built from destination data.
- R9.6 Return-to-globe navigation SHALL be available from every destination.
- R9.7 Map rendering SHALL be isolated from storytelling code.
- *Acceptance:* rotate (drag), zoom (wheel/pinch/buttons), select marker, select city, enter destination, return to globe, offline fallback message.

### 4.10 Destinations and Real Story Experience Engine
- R10.1 The system SHALL ship five destinations: London (UK), Dublin (Ireland), Salem (USA), Mexico (Día de Muertos), Tokyo (Japan).
- R10.2 Each destination SHALL be a data record with: destinationId, country, city, latitude, longitude, festivalName, festivalDateInformation, culturalDescription, historicalContext, narrative, environmentAssetReferences, interactiveActivities, verifiedSources (plus celebrationKind, cities, characters, discoveries).
- R10.3 Each experience SHALL follow seven stages: introduction, real context, local character, immersive environment, interactive discoveries, meaningful activity, positive conclusion.
- R10.4 Every statement SHALL be tagged `verified-fact`, `documented-practice`, `fictional-character` or `imaginary-scenario`. Factual items SHALL reference sources, with "Explore further" links.
- R10.5 Fiction SHALL never be shown as history. Fictional text is visually marked.
- R10.6 Each destination SHALL have a distinct 3D environment (architecture, props, lighting, ambient sound, animated characters).
- R10.7 Adding a destination SHALL require only a JSON file and an index entry (and optionally a registered scene).
- R10.8 Día de Muertos SHALL be presented as a distinct Mexican tradition, never as Halloween or a costume event. Salem history SHALL be accurate and not romanticise persecution.

### 4.11 Integration of global culture with modules
- R11.1 WonderWorld links to WonderMap; HappyHaunts offers destination-inspired creatures; PumpkinFamilies can place a family home at a destination; Kindness Carnival values are linked to destination activities; Studio sets are destination-inspired; Memory Garden can save discoveries from destinations; WonderFest has international showcases.

## 5. Authentication and profiles
- R12.1 The system SHALL support multiple explorer profiles per device (nickname + avatar only).
- R12.2 Creating a profile SHALL require a grown-up consent confirmation checkbox.
- R12.3 IF Firebase is configured THEN the system SHALL sign in with Firebase Anonymous Authentication and allow a parent to link an email/password; OTHERWISE it SHALL run in Local Demonstration Mode with a visible mode indicator.
- R12.4 A Grown-ups page SHALL show privacy information, allow exporting and deleting all data.

## 6. Data persistence
- R13.1 All creations, progress and memories SHALL persist through the `Repository` interface (localStorage or Firestore).
- R13.2 IF persistence fails THEN the system SHALL show an error toast and keep in-memory data.
- R13.3 Data SHALL be partitioned per explorer.

## 7. Responsive design
- R14.1 Layouts SHALL work from 360px to 1920px wide. Navigation collapses to a bottom/drawer menu on small screens.
- R14.2 Touch gestures SHALL drive globe and scenes.

## 8. Accessibility
- R15.1 Keyboard navigation, visible focus, semantic landmarks, skip link.
- R15.2 Text contrast ≥ 4.5:1 on UI panels; body text ≥ 16px.
- R15.3 `prefers-reduced-motion` SHALL stop non-essential animation and camera dives; a settings toggle SHALL also exist.
- R15.4 3D content SHALL have text alternatives (lists of locations/discoveries).
- R15.5 Sound is off by default with a visible toggle.

## 9. Performance
- R16.1 Routes are lazy-loaded; heavy libraries are separate chunks.
- R16.2 Canvas DPR is capped (≤ 1.5 desktop, ≤ 1.25 mobile); low-power devices get fewer particles and no shadows.
- R16.3 No external image/model dependencies; procedural geometry only.
- R16.4 A loading animation is shown while scenes mount.

## 10. Child safety and privacy
- R17.1 No chat, comments or public sharing. R17.2 No real names, emails, photos or location from children. R17.3 Free-text fields reject URLs, emails and phone-number patterns. R17.4 Privacy notice describes what is stored. R17.5 No claims of legal compliance are made.

## 11. Content
- R18.1 No placeholder text. R18.2 UI text is externalised for English and Tamil. R18.3 Content is inclusive and positive.

## 12. Kiro workflow
- R19.1 Kiro Powers and MCP integrations SHALL be inspected and documented in `docs/KIRO_ENVIRONMENT.md`; only genuinely useful ones are used.
- R19.2 Steering files and hooks SHALL exist.
