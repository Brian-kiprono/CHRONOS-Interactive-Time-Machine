# Chronos — Interactive Time Machine

An interactive 3D time-travel museum experience built with React, TypeScript, Tailwind CSS, and Three.js. Explore six living historical environments anchored around a mechanical **Chronosphere** astrolabe observatory, inspect curated 3D artifacts, and experience dynamic skies, lighting, fog, and procedural soundscapes.

## Features

- **3D Chronosphere Time Machine**: Multi-part procedural astrolabe featuring a stepped octagonal compass plinth, curved flux pylons, three orthogonal rotating gimbal rings, involute spur gears, optical glass containment, and custom GLSL singularity and temporal warp vortex shaders.
- **Six Animated Historical Eras**:
  1. **Late Cretaceous Dawn (`c. 66,000,000 BCE`)** — Volcanic fern basin, basalt boulders, magma vent, and circling pterosaurs.
  2. **Ancient Egypt (`c. 2560 BCE`)** — Great Pyramids on the desert horizon, animated Nile oasis ripples, swaying date palms, and flickering braziers.
  3. **Classical Mediterranean (`c. 120 CE`)** — Fluted Corinthian colonnade, cypress grove, and glowing forum oil braziers.
  4. **Renaissance Florence (`c. 1504 CE`)** — Tuscan courtyard loggia, Brunelleschi's cupola silhouette, and an inventor's atelier.
  5. **Industrial Revolution (`c. 1889 CE`)** — Victorian brick smokestacks, rotating cast-iron flywheel, and gas streetlamps.
  6. **Orbital Horizon (`c. 2145 CE`)** — Lunar crater terrace, Earthrise sphere, rotating orbital ring habitat, and solar-sail terraces.
- **Interactive Artifacts & Museum Dossiers**: Click any 3D artifact or projected beacon (18 era artifacts plus the Chronosphere itself) to glide the camera into focus and open its accession placard with date, material, dimensions, provenance, and historical impact.
- **Temporal Warp Transitions & Atmosphere**: Custom GLSL sky dome, horizon-matched exponential fog, three-point era lighting, and adaptive weather particles (ash, desert sand, embers, pollen, steam, and starlight) that transition smoothly between periods.
- **Procedural Web Audio Soundscape**: Synthesized era-tuned harmonic drones, clockwork ticks, artifact inspection chimes, and warp transition sweeps with zero external audio assets.
- **Zero-404 Procedural Assets**: All textures, dials, hieroglyphic tablets, folios, and geometries are generated procedurally in code.

## Controls

- **Orbit / Pan / Zoom**: Drag to orbit, right-drag to pan, scroll to zoom around any era.
- **Timeline Navigation**: Click eras in the bottom Timeline Dock or press `←` / `→` arrow keys.
- **Inspect Objects**: Click any 3D artifact, projected marker, or the quick-picker buttons in the dock. Press `Escape` to return to the era overview.
- **Time Flow**: Pause (`0×`), normal (`1×`), or accelerate (`3×`) mechanical and environmental animations.
- **Cinema Mode**: Press `H` or click **Hide Controls** in the top bar for an unobstructed viewport.

## Getting Started

### Prerequisites

- Node.js 20+

### Installation & Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Type Checking & Production Build

```bash
npm run lint
npm run build
```

## Tech Stack

- **Framework**: React 19, TypeScript, Vite
- **3D & Shaders**: Three.js (`OrbitControls`, `RoomEnvironment`, custom GLSL shaders, procedural `CanvasTexture` bank)
- **Styling & Icons**: Tailwind CSS v4, Lucide React
- **Audio**: Web Audio API procedural synthesizer

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
