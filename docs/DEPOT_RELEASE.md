# First drive and depot review

Open http://localhost:3000/ with the development server running. On a fresh save choose Play. For the illustrated introduction choose How to play or Replay tutorial, then Start guided drive. The lesson uses the player's real balance. Previewing the blade is free. Buying it spends game cash.

## Test the experience

1. Hold W, the up arrow, RT or the right Gas pedal. Green arrows lead across fresh snow toward the scale.
2. Watch the truck fill. Choose Sell or keep driving into the scale. Confirm the price on Sell load. Check that the amount earned matches the quote.
3. Visit the workshop. Compare the current and wider blade on the turntable. Rotate the truck, check the remaining price and try Practice steering.
4. Hold the accelerator and steer until the truck turns. On phones use both thumbs. Choose Drive and follow the delivery marker. The first blade goal remains visible until purchased.
5. Open Pause → Garage for the silo, trucks, upgrades and contracts. Inspect a truck and rotate it. Try a purchase on a disposable save. Confirm the equipped rig after reload.

The earlier lesson stopped before explaining upgrades. The new sequence uses real actions, contextual prompts, skip and replay, following [Apple’s game onboarding guidance](https://developer.apple.com/app-store/onboarding-for-games/). The shop and payout share the same price calculation, including player and contract multipliers. The turntable uses the playable truck builder and existing renderer. Repeated parts share geometry via [Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html). The depot details require no extra downloaded textures. See the [Android graphics guide](https://developer.android.com/games/optimize/textures) for texture budget considerations.

## Banner activation

**The local default has no live inventory.** Host eligibility, account approval, privacy settings and ad fill are external. No private credentials belong in this repository.

- **CrazyGames** — Start with Basic. Only Full calls the [CrazyGames banner SDK](https://docs.crazygames.com/sdk/banners/). The [ad rules](https://docs.crazygames.com/requirements/ads/) and [placement guidance](https://docs.crazygames.com/resources/banner-ads-best-practices/) inform the chosen placement. A 300×250 banner may appear beside the pause menu after 45 seconds of play and five seconds of visible pause. Confirm Full eligibility and test in the dashboard preview. No banner runs during driving or a lesson.
- **Standalone Vercel site** — Optional Google Ad Manager display inventory via [Google Publisher Tag](https://developers.google.com/publisher-tag/guides/get-started). Configure the public 300×250 unit path supplied by Ad Manager as `VITE_GAM_UNIT` in the standalone build environment after approval. Leave it blank for ad-free builds. An AdSense client ID cannot be used as an Ad Manager unit path. Placement is beside a timed shift summary with at least 150 pixels of clearance, a conservative gap following [Google’s game placement advice](https://support.google.com/adsense/answer/2768340).
- **Other portals** — Both banners are excluded. Follow [Poki's external resource policy](https://developers.poki.com/guide/external-resources-policy), [GamePix submission guidelines](https://partners.gamepix.com/guidelines/submission) and [Y8 requirements](https://docs.y8.com/studio/game-requirements/). See [platform status](PLATFORM_REQUIREMENTS.md) for host-managed breaks and the GameDistribution game ID requirement.

### Standalone publisher integration

Connect the site's consent manager to the permission gate before enabling ads. Use its evaluated decision on page load and on every permission change. Leave the gate closed for unknown results. The game does not include a consent manager. The publisher must configure the consent signals and privacy settings required by its provider. This callback communicates the existing decision to the game. See [Google's loading guidance](https://developers.google.com/publisher-tag/guides/control-ad-loading) and [tag reference](https://developers.google.com/publisher-tag/reference).

```js
function onPublisherPermissionChanged(allowed) {
  window.timberpeakAdsAllowed = allowed === true;
  window.dispatchEvent(new Event('timberpeak:ads'));
}
```

Test approved test inventory on staging. Withhold permission, grant it, revoke it during loading, rotate the screen, resize the iframe, block the script and leave the summary before load. Verify that the slot disappears, game input recovers and no requests go to unauthorized hosts. Both placements skip screens without space and enforce a local 30-second interval between requests. Confirm click safety, focus handling, no fill and reporting in the actual dashboard. Mobile screens usually have insufficient side space.

Review the [build commands](PUBLISHING_GUIDE.md), [validation record](TESTING_CHECKLIST.md), [performance report](PERFORMANCE_REPORT.md) and [listing copy](SUBMISSION_MATERIALS.md). The five archives are review candidates. GameDistribution needs a real public ID and new build. Check real devices and host dashboards before release. Keep the offline QA build local.
