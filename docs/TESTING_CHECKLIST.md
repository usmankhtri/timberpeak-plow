# Validation record

Environment used Windows, Node 24.20, Bun 1.5.0, installed Chrome in headless mode and a temporary installation of playwright-core outside project dependencies. No production backend writes, live ads, external uploads or account sign-in. “Pass” describes only the specified test.

## Executed

| Check | Result | Coverage |
| --- | --- | --- |
| Locked install | Pass with notices | 644 packages installed initially. Unchanged lockfile. Bun skipped lifecycle scripts for GenAI, protobufjs and Firebase util. A stalled npm bootstrap of Bun was replaced with a checksum-verified official binary. |
| Baseline | Pass with warnings | 16 original tests, TypeScript and production build. Obsolete build options, native loader warning and large bundle advisory. |
| Current unit tests | 32 passed, zero skipped | Tutorial progression, route order and reachability, practice runs, best-time persistence, original rules plus save fault cases, quest reconstruction, controller-independent physics, braking, collision, snow removal and storm burial, contract targets and timeout, Auto adjustment, SDK rejection, deferred readiness and overlapping pause/mute. |
| TypeScript | Pass | `npm run lint`. No separate ESLint result claimed. |
| Production assets | Pass with warnings | Standalone, generic, Poki, both CrazyGames variants, GamePix and isolated GameDistribution dry run. Relative references, dynamic imports, manifest, precache, metadata and SDK isolation checked by `scripts/verify-builds.mjs`. Large chunk warnings remain. |
| ZIP integrity | Pass | Five root-entry portal archives. Exact entry counts and SHA-256 of each decompressed file matched build output. No GameDistribution production ZIP. |
| Dependency audit | Open | Three moderate advisories, see [audit](SOURCE_AUDIT.md). |
| Network denied smoke | Pass | Seven variants including GameDistribution QA. Boot, title, start, keyboard drive and pause/resume on desktop. Third-party requests blocked. Standalone Sign In visible. Portal login absent. Poki also ran with localStorage, gamepad API and Web Audio denied. |
| Generic interaction | Pass | W movement, A steering and S braking inputs, positive indicated speed and snow cleared. Seeded local $1,000 fixture bought one blade level, persisted after reload. Map, trucks, settings, rebirth dialogs, station change, restart, blur pause, timed mode, forced WebGL loss and restoration, then advancing timer. Simulated gamepad Start paused and resumed. |
| Touch | Pass in emulation | GamePix with CDN blocked. 390×844 touch start and hold forward, nonzero speed, release, map pin, resize to 844×390 and pause. Additional local checks covered simultaneous steering and throttle, touch cancellation, settings and the upgrade shop at 320×568 and 740×360. |
| Guided drive | Pass in Chrome | Used keyboard and emulated touch to drive, sell, preview a wider blade and turn. Tested two fingers in 812×375 and rotated 320×568. Keyboard test checks separate Enter actions, matching quote and balance, no charge for preview, completion, reload, replay and skip. |
| Menu banner | Pass with doubles | CrazyGames Full SDK double in Chrome. Advanced the play clock, waited through actual dwell, checked slot dimensions and margin, then shrank to 844×390 and resumed. Google tag unit test checks delayed initialization, denial, revocation and teardown. No live ad requests. |
| Lantern Run | Pass in instrumented Chrome | Local automation steered through the full circuit with the physics engine using touch inputs. The first record appeared on the results strip and persisted after reload. |
| Timed shift | Pass with SDK double | CrazyGames Full played a complete idle timed shift. Storm Surge appeared at 20 s observation. Summary reached around 186 s from navigation. Retry invoked midgame, adError and returned to play. This run preceded the final HUD and device-hint cleanup. |
| Controlled iframe lifecycle | Pass with SDK doubles | 640×360 Poki init → ready → play → stop → break → play with rejected break and zero master gain during interruption. 640×480 GamePix 0/25/52/78/100, ready, one start, host pause/mute and restore. CrazyGames settings mute, restore and Data write. GameDistribution first-play request and pause/start with offline ID. No ad content shown. |
| Standalone offline | Pass locally | Service worker installed on localhost. Reloaded title with network offline and confirmed a controlling worker. No live deployment tested. |

The browser suite asserts visible controls and state, with network interception and fresh test contexts. It does not substitute for watching the game, listening to physical speakers or interacting with real SDK environments. The timed, iframe and profiling runs used additional temporary instrumentation. See [performance methodology](PERFORMANCE_REPORT.md).

## Repeat the smoke suite

Build first. Supply playwright-core from a separate QA installation and Chrome on PATH or in its standard location. The following PowerShell example keeps the optional tool outside the project.

```powershell
npm install --prefix "$env:TEMP/timberpeak-qa" playwright-core --no-audit --no-fund
$env:NODE_PATH = "$env:TEMP/timberpeak-qa/node_modules"
node scripts/smoke.cjs lesson banner portal gamepix poki standalone crazygames crazygames-full
```

The smoke suite serves the builds on loopback, blocks external services and uses disposable local storage. After a real GameDistribution build append `gamedistribution`. SDK callbacks and hosted review require separate testing.

## Manual gates before release

- [ ] Have a new player complete the first drive without help, skip or replay it, and find the garage. On physical phones, test orientation lock refusal and fullscreen exit. Check that pausing a lantern run freezes the timer and using truck recovery labels the result as practice.

- [ ] On Windows and macOS browsers, Android, iPhone, iPad and low-end Chromebook, cold-load, retry offline, resize, rotate and test safe areas, small menus, scroll containment, fullscreen and background/foreground. Verify frame targets and extended memory behavior.
- [ ] Complete a successful timed contract, advance storms and retry failure. Check all four targets with heater upgrades, deliberate collisions, reverse, drift, boost, camera switching, blade angle/height, tire ruts, full hopper and return to depot.
- [ ] Check buying, buying max, blocked purchases, rigs, towers, selling, silo, live market, XP, claims, daily rollover, orders, map waypoints, offline earnings, rebirth and reset in a disposable profile. Verify storm success and expiration.
- [ ] Test physical controller reconnection and analog navigation, simultaneous steer/drive touch, pointer cancellation, tablet keyboard switching, settings and accessibility. Listen for clipping, resume behavior, radio changes, horn and silence during ads. Check mute before a break.
- [ ] Validate backup copy/import and clipboard refusal in a restricted iframe. Test a pre-existing v3 save, real quota exhaustion, private mode, simultaneous tabs and cross-device cloud conflicts. Keep a backup before reset or import.
- [ ] In Firebase Emulator Suite or an isolated staging project, test first claim, duplicate claim, rename, owner isolation, public reads, stale login, offline reconnect, sign-out and board sorting. Recheck `security_spec.md` against deployed rules with authorization. Never exercise these tests against the live database.
- [ ] Validate Inspector, CrazyGames Preview, GamePix Toolkit and the GameDistribution dashboard with approved SDK access. Verify actual filled and unfilled ads, SDK failure, account changes, host mute, repeated clicks and host focus. Test each draft portal preview. Confirm creative eligibility and agreements before publication.
