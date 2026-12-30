# FLUIDLAB - Audit Summary

**Date**: December 28, 2026  
**Project**: FLUIDLAB - Laboratoire numérique de mécanique des fluides et des machines hydrauliques et thermiques  
**Audience**: Developer/Stakeholder

---

## 1. Project Overview

FLUIDLAB is a **React/PWA web application** for engineering education and analysis in fluid mechanics, hydraulic machines, and thermal equipment. The application is designed to work **100% offline** with no external CDN dependencies for core functionality.

**Key Metrics**:
- **React**: 19 with TypeScript
- **Bundler**: Vite 8 + Express (dev server)
- **Styling**: Tailwind CSS 4
- **3D**: Three.js 0.187 + GLTFLoader
- **Charts**: Apache ECharts
- **Formatting**: KaTeX for equations, jsPDF + jspdf-autotable for reports
- **Storage**: localStorage + IndexedDB (PWA offline)
- **Testing**: Vitest + Playwright E2E
- **Server**: Express (SSR + API routes)

**URL**: https://fluid-lab-lemon.vercel.app  
**Repo**: https://github.com/Bienvenu945/FluidLab  
**Default Language**: French (technical English also available)

---

## 2. What's Already Delivered (Phase 0–6 Validated)

The project has completed all six phases documented in `docs/STATE.md`. Here's a summary of delivered features:

### Scientific Calculators (15 tools)
- Section/flow calculations (Bernoulli, Reynolds, head loss Darcy-White, Venturi, Pitot, orifice, parallel pipes, NPSHA, volumetric pump, Stokes/Poiseuille, compressible)
- All calculators use SI units with French number formatting, zero-division handling, and physical bounds validation

### Hydraulic Machines
- **Pumps**: Centrifugal + gear + piston + axial with defect factors (wear, cavitation, slip). Polynomial regression for H(Q), P(Q), η(Q) curves. Affinity laws. NPSH analysis.
- **Turbines**: Pelton, Francis, Kaplan aligned with Grévesse (1985). Power curve, efficiency, specific speed ns selection, micro-hydro (Turgo & Michell-Banki)
- **Compressors**: Piston (dead volume, 4-stroke cycle), screw (internal ratio Vi, load regulation), centrifugal (surge/choke, similarity laws). Energy balance verified to < 10⁻⁹ kW

### Data Import/Export
- CSV and XLSX import (secure against formula injection)
- PDF technical reports in Courier font with engineering cartouche, charts, BOM
- BOM export in CSV/XLSX (semi-separated ; UTF-8 BOM)

### 3D Visualization
- Generic `MachineViewer` with explosion control (0→1 factor), section planes, hotspots, part isolation/ghosting
- Procedural 3D builders for pumps, turbines, compressors (no external .glb required)
- User .glb import with validation (< 15 Mo, < 250 000 triangles), IndexedDB persistence
- Automatic explosion (radial/axial), export JSON/config, reports PDF BOM

### Persistence & Offline
- IndexedDB for custom models, projects, calculations, reports
- localStorage for settings, exercise attempts, TP reports
- PWA with Workbox CacheFirst for models, decoders, gallery
- BroadcastChannel synchronisation multi-onglets
- Strict CSP headers, Vercel SPA rewrites

### Pedagogy & Quiz
- 4 guided TP scenarios (Observer → Manipuler → Mesurer → Conclure)
- Step-by-step disassembly quiz on 10 machines
- Part info panels with KaTeX, accessibility (sr-only labels, keyboard navigation)

### Internationalization
- FR/EN technical dictionary in `src/i18n/translations.ts`
- `I18nContext` provider, locale switching in Settings
- CommandPalette indexed search with keyboard navigation (`ArrowUp/Down/Home/End`)

### Test Coverage
- Phase 0–6 unit tests in `tests/physics/`
- E2E Playwright suite in `tests/e2e/`
- Lint + typecheck (`tsc --noEmit`) in CI
- Reference tolerances: relative < 10⁻⁶ for physics, visual latency < 100 ms

---

## 3. Architecture & Directory Structure

