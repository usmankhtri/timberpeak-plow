# Performance report

## Measured output

The original production build came from a Git archive of `1b9ae3f`, using the same locked dependencies. Raw and gzip columns cover JavaScript bytes measured with Node zlib.gzipSync. Host SDK transfers and cache effects are excluded.

| Output | Raw JS | Gzip JS |
| --- | ---: | ---: |
| Original single bundle | 1,772,271 | 490,334 |
| Standalone loader and game | 1,193,025 | 329,316 |
| Standalone account chunk | 582,644 | 173,136 |
| Generic portal | 1,188,598 | 327,566 |
| Poki | 1,189,115 | 327,788 |
| CrazyGames Basic | 1,189,282 | 327,840 |
| CrazyGames Full | 1,190,932 | 328,618 |
| GamePix | 1,189,203 | 327,800 |

After the PWA update, generic portal compressed JS is about 33% smaller than the original. The loading screen and platform boot code load first. The application imports concurrently with SDK initialization. Standalone also imports account services after mounting. The three standalone chunks total 502,452 gzip bytes and are precached. Portal archives have HTML, CSS and two JS chunks. Vite's 500 kB chunk advisory remains.

The title caps rendering at approximately 30 Hz, 20 Hz on Low and 4 Hz with reduced motion. Active driving uses the adaptive renderer. Powder Rush creates three instanced meshes for 136 crystals on first use and reuses them on retry. The minimap uses a single SVG path for the crystal field. Traffic updates and standard drift reward calculations are skipped in the run. Static SVG terrain is memoized and the map collects cleared road spans only when opened. The social preview and install screenshots are excluded from service worker precaching.

## Depot observation

At 960×540 on Low, a short headless Chrome observation of the development build at spawn measured roughly 263 WebGL draws per rendered frame after batching wheel and chalet details, down from about 272 in the earlier sample. This counts four WebGL2 draw entry points over 120 animation callbacks after warm-up. The camera stayed near spawn. This is a draw count for one scene. Mobile frame time, battery use and heat remain unmeasured. The shop creates its preview scene on first use, reuses the existing renderer and stops drawing when the menu is stable.

## Chrome observations before the landscape update

Local headless Chrome, ANGLE D3D11 on a GeForce GTX 1060, 960×540, DPR 1, Low, radio disabled, no network SDK or service worker. An isolated test wrapped requestAnimationFrame and the four WebGL2 array/element draw methods including instanced variants. Enter started free roam. The truck stayed at spawn. After warm-up, sample about four seconds, press P, wait 900 ms, repeat. Readiness was sampled after the Play button appeared. Values are single observations from comparable runs and subject to scheduling and cache variation.

| Build | Play button | Playing callbacks / time | Approx. callbacks/s | Playing draws | Settled pause draws |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original | 3.534 s | 241 / 4.003 s | 60.2 | 65,070 | 64,800 |
| Audit standalone | 2.733 s | 240 / 4.004 s | 59.9 | 64,800 | 0 |
| Audit generic | 2.702 s | 241 / 4.008 s | 60.1 | 65,070 | 0 |

An earlier standalone sample observed 212 callbacks in 4.009 s (~52.9/s). Callback rate is a proxy for scheduled frames, not a measurement of presented frames or a sustained 60 FPS guarantee. The reliable improvement was eliminating repeated draws behind a stable pause. Active play still submitted about 270 draws per sampled frame. These measurements do not cover moving traffic at all viewpoints, high settings, real ads or mobile hardware.

## Implementation

- Auto starts on Low with software rendering, four or fewer logical cores or a reported memory hint of 4 GB or lower. Coarse pointers and short viewports start at most on Balanced. On high-DPR displays it reduces DPR by 0.25 toward 1 after a six-second play sample below 28 FPS. Three consecutive windows at 52 FPS or higher permit a 0.25 step back to the original cap. Manual Low, Balanced (medium), High and Ultra stay fixed. Tests use synthetic intervals.
- Low skips shadows and uses DPR 1. Balanced caps DPR at 1.5 with 512 shadows. High and Ultra cap at 2 with 1024 and 2048 shadows. Ultra alone can enable bloom. Software GL retains its fence and uses a 16 ms post-fence delay in place of 80 ms. This path requires hardware-specific verification.
- Dirty rectangles still drive the 192² map computation with unchanged shader math. Flushing once at the end of a driving step catches ruts even when full. Reset smoothing reuses a 147,456-byte array. Coalescing distant changes can expand the dirty rectangle. GPU map uploads are still full texture updates. Profile before adding subregion complexity.
- Keep pooled spray and instanced geometry. Flake attribute uploads cover the active range. Static menus continue polling input and advancing audio fades. Changes and resizing invalidate the scene. The audio master is silenced during host suspension.

## Performance release gates

Capture repeated cold and warm loads on the actual host and DevTools traces for driving, traffic, dense storms, menu transitions and Ultra bloom. Record median, p95 and p99 frame time, dropped frames, long tasks and GPU time when available. Aim for 16.7 ms desktop and 33.3 ms on supported lower-end devices. Run 30–60 minutes with repeated restarts, scene loss, resize and preset switches. Compare retained heap, GPU allocations and renderer counters after settling. Repeat on integrated graphics, 4 GB Chromebook, Android and iOS. No sustained mobile, battery, thermal, GC or memory plateau results were collected.
