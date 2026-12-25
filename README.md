<p align="center">
  <a href="https://timberpeak.vercel.app/"><img src="docs/images/timberpeak-plow.jpg" width="100%" alt="Timberpeak Plow — a red pickup carving through snow in a mountain valley"></a>
</p>

# Timberpeak Plow

**[Play in your browser](https://timberpeak.vercel.app/)** · [First drive](#first-drive) · [Local setup](#local-setup) · [Publishing](docs/PUBLISHING_GUIDE.md) · [Changelog](CHANGELOG.md)

Drive a snowplow through an alpine town, clear roads and sell each full load to build a fleet. Start in a pickup and work toward eight trucks, from the Summit Titan 6×6 to the tracked Apex Sovereign. Every truck has a permanent kit, and later models unlock through levels and rebirths.

Single player · WebGL 2 · Desktop and landscape touch controls · English

## First drive

1. Choose **Play**. Follow the green arrows through fresh snow until the 5 m³ training bag fills.
2. Select **Sell** or press **Enter**. The truck jumps to the weigh station and collects the payout.
3. Open **Upgrades**, fit a wider blade and try the next delivery. The starter truck now holds 45 m³.

To replay the lesson, open **How to play** or **Replay tutorial** from the title screen.

| Mode | Goal |
| --- | --- |
| Free drive | Explore the valley, complete orders and invest in trucks and depot upgrades. |
| Timed Shift | Clear the marked work zone before the clock runs out. |
| Powder Rush | Chain five crystals for triple points and unlimited boost. Aim for 6,000 points in 60 seconds. |

### Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Drive, brake and reverse | W / S or ↑ / ↓ | Hold Gas or Brake |
| Steer | A / D or ← / → | Hold the steering buttons |
| Sell a full load | Enter | Sell |
| Trucks and upgrades | G / B | Shop / Upgrades |
| Pause | P or Esc | Pause |

See [all controls](docs/SUBMISSION_MATERIALS.md#controls) for camera, blade, boost, radio and controller bindings. Settings include reduced motion, high contrast, audio subtitles and graphics presets.

### Install and play offline

Open [the game](https://timberpeak.vercel.app/) in a supported browser and select **Install game** when offered. In Safari on iPhone or iPad, use **Share → Add to Home Screen**. Let the game finish loading online before heading offline. Supported launchers offer Free Drive and Powder Rush shortcuts. Profile changes and fresh rankings need a connection.

[![Touch controls while clearing the road to the depot](public/install-touch.jpg)](https://timberpeak.vercel.app/)

### Saves and usernames

Guest play works without an account. The standalone game saves career progress in the current browser. Choosing a username adds public scores and rankings. **A username identifies a driver but cannot recover the account on another device.** Clearing site data can remove the save and its sign-in. Use the backup tools in Settings before changing browsers. A progress backup does not transfer username ownership.

Portal editions have their own storage and exclude the standalone Firebase sign-in and leaderboard.

## Local setup

Use Node.js 24 with npm and Bun 1.5. The repository tracks `bun.lock`. Run these commands from the project root.

```sh
bun install --frozen-lockfile
npm run build:portal
```

For a local game without production services, serve the portal build with the installed Vite preview server.

```sh
npm run preview -- --outDir build/portal --host 127.0.0.1 --port 4173
```

Open [127.0.0.1:4173](http://127.0.0.1:4173/). For hot reload with test accounts, follow the [local Firebase setup](docs/PUBLISHING_GUIDE.md#username-profiles). **`npm run dev` uses the live Firebase configuration.** Keep account tests on the emulators.

### Checks and builds

```sh
npm run lint
npm test
npm run build:standalone
node scripts/verify-builds.mjs standalone
```

The lint command type-checks the project. The standalone build writes to `dist/`. [Build and verify](docs/PUBLISHING_GUIDE.md#build-and-verify) covers the other targets, ZIP creation and portal checks.

## Repository guide

| Path | Contents |
| --- | --- |
| [src/game](src/game) | Driving physics, snow simulation, vehicle models, contracts, progression and tests |
| [src/components](src/components) | Menus, HUD, garage, map and accessibility controls |
| [src/platform](src/platform) | Portal SDKs, lifecycle, storage and ad placements |
| [src/firebase](src/firebase) | Standalone profiles and rankings |
| [scripts](scripts) | Build verification, browser tests and packaging |
| [docs](docs/README.md) | Release instructions, performance, portal requirements and submission copy |

## Reports and rights

[Report a game issue](https://github.com/usmankhtri/timberpeak-plow/issues/new/choose) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)

Copyright © 2026 Usman Khatri. All rights reserved. See [LICENSE](LICENSE) for the terms covering original game code, branding and assets.
