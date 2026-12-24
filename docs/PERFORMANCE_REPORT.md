# Performance report

## Measured output

The original production build came from a Git archive of `1b9ae3f`, using the same locked dependencies. Raw and gzip columns cover JavaScript bytes measured with Node zlib.gzipSync. Host SDK transfers and cache effects are excluded.

| Output | Raw JS | Gzip JS |
| --- | ---: | ---: |
| Original single bundle | 1,772,271 | 490,334 |
| Standalone game entry | 1,176,379 | 314,181 |
| Standalone account chunk | 602,880 | 179,346 |
| Generic portal | 1,170,265 | 311,905 |
| Poki | 1,170,744 | 312,138 |
| CrazyGames Basic | 1,170,910 | 312,182 |
| CrazyGames Full | 1,171,020 | 312,238 |
| GamePix | 1,170,832 | 312,152 |

Generic portal compressed JS is about 36% smaller than the original. Standalone starts the account import after React mounts. Both chunks are still fetched and precached. Combined standalone JS grew by 3,193 gzip bytes. Portal archives include just HTML, CSS and one JS bundle. Vite's 500 kB chunk advisory remains visible. The main scene and Three.js are needed at boot. Avoid splitting them solely to silence a warning.

## Chrome observations

Local headless Chrome, ANGLE D3D11 on a GeForce GTX 1060, 960×540, DPR 1, Low, radio disabled, no network SDK or service worker. An isolated test wrapped requestAnimationFrame and the four WebGL2 array/element draw methods including instanced variants. Enter started free roam. The truck stayed at spawn. After warm-up, sample about four seconds, press P, wait 900 ms, repeat. Readiness was sampled after the Play button appeared. Values are single observations from comparable runs and subject to scheduling and cache variation.

| Build | Play button | Playing callbacks / time | Approx. callbacks/s | Playing draws | Settled pause draws |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original | 3.534 s | 241 / 4.003 s | 60.2 | 65,070 | 64,800 |
| Final standalone | 2.733 s | 240 / 4.004 s | 59.9 | 64,800 | 0 |
| Final generic | 2.702 s | 241 / 4.008 s | 60.1 | 65,070 | 0 |

An earlier standalone sample observed 212 callbacks in 4.009 s (~52.9/s). Callback rate is a proxy for scheduled frames, not a measurement of presented frames or a sustained 60 FPS guarantee. The reliable improvement was eliminating repeated draws behind a stable pause. Active play still submitted about 270 draws per sampled frame. These measurements do not cover moving traffic at all viewpoints, high settings, real ads or mobile hardware.

## Implementation

- Auto keeps the original device-based tier. On high-DPR displays it reduces DPR by 0.25 toward 1 after a six-second play sample below 28 FPS. Three consecutive windows at 52 FPS or higher permit a 0.25 step back to the original cap. Manual Low, Balanced (medium), High and Ultra stay fixed. Tests use synthetic intervals.
- Low skips shadows and uses DPR 1. Balanced caps DPR at 1.5 with 512 shadows. High and Ultra cap at 2 with 1024 and 2048 shadows. Ultra alone can enable bloom. Software GL retains its fence and uses a 16 ms post-fence delay in place of 80 ms. This path requires hardware-specific verification.
- Dirty rectangles still drive the 192² map computation with unchanged shader math. Flushing once at the end of a driving step catches ruts even when full. Reset smoothing reuses a 147,456-byte array. Coalescing distant changes can expand the dirty rectangle. GPU map uploads are still full texture updates. Profile before adding subregion complexity.
- Keep pooled spray and instanced geometry. Flake attribute uploads cover the active range. Static menus continue polling input and advancing audio fades. Changes and resizing invalidate the scene. The audio master is silenced during host suspension.

## Performance release gates

Capture repeated cold and warm loads on the actual host and DevTools traces for driving, traffic, dense storms, menu transitions and Ultra bloom. Record median, p95 and p99 frame time, dropped frames, long tasks and GPU time when available. Aim for 16.7 ms desktop and 33.3 ms on supported lower-end devices. Run 30–60 minutes with repeated restarts, scene loss, resize and preset switches. Compare retained heap, GPU allocations and renderer counters after settling. Repeat on integrated graphics, 4 GB Chromebook, Android and iOS. No sustained mobile, battery, thermal, GC or memory plateau results were collected.
