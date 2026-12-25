# Validation record

Environment used Windows, Node 24.20, Bun 1.5.0, installed Chrome in headless mode and a temporary installation of playwright-core outside project dependencies. The local checks below use isolated test data and simulated ads. “Pass” describes only the specified test.

## Executed

| Check | Result | Coverage |
| --- | --- | --- |
| Locked install | Pass with notices | 644 packages installed initially. Unchanged lockfile. Bun skipped lifecycle scripts for GenAI, protobufjs and Firebase util. A stalled npm bootstrap of Bun was replaced with a checksum-verified official binary. |
| Baseline | Pass with warnings | 16 original tests, TypeScript and production build. Obsolete build options, native loader warning and large bundle advisory. |
| Current unit tests | 44 passed, zero skipped | Username validation, truck locks, eight permanent kits, legacy ownership, preview buffer limits, exact bag capacity, bonus cycle, replay protection, auto-melter preference, daily reset, four work zones, tutorial progression, crystal placement, scoring, timeouts, respawns and legacy record isolation, original rules plus save fault cases, quest reconstruction, controller-independent physics, braking, collision, snow removal and storm burial, contract targets and timeout, Auto adjustment, SDK rejection, deferred readiness and overlapping pause/mute. |
| TypeScript | Pass | `npm run lint`. No separate ESLint result claimed. |
| Production assets | Pass with warnings | Standalone, generic, Poki, both CrazyGames variants, GamePix and isolated GameDistribution dry run. Relative references, dynamic imports, manifest, precache, metadata and SDK isolation checked by `scripts/verify-builds.mjs`. Large chunk warnings remain. |
| ZIP integrity | Pass | Five root-entry portal archives. Exact entry counts and SHA-256 of each decompressed file matched build output. No GameDistribution production ZIP. |
| Dependency audit | Open | Three moderate advisories, see [audit](SOURCE_AUDIT.md). |
| Network denied smoke | Pass | Seven variants including GameDistribution QA. Boot, title, start, keyboard drive and pause/resume on desktop. Third-party requests blocked. Standalone Sign In visible. Portal login absent. Poki also ran with localStorage, gamepad API and Web Audio denied. |
| Generic interaction | Pass | W movement, A steering and S braking inputs, positive indicated speed and snow cleared. Seeded local $1,000 fixture bought one blade level, persisted after reload. Map, trucks, settings, rebirth dialogs, station change, restart, blur pause, timed mode, forced WebGL loss and restoration, then advancing timer. Simulated gamepad Start paused and resumed. |
| Touch | Pass in emulation | GamePix with CDN blocked. 390×844 touch start and hold forward, nonzero speed, release, map pin, resize to 844×390 and pause. Additional local checks covered simultaneous steering and throttle, touch cancellation, settings and the upgrade shop at 320×568 and 740×360. |
| Guided drive | Pass in Chrome | Used keyboard and emulated touch to drive, sell, preview a wider blade and turn. Tested two fingers in 812×375 and rotated 320×568. Keyboard test checks full-only sale, matching quote and balance, free preview, blade purchase, steering, HUD shortcuts, reload, replay and skip. |
| Regular deliveries | Pass in instrumented Chrome | Seeded 44.99 of 45 m³ and crossed the scale. Checked no early sale, then filled the bag and double-clicked Sell. Each of three loads paid once and teleported the truck to the scale. The cycle persisted after reload. |
| Menu banner | Pass with doubles | CrazyGames Full SDK double in Chrome. Advanced the play clock, waited through actual dwell, checked slot dimensions and margin, then shrank to 844×390 and resumed. Google tag unit test checks delayed initialization, denial, revocation and teardown. No live ad requests. |
| Powder Rush | Pass in production Chrome | Touch in a rotated 390×844 viewport. Activated triple points, paused, resumed and reached the results. Checked a single payout, zeroed retry and best score after reload. |
| Profile and leaderboard | Pass in Chrome with local Auth and Firestore emulators | Two independent browsers raced for one name with different casing. Checked the losing error, rename and release, blocked standalone release, guest return, reload, maximum-length name and score layout at 568×320. Standalone build tested invalid and offline input, keyboard focus and unavailable rankings. No live account changes. |
| Automated accessibility | Pass on six tested screens | Local axe-core WCAG A/AA checks on desktop Chrome found no violations on the title, signed-in test profile, populated test leaderboard, Powder Rush HUD, pause and settings. Physical input and screen reader testing remain open. |
| Embedded production builds | Pass with host scripts blocked | Verified canvas fit and touch buttons in GamePix 640×480 and Poki 640×360, 836×470 and 1031×580 iframes. |
| Timed shift | Pass in instrumented Chrome | The starter truck reached 80% in the first marked work zone. The summary and bank included $23 cargo and $277 in rewards. Storm Surge and town orders now run in free roam. |
| Truck progression | Pass in Chrome | At level 30 and rebirth 4, $2 million could not bypass the Apex lock. Bought Tempest and its kit, confirmed rebirth 5 and reloaded. Cash reset, ownership and the kit persisted, and Apex showed the remaining price. Also rotated and equipped the flagship on emulated touch screens. |
| Career | Pass in Chrome | Checked one-time quest payout, rig purchase, heater time increase during a job, map zoom, reduced motion and save restoration. |
| Controlled iframe lifecycle | Pass with SDK doubles | 640×360 Poki init → ready → play → stop → break → play with rejected break and zero master gain during interruption. 640×480 GamePix 0/25/52/78/100, ready, one start, host pause/mute and restore. CrazyGames settings mute, restore and Data write. GameDistribution first-play request and pause/start with offline ID. No ad content shown. |
| Standalone offline | Pass in Chrome | Checked manifest icon and screenshot dimensions, simulated an install prompt across a menu change and dismissed it. Verified a controlling service worker, offline reload and launches of Free Drive and Powder Rush. Native installation and OS-level updates still need real device checks. |

