# Rubik's Cube Studio

> 🌐 **Languages**: [简体中文](./README.md) · **English**
>
> 🚀 **Live demo**: <https://chen970701.github.io/rubiks-cube-studio/>

3D Rubik's cube simulator · practice tool · automatic solver.

Supports 2×2 and 3×3; the underlying architecture can be extended to 4×4 / 5×5.

## Getting started

```bash
npm install
npm run dev        # dev server, http://localhost:5173 by default
npm run build      # type check + production build
npm run preview    # preview the production build
npm test           # run the full automated test suite
npm run typecheck  # type check only
```

## Features

**Interface language**
- Chinese (default) and English, switchable from the top navigation bar or the settings dialog
- The choice is remembered in LocalStorage and applies immediately — including toasts, errors and
  messages produced inside the solver Web Worker

**3D cube**
- A real Three.js model: 2×2 has 8 corner pieces / 24 stickers, 3×3 has 26 cubies / 54 stickers
- Standard colors: U white · D yellow · F green · B blue · R red · L orange
- Free camera: drag empty space to orbit, wheel to zoom, middle-drag to pan, double-click to reset;
  plus Default / Front / Top / Right presets
- Dragging on the cube surface turns the corresponding layer (raycaster + logical axis resolution),
  **outer layers and middle layers are both supported**

**Controls**
- Keyboard: R L U D F B clockwise, Shift + key counter-clockwise; M E S middle layers (3×3 only);
  Space for the timer, Z / Y undo / redo, Esc to cancel
- Panel buttons: clockwise / counter-clockwise / 180° for the six faces and for M E S,
  undo / redo, reset, and an algorithm input box

**Scramble & solve**
- Random legal scrambles (2×2 defaults to 11–20 moves, 3×3 to 20–25, configurable), never turning the
  same face twice in a row and never three moves on the same axis in a row
- 2×2: IDA* + pruning tables (corner permutation 5040 × orientation 729 coordinates, precomputed by BFS),
  solutions ≤ 11 moves
- 3×3: Kociemba Two-Phase (vendored from cubejs@1.3.2, MIT)
- Solving runs in a Web Worker; the result is applied to a copy of the state and verified to be
  solved before it is ever played back — a failed verification rejects playback
- Middle-layer turns move the centers, while Kociemba assumes fixed centers: before solving, the centers
  are normalized by a whole-cube rotation (the unique one among the 24 rotations), and every move of the
  solution is then **conjugated** back into the user's coordinate system, so the view never jumps
- Note: after middle-layer turns the centers may no longer be in their initial positions. "Solved" then
  means **every face is a single color** (the centers decide which color faces where), so the cube may
  come back solved in a rotated orientation — for example with white not on top

**Playback**
- One-click auto solve, step-by-step playback (previous / next / play / pause / resume / reset progress /
  exit playback)
- Three playback speeds, with the current step highlighted in the formula list

**Timer & history**
- Simple timer and speed mode; speed mode detects the real cube state rather than counting key presses
- History in IndexedDB: scramble, solution, time, mode and cube state; survives page reloads
- View details, reload a state to practice again, delete a single record, clear all with confirmation

## Mobile

Mobile uses a **dedicated portrait layout** (not the desktop two-column layout squeezed onto a phone).
The desktop UI and interactions are unchanged.

**Layout** (width < 768px, or a touch device in landscape with height < 520px)
- Top bar: logo, 2×2 / 3×3 switch, settings entry
- Middle: the 3D cube (visual centre), with only a "reset view" button in the top-right corner
- Below: the timer (large monospace digits — tap the digits to start / pause) and the common actions
  (scramble, auto solve, undo, redo, reset)
- Bottom navigation: Solve / Formula / History / Settings, which open a bottom sheet; drag the handle to
  resize it, tap the active tab again to collapse it. Landscape phones use a side panel instead
- The keyboard shortcut reference is hidden on mobile (desktop keyboard shortcuts themselves still work)

**Touch gestures**

