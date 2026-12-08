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
│   ├── CubeModel.ts      # cubie meshes and state sync
│   ├── AnimationController.ts
│   └── CubeScene.ts      # renderer / camera / interaction
├── store/                # Zustand: state machine and operation queue, timer, history, settings
├── services/             # IndexedDB wrapper, solver Worker client
├── workers/              # solver Worker
└── components/           # UI (dark tech style, two-column layout)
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
- Persistence: save, reload, delete, clear, and unfinished records are never marked as completed

## Known limitations

- Scrambles are random legal move sequences and are **not** guaranteed to be uniformly random states
- Middle-layer turns (M / E / S) are only available on 3×3; on a 2×2 the key shows a hint instead
- Ctrl + key double-layer turns are not implemented
- Only 2×2 and 3×3 are implemented; `CubeSize` and the grid model are designed to be extensible, but
  4×4 / 5×5 solvers do not exist yet
- The 3×3 solver needs about 1–2 seconds for its first initialization (in a Worker, so the UI stays responsive)
- Desktop-first UI; no touch support for mobile

## Deployment

Pushing to `main` runs `.github/workflows/deploy-pages.yml`: tests → build → publish to GitHub Pages.
The Vite `base` is the relative path `'./'`, so the build works under any sub-path or static directory.
