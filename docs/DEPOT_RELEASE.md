# First drive and depot review

Open http://localhost:3000/ with the development server running. On a fresh save choose Play. For the illustrated introduction choose How to play or Replay tutorial, then Start guided drive. The lesson uses the player's real balance. Previewing the blade is free. Buying it spends game cash.

## Test the experience

1. Hold W, the up arrow, RT or the right Gas pedal. Green arrows lead across fresh snow toward the scale.
2. Fill the 5 m³ training bag. Check that Sell appears only once the bag is full. Choose Sell or press Enter once. The truck should stop on the scale, the bag should empty, and the quoted amount should appear in the bank. Driving across the scale alone does nothing.
3. Choose the highlighted Upgrades button. Compare the current and wider blade on the turntable, rotate the truck and fit the blade. The first delivery includes $145 to cover it. On a replay, the training bag pays for the snow without advancing the bonus cycle.
4. Choose Practice steering. Hold the accelerator and steer until the truck turns. On phones use both thumbs. Choose Drive, then follow the blue order marker. The starter truck now holds 45 m³.
5. Try Upgrades (B), Shop (G), Rebirth (K) and Quests (J). Check the delivery reward in the Driver Log. The second and third loads earn an extra $40 and $80. The cycle then repeats at $20, $40 and $80. Check that progress survives a reload.
6. Use Pause → Garage for the storage silo and contracts. Store a partial load and check the market price. Once you own an auto-melter, toggle it in Settings → Driving to choose between melting snow and filling bags faster.
7. In a timed job, clear the dots inside the gold circle. Check that the end-of-shift payment covers remaining cargo. In Lantern Run, check all seven splits on the results screen and retry to race your best time.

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