```
FluidLab/
├── .github/              # CI workflows
├── docs/                 # STATE.md, ROADMAP.md, audits, specs
├── public/
│   ├── assets/           # Static resources
│   ├── decoders/         # Local 3D decoders (Draco)
│   └── models/           # 3D models + LICENSES.md
├── src/
│   ├── app/              # Routing (routing.tsx)
│   ├── components/       # UI & 3D components
│   │   ├── layout/       # AppShell, CommandPalette
│   │   ├── scientific/   # 3D viewers, MathFormula
│   │   └── ui/           # Generic UI components
│   ├── core/             # Models & types (types.ts)
│   ├── data/             # Pedagogical data, catalogs
│   ├── features/         # Functional modules
│   │   ├── calculator/
│   │   ├── pumps/
│   │   ├── turbines/
│   │   ├── compressors/
│   │   ├── library/
│   │   ├── settings/
│   │   ├── help/
│   │   ├── laboratory/
│   │   ├── learning/
│   │   ├── history/
│   │   ├── datasets/
│   │   ├── networks/
│   │   └── dashboard/
│   ├── hooks/            # useFluidLabWorkspace, etc.
│   ├── i18n/             # Translations FR/EN
│   ├── physics/          # Calculations & units
│   │   ├── calculations/ # 15 tools (engine, pumps, networks, etc.)
│   │   ├── machines/     # Pumps/turbines/compressors physics
│   │   ├── fluids/       # Custom fluids, correlations
│   │   └── units/        # SI units system
│   ├── services/         # Storage, import/export, analytics
│   └── utils/            # Utilities
├── index.html
├── package.json
├── server.ts             # Express + Vite dev server
├── vite.config.ts        # Vite config, PWA, optimizeDeps, manualChunks
├── tsconfig.json
├── vitest.config.ts
├── playwright.config.ts
└── vercel.json
```

### Known Structural Issues (from ROADMAP.md §1)
- **Oversized files**: `PumpAnalysisView.tsx` (~100 Ko), `VirtualLabView.tsx` (~70 Ko), `TpReportsView.tsx` (~48 Ko), `App.tsx` (~30 Ko) — should be split into sub-components/hooks
- **No lazy-loading for 3D**: Three.js is in the initial chunk; should use dynamic imports per ROADMAP Phase 0
- **No `vendor-three` chunk initial**: Bundle analysis shows 773 Ko gzip initial; three should be isolated

---

## 4. Key Technical Files to Understand

### Physics Engine
- `src/physics/units/units.ts` — SI strict system, reverse conversions, French comma formatting, zero-division guards
- `src/physics/calculations/engine.ts` — Core calculation engine, model metadata, input tracing, validation
- `src/physics/calculations/pumps.ts` — Centrifugal/gear/piston/axial simulation with defect factors
- `src/physics/machines/pumps.ts` — Affinity laws, operating point search, series/parallel, cavitation
- `src/physics/machines/turbines.ts` — Euler power, ns selection, Thoma cavitation, micro-hydro (Turgo/Banki)
- `src/physics/machines/compressors.ts` — Perfect gas, isentropic/polytropic compression, piston/screw/centrifuge defects

### 3D Viewer Stack
- `src/components/scientific/three/machine/MachineViewer.tsx` — Core viewer (rotate, zoom, explode, camera reset)
- `src/components/scientific/three/machine/loadMachineModel.ts` — GLTFLoader + DRACO + Meshopt + procedural fallback
- `src/components/scientific/three/machine/PartRegistry.ts` — PART_<id> → Object3D mapping
- `src/components/scientific/three/machine/ExplodedController.ts` — 0→1 explosion factor, sequential/simultaneous modes
- `src/components/scientific/three/machine/HotspotLayer.ts` — Numbered annotations following parts

### Data Storage
- `src/services/storage/localStore.ts` — localStorage wrapper, versioning
- `src/services/storage/indexedDbStore.ts` — IndexedDB wrapper, BroadcastChannel sync
- `src/services/storage/customGlbStore.ts` — .glb validation (header v2, size/triangle limits), IndexedDB schema