| Gesture | Action |
| --- | --- |
| One finger dragged **on the cube surface** | Turns the corresponding layer (outer and middle layers) |
| One finger dragged **on empty space** | Orbits the camera |
| Two-finger pinch | Zoom |
| Two-finger drag | Pan |
| Double tap | Reset to the default view |

Gesture rules:
- The gesture type is decided **at the moment the finger goes down** (hit the cube = turn, hit empty space
  = orbit), so sliding onto the cube mid-gesture never turns into a face turn
- A second finger immediately cancels any unresolved turn gesture, so **two-finger gestures never turn the
  cube**; if one finger remains afterwards it may only keep orbiting
- A drag is only resolved once it passes a minimum threshold, and an ambiguous direction is rejected
  rather than guessed; it is resolved at most once before the finger lifts
- A turn gesture that starts while an animation is running is not lost: the press position is recorded and,
  once the animation finishes and the logical state is written back, the hit test is **redone** before resolving
- Touch pointers are handled entirely by a custom interaction layer, sharing the same operation queue and
  the same logical state as the keyboard, the mouse, formula input and the solver

**Responsive breakpoints**: phone `< 768px`, tablet `768–1023px`, desktop `≥ 1024px`; landscape phones
use the mobile side-panel layout. `env(safe-area-inset-*)`, `100dvh` and `touch-action: none` on the canvas
(the rest of the page still scrolls normally) are all handled.

## Architecture

```
src/
├── cube-engine/          # pure logic (no three / react, runs in Node)
│   ├── core/             # geometric cubie state, integer rotation matrices, facelets, coordinates, validation
│   ├── moves/            # Singmaster notation, inversion, simplification
│   ├── parser/           # algorithm parser
│   ├── scramble/         # random scrambles
│   ├── validation/       # state validity checks
│   ├── solver/           # 2×2 IDA*, 3×3 Kociemba, unified entry point and solution verification
│   └── types/
├── i18n/                 # zero-dependency i18n core (zh / en) + React hook
├── three/                # rendering layer (reads state, never owns it)
│   ├── CubieLayout.ts    # state → render data (pure functions)
│   ├── dragResolver.ts   # drag → move (pure functions)
│   ├── gesture.ts        # gesture math: thresholds, two-finger metrics, pinch / orbit / pan conversion, double-tap (pure functions)
│   ├── CubeModel.ts      # cubie meshes and state sync
│   ├── AnimationController.ts
│   ├── CubeInteraction.ts # pointer gesture state machine (turn / orbit / two-finger / double-tap reset)
│   ├── TouchCameraRig.ts # touch camera operations (reuses OrbitControls distance and target limits)
│   └── CubeScene.ts      # renderer / camera / interaction
├── store/                # Zustand: state machine and operation queue, timer, history, settings
├── services/             # IndexedDB wrapper, solver Worker client
├── workers/              # solver Worker
└── components/           # UI (desktop two-column / tablet / dedicated mobile layout)
    └── mobile/           # mobile shell: top bar, timer, action row, tab bar, bottom sheet and the four panels
```

### Key design decisions

**State model**: every cubie stores an integer grid position `pos` and an integer rotation matrix `rot`;
stickers are derived from the cubie's `home` position. All turns are integer matrix multiplications, so
no floating-point error ever accumulates. The facelet string and the Kociemba corner / edge coordinates
are derived from this geometric state, and so is the 3D rendering — the three can never drift apart.

**Animation sync**: while turning, the cubies of that layer are attached to a pivot Group; when the
animation ends, the pivot is zeroed, the cubies are re-attached to the root, and all cubies are
`sync()`ed again from the new logical state. Final positions always come from the integer state.

**Operation queue**: every operation that changes the cube goes through one FIFO queue, so animations,
the timer and solver requests never preempt each other.

**State machine**: `IDLE / SCRAMBLING / SCRAMBLED / SOLVING / PLAYING / PAUSED / MANUAL / SOLVED / ERROR`.
Which operations are allowed in each state is decided centrally by the store (for example, manual turns
are rejected during playback until you exit playback mode).