The browser suite asserts visible controls and state, with network interception and fresh test contexts. It does not substitute for watching the game, listening to physical speakers or interacting with real SDK environments. The timed, iframe and profiling runs used additional temporary instrumentation. See [performance methodology](PERFORMANCE_REPORT.md).

## Repeat the smoke suite

Build first. Supply playwright-core from a separate QA installation and Chrome on PATH or in its standard location. The following PowerShell example keeps the optional tool outside the project.

```powershell
npm install --prefix "$env:TEMP/timberpeak-qa" playwright-core --no-audit --no-fund
$env:NODE_PATH = "$env:TEMP/timberpeak-qa/node_modules"
node scripts/pwa-smoke.cjs
node scripts/smoke.cjs embedded rush fleet lesson career banner portal gamepix poki standalone crazygames crazygames-full
```

The smoke suite serves the builds on loopback, blocks external services and uses disposable local storage. After a real GameDistribution build append `gamedistribution`. SDK callbacks and hosted review require separate testing.

## Manual gates before release

- [ ] Have a new player complete the first drive without help, skip or replay it, and find the garage. On physical phones, test orientation lock refusal and fullscreen exit. Verify Powder Rush on a real phone. Confirm that pauses freeze the clock, gold pickups triple points and a full run pays only once.

- [ ] On Windows and macOS browsers, Android, iPhone, iPad and low-end Chromebook, cold-load, retry offline, resize, rotate and test safe areas, small menus, scroll containment, fullscreen and background/foreground. Verify frame targets and extended memory behavior.
- [ ] Complete a successful timed contract, advance storms and retry failure. Check all four targets with heater upgrades, deliberate collisions, reverse, drift, boost, camera switching, blade angle/height, tire ruts, full hopper and return to depot.
- [ ] Check buying, buying max, blocked purchases, rigs, towers, selling, silo, live market, XP, claims, daily rollover, orders, map waypoints, offline earnings, rebirth and reset in a disposable profile. Verify storm success and expiration.
- [ ] Test physical controller reconnection and analog navigation, simultaneous steer/drive touch, pointer cancellation, tablet keyboard switching, settings and accessibility. Listen for clipping, resume behavior, radio changes, horn and silence during ads. Check mute before a break.
- [ ] Validate backup copy/import and clipboard refusal in a restricted iframe. Test a pre-existing v3 save, real quota exhaustion, private mode, simultaneous tabs and cross-device cloud conflicts. Keep a backup before reset or import.
- [ ] In Firebase Emulator Suite or an isolated staging project, test first claim, duplicate claim, rename, owner isolation, public reads, stale login, offline reconnect, guest mode and board sorting. Recheck `security_spec.md` against deployed rules with authorization. Keep adversarial and load testing isolated from the live database.
- [ ] Validate Inspector, CrazyGames Preview, GamePix Toolkit and the GameDistribution dashboard with approved SDK access. Verify actual filled and unfilled ads, SDK failure, account changes, host mute, repeated clicks and host focus. Test each draft portal preview. Confirm creative eligibility and agreements before publication.
