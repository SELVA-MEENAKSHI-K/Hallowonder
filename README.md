# 🎃 HALLOWONDER – The Happier Side of Halloween

<p align="center">
  <img src="https://github.com/user-attachments/assets/ea51d27c-1c7f-425c-addf-e251332d0c0c" width="100%" alt="HALLOWONDER Project Preview" />
</p>

<p align="center">
  <strong>One World, Many Celebrations, Endless Happiness.</strong>
</p>

<p align="center">
  An immersive, child-friendly 3D web universe where friendly ghosts, pumpkin families, kindness, creativity, and global celebrations come together.
</p>

---

## 🌟 About the Project

**HALLOWONDER** transforms the traditional Halloween experience into a positive, creative, and interactive 3D universe designed especially for children.

Explore magical environments, meet friendly characters, discover cultural celebrations, participate in kindness activities, and create wonderful memories.

The project also features **WonderMap**, an interactive globe that introduces how communities around the world celebrate, remember, and share happiness.

## 🖼️ Project Preview

<p align="center">
  <img src="https://github.com/user-attachments/assets/e851aace-73c0-4e01-8fec-65f3da801a31" width="100%" alt="HALLOWONDER 3D World Preview" />
</p>

<p align="center">
  <img src="https://github.com/user-attachments/assets/25ad5043-ac43-4a20-8969-0cae1016e57d" width="100%" alt="HALLOWONDER Interface Preview" />
</p>

---

## ✨ The Eight Interactive Modules

| No. | Module | Description |
|---|---|---|
| 01 | **WonderWorld** | Explore a 3D landing village, magical portal, and seven interactive doorways. |
| 02 | **HappyHaunts** | Create, edit, copy, and delete friendly Halloween characters with live 3D previews. |
| 03 | **PumpkinFamilies** | Create imaginary families, explore homes, build family trees, and enjoy positive activities. |
| 04 | **Dreamland Explorer** | Discover five fantasy lands, WonderMap, a 3D globe, and a global festival calendar. |
| 05 | **Kindness Carnival** | Participate in friendship, sharing, helping, and appreciation activities. |
| 06 | **Imagination Studio** | Design pumpkins, costumes, and houses with a personal creative gallery. |
| 07 | **Memory Garden** | Transform personal memory cards into a growing 3D garden with achievement lanterns. |
| 08 | **WonderFest** | Experience costume showcases, pumpkin festivals, performances, and world celebrations. |

---

## 🌍 WonderMap – Explore Global Celebrations

WonderMap introduces children to different cultures and traditions through interactive destinations.

### Featured Destinations

- 🇬🇧 London – United Kingdom
- 🇮🇪 Dublin – Ireland
- 🇺🇸 Salem – United States
- 🇲🇽 Mexico – Día de Muertos
- 🇯🇵 Tokyo – Japan

Each destination includes:

- Dedicated procedural 3D environments.
- Ambient sounds and interactive objects.
- Fictional local characters.
- Educational activities.
- Sourced cultural facts and documented traditions.

**Important:** Día de Muertos is represented as its own cultural tradition and is not treated as Halloween.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 18, TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS v4 |
| 3D Development | Three.js, React Three Fiber, Drei |
| Animations | Framer Motion, GSAP |
| Maps | MapLibre GL JS |
| Routing | React Router |
| State Management | Zustand |
| Backend / Cloud | Firebase Authentication, Firestore |
| Data Storage | LocalStorage / Firestore |
| Development Assistant | Kiro IDE |

---

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm
- Git

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/SELVA-MEENAKSHI-K/Hallowonder.git
```

**2. Navigate to the project directory**

```bash
cd Hallowonder
```

**3. Install dependencies**

```bash
npm install
```

**4. Start the development server**

```bash
npm run dev
```

**5. Open the application**

```text
http://localhost:5173
```

No Firebase configuration is required for Local Demonstration Mode.

---

## 📜 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Typecheck and create production build |
| `npm run preview` | Preview the production build |
| `npm run typecheck` | Run TypeScript checks |
| `npm test` | Execute unit tests |
| `npm run validate:content` | Validate destination content |
| `npm run e2e` | Run browser end-to-end tests |

---

## 🔥 Firebase Configuration (Optional)

HALLOWONDER supports optional cloud synchronization through Firebase.

To enable it:

1. Create a Firebase project.
2. Enable Anonymous and Email/Password Authentication.
3. Create a Firestore database.
4. Copy `.env.example` to `.env.local`.
5. Configure the six `VITE_FIREBASE_*` environment variables.
6. Deploy the Firestore security rules.
7. Restart the development server.

**Note:** Firebase integration is implemented and type-checked but has not yet been verified against a live Firebase project.

Without Firebase configuration, the application runs in Local Demonstration Mode using browser `localStorage`.

---

## 🛡️ Child Safety, Privacy & Accessibility

HALLOWONDER is designed with child-friendly interactions and privacy-conscious features.

- Nickname and emoji avatar only.
- Grown-up consent checkbox.
- No public chat or comments.
- Text fields reject links, email addresses, and phone numbers.
- Privacy summary and data download options.
- Delete-all-data option.
- Keyboard navigation and focus indicators.
- Reduced-motion support.
- Sound disabled by default.
- 2D fallback when WebGL is unavailable.

**Disclaimer:** This project does not claim compliance with COPPA, GDPR-K, or any other privacy law. It has not undergone a formal compliance audit.

---

## 🌐 Map Data & Network Usage

- Natural Earth 110m country polygons are stored locally.
- The globe works offline using local GeoJSON data.
- The flat map uses OpenStreetMap-compatible raster tiles.
- A fallback notice appears if map tiles are unavailable.

For heavy traffic, configure your own map tile provider using `VITE_MAP_TILES_URL`.

---

## 🌏 Languages

- English – Complete UI translations.
- Tamil – Starter translations with English fallback.

The content model supports future per-field translations.

---

## ⚠️ Known Limitations

- Tamil translations currently cover only selected interface elements.
- Firebase cloud mode requires live-project verification.
- 3D assets are procedural and stylized rather than photorealistic.
- Audio is synthesized rather than recorded music.
- Software-rendered browsers may experience slower performance on complex 3D pages.

---

## 🤖 Built with Kiro

Kiro IDE supported the development workflow through structured planning, AI-assisted coding, project instructions, and development automation.

The project explores concepts including:

- Spec-Driven Development
- Steering
- Hooks
- MCP Integration
- AI-Assisted Coding
- Agentic Development
- Kiro Powers

---

## 📄 License

This project is licensed under the **MIT License**.

See the [LICENSE](LICENSE) file for details.

---

## 👩‍💻 Developer

**Selva Meenakshi K**

B.Sc. Computer Science  
Thiagarajar College of Arts and Science, Madurai

GitHub: [SELVA-MEENAKSHI-K](https://github.com/SELVA-MEENAKSHI-K)

---

<p align="center">
  🎃 <strong>HALLOWONDER</strong>
  <br />
  <em>Making Halloween Happier, One Wonder at a Time!</em>
</p>
