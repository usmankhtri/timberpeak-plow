# Timberpeak Plow publishing guide

Local review branch `codex/multiplatform-publishing` starts at `1b9ae3f` in [the project repository](https://github.com/usmankhtri/timberpeak-plow). The default build remains the standalone app for [timberpeak.vercel.app](https://timberpeak.vercel.app/).

## Standalone release checks

The production canonical URL is https://timberpeak.vercel.app/. The sitemap and robots file point to it. For a new domain update both files, the canonical, the social URLs and structured data together. Verify the 1200×630 social image, crawler access, indexing and search appearance after deployment. The [Google title guidance](https://developers.google.com/search/docs/appearance/title-link) and [snippet guide](https://developers.google.com/search/docs/appearance/snippet) explain how search previews are selected.

Use the database ID configured in `firebase-applet-config.json`. Merge the four definitions in [firestore.indexes.json](../firestore.indexes.json) with existing indexes for that database, keeping all unrelated indexes and field overrides. Check status in the Firebase console using the [index guide](https://firebase.google.com/docs/firestore/query-data/indexing). The leaderboard filters public profiles and [orders before limiting](https://firebase.google.com/docs/firestore/query-data/order-limit-data) to 25. While an index is unavailable, a labeled sample can be shown. Cached results are marked. Portal builds exclude sign-in and global rankings. Powder Rush records are local.

### Username profiles

For local review, start the Firebase CLI with `firebase emulators:start --config firebase.emulators.json --only auth,firestore --project demo-timberpeak` and run `npm run dev:profiles` in another terminal. Use http://localhost:3000/ and keep both processes running. This mode uses a temporary, local default database, separate from production. The tested environment used Firebase CLI 16.0.1 and Java 25. With Chrome and playwright-core available, run `node scripts/profile-smoke.cjs` against this mode. The script blocks external traffic.

Production uses [timberpeak-plow-73d91](https://console.firebase.google.com/project/timberpeak-plow-73d91/overview), the default Firestore database in `us-central1` and [Firebase anonymous sign-in](https://firebase.google.com/docs/auth/web/anonymous-auth). The public client configuration is in `firebase-applet-config.json`. Never ship administrator credentials. The Vercel deployment builds the client. Firebase deployments run separately.

To update the database, review the existing indexes and the diff to [firestore.rules](../firestore.rules). Use `firebase deploy --only firestore --project timberpeak-plow-73d91` from the repository root with Firebase CLI 16.0.1. Keep `firebase.emulators.json` local. For initial provider setup use `firebase deploy --only auth --project timberpeak-plow-73d91`. Verify that `timberpeak.vercel.app` is authorized, anonymous sign-in is enabled and automatic anonymous user deletion is off after provisioning. Confirm all four indexes are ready before testing the leaderboard.

The username is public. The [browser session](https://firebase.google.com/docs/auth/web/auth-state-persistence) establishes ownership. Guest mode pauses uploads and keeps that credential. Clearing site data, losing a device or ending a private session can leave a name inaccessible. The new project starts with an empty leaderboard. No identities or cloud records were transferred from the former project. The browser save for the game is independent of Firebase. Never transfer a claim on the strength of a name alone. Leave automatic deletion of anonymous users off until a process exists for retiring related claims and scores.

## Build and verify

Use the directory containing package.json, bun.lock and vite.config.ts. The tested toolchain was Node 24.20, Bun 1.5.0 and npm 12.2.3. Bun installs dependencies, npm runs package scripts. Use a clean checkout for distribution.

```sh
bun install --frozen-lockfile
npm test
npm run lint
npm run build:standalone
npm run build:portal
npm run build:poki
npm run build:crazygames
npm run build:crazygames-full
npm run build:gamepix
npm run verify:builds
bun audit
```

The audit currently reports three moderate build-tool advisories. See [source findings](SOURCE_AUDIT.md). Do not blindly upgrade across major versions or trust blocked install scripts. `npm run lint` runs TypeScript without emit. `npm run build` retains the default standalone behavior. Portal outputs live outside dist so building one never packages another or overwrites Vercel output.

| Build | Directory | Purpose |
| --- | --- | --- |
| `build:standalone` | `dist/` | PWA, optional accounts, statistics and leaderboard |
| `build:portal` | `build/portal/` | No SDK, ads, authentication or worker |
| `build:poki` | `build/poki/` | Poki v2 |
| `build:crazygames` | `build/crazygames/` | Basic, no ads |
| `build:crazygames-full` | `build/crazygames-full/` | Full, midgame and eligible pause banner |
| `build:gamepix` | `build/gamepix/` | GamePix v3 manual lifecycle |
| `build:gamedistribution` | `build/gamedistribution/` | Dashboard hash required |

For GameDistribution set `VITE_GD_GAME_ID` in the local process or an ignored `.env.gamedistribution.local` to the **public game hash** assigned in the dashboard. VITE-prefixed values are public. Never supply account tokens, private keys or server credentials. Run `npm run build:gamedistribution` followed by `node scripts/verify-builds.mjs gamedistribution`. No real ID was supplied. An isolated test used `--outDir build/qa-gd` with a nonproduction value and all external requests intercepted. Never upload that directory.

## Installed game

The live site supplies regular and [maskable icons](https://web.dev/articles/maskable-icon), an Apple touch icon, two [installation screenshots](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/screenshots) and [launcher shortcuts](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/shortcuts). The browser decides which features to show. Keep the maskable truck inside the center safe circle. Keep screenshots and social cards out of the offline precache.

After building the standalone game, run `node scripts/pwa-smoke.cjs` with Chrome and playwright-core available. The test verifies image dimensions, uses a simulated install offer, reloads offline and opens both shortcuts. Check installation, updates and icon crops on real devices before a store release. Never clear a player's site data to test an update.

## Preview and package

Serve the selected folder over HTTP. For example, `npm run preview -- --outDir build/poki --host 127.0.0.1 --port 4181`. Use separate ports or fresh browser profiles to isolate storage and prevent a standalone service worker from intercepting portal tests. A local SDK-free fallback cannot prove that hosted integration works.

Run `./scripts/package.ps1` in PowerShell after the builds. It rechecks asset references, refuses unexpected files, packages the five ID-free candidates into a fresh directory under build and checks the decompressed files against the originals with SHA-256. Use the directory printed by the packaging command.

Each verified archive has index.html at the root, three relative assets and the shared third-party notices. Open the ZIP before submission and verify the names and case. Never upload the whole build tree, source directory, environment files, QA fixtures or standalone dist to a portal. Artifacts are ignored in Git and must be rebuilt after checkout.

## Advertising

See the [placement and activation guide](DEPOT_RELEASE.md) before enabling inventory. The default standalone configuration has no unit. No portal ZIP contains Google Publisher Tag. CrazyGames Full requires separate eligibility.

## Portal validation

1. Read the [platform requirements](PLATFORM_REQUIREMENTS.md) and confirm rights and eligibility. Keep publication, licensing and exclusivity decisions with the owner.
2. In [Poki Inspector](https://inspector.poki.dev/) load only the Poki ZIP. Watch initialization, one loading completion, first input, menu stop, resume break then start, restart, loss of focus, return to title and timed summary. Confirm no SDK events during ads, no duplicate starts, no input leakage, preserved prior mute and recovery from no fill. Check the network panel for unauthorized requests. Try private mode, tablet and keyboard scrolling.
3. Select CrazyGames Basic first unless Full is authorized. Upload HTML5 files, enable the Data module under Progress Save and test in Dashboard Preview. Check start/stop, SDK mute, account changes and storage. Only in Full, verify the midgame callbacks on Try Again or Next Storm. Local testing can use the official muteAudio query setting.
4. Use the GamePix Testing Toolkit for loading percentages, loaded acknowledgement, first start, host pause/resume, iframe resize, local progress synchronization and between-shift ads. For GameDistribution verify the assigned ID, first play and subsequent breaks, host events and mobile pointer activation.
5. Use the generic archive in private itch.io and Newgrounds previews once authorized. Check Y8 portal requirements before choosing the generic package. Do not present it as a Y8 SDK integration.
6. Complete [remaining QA](TESTING_CHECKLIST.md), capture real media and adapt the [submission copy](SUBMISSION_MATERIALS.md). Recheck the signed-in and signed-out standalone app using a staging backend.

## Change control

Review `git diff origin/main...HEAD` and `git log --reverse --oneline origin/main..HEAD`. Obtain the owner's confirmation before pushing this branch and opening a PR. Check connected preview deployment behavior before pushing. Do not merge or change production hosting, Firebase or commercial terms without separate authorization. To compare the original use a separate checkout of `1b9ae3f`. Preserve user backups and existing production resources.