**Internationalization**: `src/i18n/core.ts` has no dependencies, so the pure-logic engine can use it for
its user-facing error messages. Components subscribe to the locale through `useT()`, and the locale is
also pushed into the solver Worker, which has its own module instances.

### Dependencies

- `three`: 3D rendering. React Three Fiber is not used — cube animation needs imperative control over
  the pivot group and discrete coordinate write-back, and a declarative approach would add state-sync
  risk (it also avoids R3F / three version compatibility issues).
- The 3×3 solver is vendored from [cubejs](https://github.com/ldez/cubejs) 1.3.2 (MIT). Its npm package
  mistakenly lists `npm@^6` as a runtime dependency (+29MB) although the source does not need it, so only
  `lib/cube.js` and `lib/solve.js` are vendored and converted to ESM. Regenerate with `npm run vendor:cubejs`.
- Everything else: React, Zustand, Tailwind CSS, Lucide icons.

## Testing

```bash
npm test
```

Coverage:
- Basic turns: four 90° turns restore the state, a turn plus its inverse restores the state,
  two 90° turns equal a 180° turn, an algorithm plus its inverse restores the state
- Notation parsing and simplification, serialization round-trips
- Cross-validation against cubejs: after 200 random algorithms the facelet string and cp / co / ep / eo
  match bit for bit
- Solving: 60 random 2×2 cases and 30 random 3×3 cases, each solution must leave every face a single color
- Middle layers: algebraic properties of M / E / S (four turns restore, inverse restores, two 90° = 180°),
  center movement and normalization, conjugation equivalence, and 30 rounds of "scramble + random slices →
  solve → must really be solved"
- i18n: zh / en dictionaries have identical keys and placeholders, default locale is Chinese, and engine
  error messages follow the active locale
- 3D: mesh coordinates match the logical state after animations, rapid consecutive operations,
  interrupted animations, floating-point drift
- Drag resolution: drags on every face and direction → moves; middle-layer drags resolve to M / E / S;
  ambiguous drags are rejected
- Touch gestures: thresholds and match scores, two-finger metrics and pinch scale, orbit / pan conversion,
  tap and double-tap detection, and the touch camera rig (orbit preserves distance, zoom respects
  min / max distance, pan moves camera and target together)
- Persistence: save, reload, delete, clear, and unfinished records are never marked as completed
- i18n: zh / en dictionaries have identical keys and placeholders, default locale is Chinese, and engine
  error messages follow the active locale

Mobile additionally went through an end-to-end pass (Chromium touch emulation with real touch events
injected over CDP; the expected layer for each swipe is predicted with the project's own engine and drag
resolver and compared against the 2D net in the UI), covering: one-finger turns (including middle layers
and "ambiguous must be rejected"), orbiting on empty space, two-finger pinch / pan, interrupted gestures,
double-tap reset, rapid consecutive swipes, the 2×2 switch, every mobile panel, multiple viewport sizes
(360×800 / 375×812 / 414×896 / 768×1024 / 844×390) and a desktop regression pass.

## Known limitations

- Scrambles are random legal move sequences and are **not** guaranteed to be uniformly random states
- Middle-layer turns (M / E / S) are only available on 3×3; on a 2×2 the key shows a hint instead
- Ctrl + key double-layer turns are not implemented
- Only 2×2 and 3×3 are implemented; `CubeSize` and the grid model are designed to be extensible, but
  4×4 / 5×5 solvers do not exist yet
- The 3×3 solver needs about 1–2 seconds for its first initialization (in a Worker, so the UI stays responsive)
- Touch gestures were only verified automatically under Chromium touch emulation and have **not been
  tested on real iOS Safari / Android Chrome devices**; iOS system-level pinch zoom is suppressed via
  `gesturestart` / `gesturechange`, but that is unconfirmed on a real device

## Deployment

Pushing to `main` runs `.github/workflows/deploy-pages.yml`: tests → build → publish to GitHub Pages.
The Vite `base` is the relative path `'./'`, so the build works under any sub-path or static directory.
