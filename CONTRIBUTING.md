# Contributing to Timberpeak Plow

Bug reports and gameplay feedback are welcome. This is an all-rights-reserved project. Please discuss a proposed code or asset contribution with the maintainer before preparing it. The [license](LICENSE) describes reuse rights.

## Reporting a problem

Use the [issue forms](https://github.com/usmankhtri/timberpeak-plow/issues/new/choose). Include the game mode, device, browser and steps from the title screen. For a visual issue, include the screen dimensions and orientation. Crop out player names and notifications. Send sensitive reports through the [security process](SECURITY.md).

## Testing an agreed change

1. Start with the [local setup](README.md#local-setup). Keep production profiles and leaderboard data out of tests.
2. Keep the change focused. Add tests for game rules and storage changes alongside the existing tests in `src/game` or `src/platform`.
3. Run `npm run lint`, `npm test` and the relevant builds. Use `node scripts/verify-builds.mjs standalone` for the standalone game or replace `standalone` with the built portal target.
4. For interface changes, try keyboard-only navigation, landscape touch, a short viewport and reduced motion. Include a screenshot and note any untested devices.
5. For changes to hosting or storage, follow the [testing checklist](docs/TESTING_CHECKLIST.md). Test account changes against the local emulators.

Keep generated builds, profile data, keys and machine-specific paths out of commits. Identify the source and usage terms of any new artwork, audio, code or dependency. Do not submit material you lack permission to provide.
