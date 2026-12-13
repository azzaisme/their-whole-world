# Visual overhaul: real-GPU check

Branch checked: `claude/visual-overhaul` at `76b2ef8` ("Phase G2 report: father variant plays to the title"). No game code was changed. Run on 14 Dec 2026 on the owner's PC (Windows 11, laptop with an RTX 4060 Laptop GPU and Intel Iris Xe).

Every claim is marked **observed pass**, **observed fail** or **unverified**. "Observed" means measured in the page or seen in a captured frame from this run.

## Setup

- Browser: installed Google Chrome, launched through Playwright (`npm install --no-save playwright`, `channel: 'chrome'`, no Playwright browser download), flags `--ignore-gpu-blocklist --enable-gpu --use-angle=d3d11`. Chrome's new headless mode was used for most runs; one headed run cross-checks the frame times (below). The harness scripts lived outside the repo and are not committed.
- **Renderer (WEBGL_debug_renderer_info), identical in headless, headed and with `--force_high_performance_gpu`:**
  `ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU (0x000028A0) Direct3D11 vs_5_0 ps_5_0, D3D11)`, vendor `Google Inc. (NVIDIA)`. `game.state().renderer` = `webgl2`. Not SwiftShader or Basic Render: **observed pass**.
- **Intel iGPU:** `--force_low_power_gpu` still gave the NVIDIA renderer string above. Selecting the iGPU would need a Windows per-app GPU preference (a registry change to the owner's Chrome), which I did not make. So the "ordinary laptop" stand-in runs on chapters 4 and 7 are **unverified**.
- Environment fixes (not code): `npm run dev` failed twice before the server started. (1) npm skipped rolldown's optional native binding; I installed `@rolldown/binding-win32-x64-msvc@1.4.0` with `--no-save`. (2) The default Node (nvm, v20.12.1) is below Vite's engine range (`^20.19.0 || >=22.12.0`) and crashed in `util.styleText`. I ran Vite with the Node 24.2.0 in `C:\Program Files\nodejs` instead. Neither fix touches package.json or the lockfile. Worth knowing for anyone else cloning on Windows (see Defects 5).

## a. Frame time

Method: `?skipMenu=1&chapter=N` in real time (no manualTime). After `game.ready` I waited 4 s, then timed `requestAnimationFrame` deltas for 10 s. Draws are `app.stats.drawCalls.total` averaged over the window. Render resolution is `canvas × renderTargetScale` from `resolution.read()` in `src/engine.js`, read at the start and end of the window. The chapter state during each window was the first moment's signal (ch3 `tower`, ch4 `school-hand`, ch5 `bicycle`, ch7 `pick-memory`, ch8 `hospital-hand`); nobody was walking.

Two pacing modes:
- **Default**: Chrome headless with its normal frame pacing. It does not lock to 60 Hz here; it runs about 100 fps when the GPU allows.
- **Uncapped**: `--disable-frame-rate-limit --disable-gpu-vsync`, so the deltas show what a frame costs.

### Default pacing (ms per frame)

| Size, DPR | Ch | mean | p95 | p99 | max* | draws | canvas | scale → render |
|---|---|---|---|---|---|---|---|---|
| 1920×1080, 1 | 3 | 11.31 | 14.1 | 20.8 | 1298.6 | 298 | 1920×1080 | 1.00 → 1920×1080 |
| | 4 | 10.76 | 14.2 | 20.6 | 1250.0 | 336 | 1920×1080 | 1.00 |
| | 5 | 9.94 | 14.2 | 20.9 | 479.3 | 311 | 1920×1080 | 1.00 |
| | 7 | 9.92 | 14.1 | 20.8 | 381.9 | 398 | 1920×1080 | 1.00 |
| | 8 | 9.62 | 14.2 | 20.8 | 187.5 | 194 | 1920×1080 | 1.00 |
| 1920×1080, 1.5 | 3 | 8.79 | 14.0 | 20.6 | 285.0 | 299 | 2880×1620 | 0.89 → 2563×1442 |
| | 4 | 9.32 | 14.0 | 14.6 | 437.6 | 336 | 2880×1620 | 0.89 |
| | 5 | 9.21 | 14.1 | 16.0 | 368.2 | 311 | 2880×1620 | 0.89 |
| | 7 | 9.10 | 14.2 | 20.8 | 319.4 | 398 | 2880×1620 | 0.89 |
| | 8 | 8.57 | 14.1 | 15.7 | 229.2 | 194 | 2880×1620 | 0.89 |
| 2560×1440, 1 | 3 | 15.48 | 21.0 | 34.7 | 270.7 | 303 | 2560×1440 | 1.00 → 2560×1440 |
| | 4 | 16.74 | 21.4 | 28.3 | 492.9 | 338 | 2560×1440 | 1.00 |
| | 5 | 16.99 | 21.3 | 27.4 | 410.6 | 313 | 2560×1440 | 1.00 |
| | 7 | 15.47 | 21.1 | 34.4 | 389.2 | 396 | 2560×1440 | 1.00 |
| | 8 | 15.50 | 21.1 | 28.1 | 242.9 | 196 | 2560×1440 | 1.00 |

### Uncapped (ms per frame)

| Size, DPR | Ch | mean | p95 | p99 | max* | draws | scale |
|---|---|---|---|---|---|---|---|
| 1920×1080, 1 | 3 | 8.48 | 9.8 | 14.3 | 1235.8 | 298 | 1.00 |
| | 4 | 9.45 | 10.5 | 15.5 | 1116.1 | 336 | 1.00 |
| | 5 | 8.22 | 10.0 | 15.4 | 352.9 | 310 | 1.00 |
| | 7 | 8.68 | 10.3 | 15.4 | 352.1 | 400 | 1.00 |
| | 8 | 6.68 | 8.8 | 14.0 | 195.1 | 193 | 1.00 |
| 1920×1080, 1.5 | 3 | 7.29 | 9.5 | 13.9 | 256.4 | 303 | 0.89 |
| | 4 | 10.09 | 11.1 | 16.0 | 401.1 | 333 | 0.89 |
| | 5 | 8.07 | 10.3 | 14.1 | 370.5 | 311 | 0.89 |
| | 7 | 8.63 | 10.6 | 13.2 | 364.0 | 399 | 0.89 |
| | 8 | 5.75 | 8.3 | 13.6 | 229.2 | 191 | 0.89 |
| 2560×1440, 1 | 3 | 6.86 | 9.3 | 17.3 | 260.1 | 300 | 1.00 |
| | 4 | 8.53 | 11.3 | 25.7 | 386.8 | 336 | 1.00 |
| | 5 | 8.26 | 11.2 | 18.6 | 375.6 | 312 | 1.00 |
| | 7 | 8.85 | 11.2 | 18.2 | 332.9 | 403 | 1.00 |
| | 8 | 6.86 | 9.7 | 24.0 | 201.8 | 192 | 1.00 |

### Headed cross-check (real window and compositor, default pacing, 1920×1080, DPR 1)

| Ch | mean | p95 | p99 | max* | draws | scale |
|---|---|---|---|---|---|---|
| 4 | 9.35 | 13.9 | 14.1 | 1152.6 | 331 | 1.00 |
| 7 | 9.54 | 14.1 | 14.6 | 618.6 | 395 | 1.00 |

\* The max is one long frame near the start of each window. These hitches are measured separately below and are not part of steady-state cost.

Findings:
- Steady state on the RTX 4060 is about 6–10 ms per frame uncapped (100–170 fps) at every tested size, chapter and DPR. p95 is ≤ 11.3 ms everywhere. Comfortably above 60 fps: **observed pass**.
- Draws: 191–403 per frame. Chapter 7 is the most (≈400), chapter 8 the fewest (≈193).
- Resolution choice: 1920×1080 at DPR 1 and 2560×1440 at DPR 1 render at native size (scale 1.0). 1920×1080 at DPR 1.5 gives a 2880×1620 canvas (4.67 M px), above `LOOK.render.pixels` (3.7 M), so it renders at scale 0.89 (≈2563×1442) and is stretched. That is as designed: **observed pass**.
- Governor: `pixels` stayed at 3.7 M in every run; on this GPU it never needed to step down. That is correct behaviour here. **Its behaviour on a slow GPU: unverified** (iGPU not selectable).
- The default-pacing 2560×1440 runs (15–17 ms mean) are slower than the same size uncapped (7–9 ms). This is headless Chrome's frame scheduling at that surface size, not GPU cost. Treat the uncapped table as the cost figure.
- **Load hitches: observed fail (moderate).** A separate probe (rAF from `game.ready`, 20 s) logged long frames at the same story times in every chapter tried:
  - ch3: 2146 ms at game t 3.48, 1347 ms at t 4.66, 250 ms at t 6.43 (as `tower` appears)
  - ch4: 569 ms at t 3.50, 1181 ms at t 4.69
  - ch7: 563 ms at t 3.48, 361 ms at t 4.66

  They fall in the opening fade-in, so the screen is mostly dark when they happen. The pattern (fixed story times, ≈1 s stalls on a fast GPU) looks like first-use shader compilation or a shadow/texture upload when the set first becomes visible. Whether the same stall happens at a chapter-to-chapter transition in continuous play (rather than a fresh `?chapter=N` load) is **unverified**.

## b. Anti-aliasing and shimmer (chapter 4, 1920×1080, DPR 1)

Method: 30 consecutive rendered frames, copied from the WebGL canvas at each `frameend` (every frame, none skipped), first with no input (game t ≈ 30–41, the `school-hand` signal showing), then while holding KeyD for 1.5 s and on. The temporal difference is the per-pixel mean absolute difference of R, G and B between consecutive frames, in 0–255 levels. "Flicker px" counts pixels whose green changes by more than 24 levels in at least 3 of the 29 frame pairs. Crops (x, y, w, h): fence 1130,520,360,280; roof 1500,40,400,260; crown 1300,300,320,260; hair 880,400,200,180; left fence 760,310,300,200.

### Static (no input; the camera did not move: identical position on frames 0 and 29)

| Region | mean diff | worst pair mean | max pixel | flicker px |
|---|---|---|---|---|
| full frame | 0.001 | 0.003 | 34.7 | – |
| fence | 0.000 | 0.000 | 0.3 | 0 |
| roof edge | 0.000 | 0.001 | 0.7 | 0 |
| tree crown | 0.000 | 0.000 | 0.3 | 0 |
| hair | 0.001 | 0.004 | 12 | 0 |
| left fence | 0.000 | 0.001 | 0.3 | 0 |

The still picture does not crawl or flicker at all: fences, roof edge and crowns are bit-stable frame to frame (max 0.3–0.7 levels). The only change is the idle breathing on the people (hair max 12 levels, the full-frame max 34.7 is the same motion): **observed pass**. Evidence: `gpu-check/b-static-temporal-diff-max-x4.jpg` (max over 29 pairs, ×4, near black everywhere), 3× nearest-neighbour crops `b-static-crop-{fence,roof,crown,hair}-3x.jpg`. In the crops, picket tops, rails and roof eaves are smoothly antialiased with no visible stair-stepping. The faintest step is on the long, nearly horizontal eave of the second house against the sky: **observed pass, minor**.

### Walking (KeyD held; the camera follows, about 1 px per frame)

Raw differences are large because the whole picture pans: full frame mean 2.26, fence 4.82, roof 2.84, crown 4.33, hair 4.54; max pixel up to 227. To separate shimmer from panning, each crop of frame i+1 was aligned to frame i by the best integer shift (search ±4 px). The shifts found were 0,0 / −1,0 / −1,−1, plus one −4,−2 after a 52 ms frame. The aligned residual is what's left, including the sub-pixel part of the shift:

| Region | aligned residual mean | aligned residual worst pair |
|---|---|---|
| fence | 3.58 | 4.26 |
| roof edge | 1.30 | 1.79 |
| tree crown | 2.33 | 2.73 |
| hair (moving person) | 3.72 | 4.76 |
| left fence | 3.38 | 3.80 |

These are small and steady from pair to pair, with no pair standing out, which is what a sub-pixel pan of an antialiased picture gives. Looking at consecutive 3× crops (`b-walk-fence-f0-3x.jpg`, `b-walk-fence-f1-3x.jpg`, `b-walk-hair-f1-3x.jpg`), pickets, rails and hair edges keep the same soft edge from frame to frame, with no popping pixels or crawling stair-steps: **observed pass**. One caveat: this is a numeric and frame-by-frame check of 30 frames at ~100 fps. A person watching the walk on a real monitor for longer was not part of it, so subjective shimmer over a long play session is **unverified**.

## c. DPR and resolution

Measured at a 1280×720 viewport, then resized to 1600×900 and 1000×700 (`page.setViewportSize`, read two frames later). Buffer = `graphicsDevice.width × height`, which equalled `canvas.width × height` and `gl.drawingBufferWidth × Height` in every case.

| DPR | CSS | buffer | expected (CSS × min(DPR, 2)) | renderTargetScale |
|---|---|---|---|---|
| 1 | 1280×720 | 1280×720 | 1280×720 | 1.00 |
| 1 | 1600×900 | 1600×900 | 1600×900 | 1.00 |
| 1 | 1000×700 | 1000×700 | 1000×700 | 1.00 |
| 1.5 | 1280×720 | 1920×1080 | 1920×1080 | 1.00 |
| 1.5 | 1600×900 | 2400×1350 | 2400×1350 | 1.00 |
| 1.5 | 1000×700 | 1500×1050 | 1500×1050 | 1.00 |
| 2 | 1280×720 | 2560×1440 | 2560×1440 | 1.00 |
| 2 | 1600×900 | 3200×1800 | 3200×1800 | **0.80** (5.76 M px > 3.7 M budget) |
| 2 | 1000×700 | 2000×1400 | 2000×1400 | 1.00 (back up after shrinking) |

`maxPixelRatio` equalled the DPR each time. The drawing buffer matches CSS × DPR, and resizing updates both the buffer and the render scale, which goes down and back up: **observed pass**. (The budget-driven scale may return to 1.0 after a resize. Only the frame-time governor is one-way, which is as designed.)

## d. Bloom and exposure (1920×1080, DPR 1, real time)

| Shot | file | mean luma | pixels with all channels ≥ 250 | pixels with any channel ≥ 250 | near-black (< 8) |
|---|---|---|---|---|---|
| Menu candle (t 12) | `d-menu-candle.jpg` | 36.1 | 0.0000 % | 0.43 % | 0.9 % |
| Ch1 reveal at full glow (game t 13.3, just after the reveal's grow) | `d-ch1-reveal-full-t13.jpg` (1600×900) | 15.2 | 0 % | 0 % | 61.1 % |
| Ch1 at t 30 (waiting on `finger-hold`) | `d-ch1-t30-before-hold.jpg` | 14.7 | 0 % | 0 % | 61.4 % |
| Ch4 daylight (t 12) | `d-ch4-daylight.jpg` | 160.7 | 0 % | 0.16 % | 1.3 % |
| Ch7 indoor (t 12) | `d-ch7-indoor.jpg` | 165.7 | 0 % | 4.95 % | 0 % |

- **No blown-out whites in any shot: observed pass.** Not one pixel is clipped to white. The 4.95 % in ch7 with one channel ≥ 250 is the cream plaster and pale backdrop (warm, not white).
- **No haze: observed pass.** Bloom on the GPU looks as subtle as the settings promise: a soft warm halo round the menu flame and on the wax top, and nothing visible in play. Daylight chapter 4 and indoor chapter 7 are crisp, with no veil over dark areas (roof slates stay deep).
- The menu candle reads well: soft wax, round drips, a flame with a blue root, the dish and table lit warmly.
- Chapter 1's full glow is a tight warm pool on the rug, with the rest of the room in deep black (61 % of the frame near black). That matches the design (a small light in the dark). It is darker overall than the lit room in `lit-room.png`, but only because of how small the reveal pool is, not exposure: **observed, by design**.
- **Chapter 1 has a hard dark shadow round the mother's middle: observed, minor (not GPU-specific).** At the full glow and through `finger-hold`, a hard, very dark shape surrounds her waist on the rug, wider than her body on both sides (her upper body and the baby shadowing the rug from the pool light straight above). In the dim scene it reads as a black cape or hole, not as a soft contact shadow. Seen in `d-ch1-reveal-full-t13.jpg` and `d-ch1-t30-before-hold.jpg`. SwiftShader would presumably show the same, since it is shadow geometry, not a GPU effect.
- Note: the brief said "about t30" for the full glow. In this build the reveal finishes at about game t 10–13 (`birthLightReveal`, before `finger-hold` signals at t 12.5), so t 13.3 is the full-glow frame. At t 30 the game is waiting for the player's hold and the light is steady.

## e. Play-throughs (real time, GPU)

`tools/autoplay.js` drives time with `game.step()`, which does nothing without `manualTime`. So for real time I loaded the same file with three textual substitutions (in the page, nothing committed). Each `game.step(dt)` became "await the next animation frame and use its real delta as dt", and `game.step(0.5)` / `game.step(0.2)` became 500 / 200 ms waits. The decision logic is unchanged. Chapters ran four at a time in separate headless pages at 1600×900; ch4 used `{steer:['KeyD','KeyS']}`.

| Ch | wall s | log (game seconds) | reached end | crashes | page errors |
|---|---|---|---|---|---|
| 1 | 87 | hold finger-hold 12.5 → release 38.6; hold cot 52.3 → release 66.3; chapter 2 at 75.9 | yes | none | 0 |
| 2 | 80 | hold first-steps 8.7 → 28.7; walk to ring 46.1; hold up 54.5 → 64.8; chapter 3 at 70.2 | yes | none | 0 |
| 3 | 100 | … release nap 83.9; chapter 4 at 90.7 | yes | none | 0 |
| 4 | 99 | hold school-hand 5.4 → 29.9; hold pickup 55.0 → 66.3; chapter 5 at 89.6 | yes | none | 0 |
| 5 | 115 | bicycle 5.3 → 20.2; bench 37.6 → 60.5; scrape 70.8 → 84.4; chapter 6 at 101.5 | yes | none | 0 |
| 6 | 104 | walk to ring 8.3; wait-up 35.3 → 44.3; sofa 56.5 → 70.6; chapter 7 at 90.5 | yes | none | 0 |
| 7 | 90 | pick-memory, give-memory, goodbye-hug 21.7 → 33.9, echo ×3, walk to ring 75.0; chapter 8 at 76.4 | yes | none | 0 |
| 8 | 70 | hold hospital-hand 10.3 → 33.3; title shown 56.9 | yes | none | 0 |

**All eight chapters reach their end in real time on the GPU, 0 crashes, 0 page errors: observed pass.** No hold hit the 40 s give-up limit.

## Other observations from the GPU frames

- **Chapter 4 tree crown: a pale yellow faceted shard inside the crown** (`defect-ch4-crown-shard-3x.jpg`, the front garden tree at about 1470–1500, 450–530 in the 1920×1080 frame). It looks like a sprig or leaf card that is unlit or flat-shaded, sticking out between the clumps. It reads as a piece of crumpled paper, not foliage: **observed fail (minor, content, not GPU-specific)**.
- **Chapter 4: a bush pokes through the picket fence** at the right-hand garden (`defect-ch4-bush-through-fence-3x.jpg`, about 1530–1680, 800–900). Part of the bush sits on the pavement side of the pickets: **observed fail (minor, content)**.
- No GPU-only rendering faults: no black or flashing materials, missing shadows, NaN pixels or driver-specific shader artifacts in any captured frame: **observed pass** (for the frames captured).

## Defects, ranked by severity

1. **Moderate: load hitches of 0.4–2.1 s** at game t ≈ 3.5 and ≈ 4.7 (and 0.25 s at t 6.4 in ch3) after a chapter loads, on an RTX 4060. Likely first-use shader compile or upload when the set becomes visible during the fade-in. On a weaker GPU or iGPU they will be longer. It is not yet known whether they also hit chapter-to-chapter transitions in continuous play. Suggest pre-warming (render the set once under the black, or use the engine's shader precompile) before the fade.
2. **Minor: chapter 1's hard black shadow round the mother's waist** on the rug at the full glow and through `finger-hold`. It reads as a hole or cape in a dim, intimate scene.
3. **Minor: pale yellow shard in the chapter 4 front garden tree crown.**
4. **Minor: chapter 4 bush intersecting the picket fence** (right garden).
5. **Tooling (not the game): fresh Windows setup.** `npm install` on Windows left out `@rolldown/binding-win32-x64-msvc` (the npm optional-dependency bug), and the dev server also needs Node ≥ 20.19 / 22.12. A README note or an `engines` field would save the next person both failures.
6. **Unverified: weak-GPU behaviour.** The iGPU could not be selected from Chrome flags, so the governor stepping down, and frame time on an ordinary laptop, are still unverified.

## Files

`docs/overhaul/gpu-check/` (JPG, 2.4 MB total):
- `d-menu-candle.jpg`, `d-ch1-reveal-full-t13.jpg`, `d-ch1-t30-before-hold.jpg`, `d-ch4-daylight.jpg`, `d-ch7-indoor.jpg`: bloom and exposure
- `b-static-crop-{fence,roof,crown,hair}-3x.jpg`: 1:1 crops scaled 3× nearest-neighbour, still
- `b-walk-fence-f0-3x.jpg`, `b-walk-fence-f1-3x.jpg`, `b-walk-hair-f1-3x.jpg`: consecutive walking frames
- `b-static-temporal-diff-max-x4.jpg`, `b-walk-temporal-diff-max-x4.jpg`: per-pixel max of |Δgreen| over 29 frame pairs, ×4
- `defect-ch4-crown-shard-3x.jpg`, `defect-ch4-bush-through-fence-3x.jpg`