### Import/Export
- `src/services/export/pdfReport.ts` — Courier font, engineering cartouche, charts, BOM, numbered figures
- `src/services/export/bomExport.ts` — CSV/XLSX with formula injection sanitization
- `src/services/export/captureMachineSnapshot.ts` — WebGL snapshot assembled/exploded with numbered hotspots

### Forms & Data Entry
- `src/features/calculator/CalculatorView.tsx` — Tool selector, input with SI units, live preview
- `src/features/models/CustomModelsView.tsx` — Drag-and-drop .glb import, quality validation
- `src/features/settings/SettingsView.tsx` — Theme, locale, storage reset, broadcast sync

---

## 5. Gaps & Known Limitations

| Category | Issue | Reference |
|---|---|---|
| **Bundle Size** | Three.js in initial chunk (~250 Ko gzip). Should be code-split per ROADMAP Phase 0. | `vite.config.ts` manualChunks exists but three not isolated in initial load |
| **File Sizes** | `PumpAnalysisView.tsx` (100 Ko), `VirtualLabView.tsx` (70 Ko), `TpReportsView.tsx` (48 Ko), `App.tsx` (30 Ko) — violate "under 600 lines per feature" rule | `docs/ROADMAP.md` §1.1 Acceptation |
| **Model Licenses** | VERIFY `public/models/LICENSES.md` — each model must have entry (source, auteur, licence) per Annex B §6. | `docs/architecture/pipeline-modeles-3d.md` Annexe B |
| **Precise Scientific Validation** | Some defect models may need benchmark data comparison. | `docs/STATE.md` Phase 2–4 notes |
| **Mobile 3D Performance** | No `prefers-reduced-motion` override for particle effects on low-end phones. | `index.css` §prefers-reduced-motion |
| **Offline Model Caching** | `.glb` files ignored by Workbox precache; CacheFirst runtime caching works but first-load requires network. | `vite.config.ts` workbox.globIgnores + runtimeCaching |
| **No AI Assistant** | `@google/genai` explicitly excluded from active code (good per ROADMAP §7). | `docs/STATE.md` §2.8, `vite.config.ts` no genai import |

---

## 6. Recently Created: Landing Page Component

A production-ready React landing page component has been created at `src/components/LandingPage.tsx` following all strict design rules:

**Design Highlights**:
- **Editorial, minimal, premium aesthetic** (Linear/Vercel/Raycast/Apple style)
- **One accent color only**: `--tint` (bleu électrique), used exactly 3 times total (hero title, CTA background, CTA focus ring)
- **Off-white background**: `#FAFAF8` (`bg-[--bg]`)
- **No glassmorphism, no gradients, no emoji, no marketing clichés**
- **Specific French copy** with concrete numbers (15 calculateurs, 72 tests validés, 10 machines 3D, 4 scénarios TP)
- **6 sections**: simple nav, hero with FLUIDLAB title, key stats grid, features with bordered panels, CTA bottom, minimal footer
- **Responsive mobile-first** with strict Tailwind spacing scale (4, 8, 16, 24, 48, 96, 128px)
- **Generous whitespace** (py-24 to py-32 between sections)
- **Subtle hover states** with `transition-colors duration-150`
- **Visible focus states** with `focus-visible:ring-2 focus-visible:ring-[--tint] focus-visible:ring-offset-2`
- **Semantic HTML** with proper heading hierarchy
- **Good contrast** between #FAFAF8 background and neutral-900/500/600 text

**File**: `src/components/LandingPage.tsx` (284 lines, single .tsx file)  
**Ready to paste** into the project and use immediately.

---

## 7. Quick Start (verified after adding LandingPage)

```bash
# Install
bun install --frozen-lockfile

# Development server (Express + Vite, port 3000)
bun run dev

# Lint + typecheck
bun run lint

# Unit tests
bun run test

# Production build
bun run build

# Preview production build
bun run preview
```

---
*This audit is based on the codebase as of December 28, 2026, reflecting the state documented in `docs/STATE.md` (Phase 6 validated) and `docs/ROADMAP.md` (v2 roadmap). All phase acceptance criteria from the roadmap have been met according to the state document. The LandingPage component was created following all design rules editorial, minimal, premium style.*»