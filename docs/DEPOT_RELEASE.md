# First drive and depot review

Open http://localhost:3000/ with the development server running. On a fresh save choose Play. For the illustrated introduction choose How to play or Replay tutorial, then Start guided drive. The lesson uses the player's real balance. Previewing the blade is free. Buying it spends game cash.

## Test the experience

1. Hold W, the up arrow, RT or the right Gas pedal. Green arrows lead across fresh snow toward the scale.
2. Fill the 5 m³ training bag. Check that Sell appears only once the bag is full. Choose Sell or press Enter once. The truck should stop on the scale, the bag should empty, and the quoted amount should appear in the bank. Driving across the scale alone does nothing.
3. Choose the highlighted Upgrades button. Compare the current and wider blade on the turntable, rotate the truck and fit the blade. The first delivery includes $145 to cover it. On a replay, the training bag pays for the snow without advancing the bonus cycle.
4. Choose Practice steering. Hold the accelerator and steer until the truck turns. On phones use both thumbs. Choose Drive, then follow the blue order marker. The starter truck now holds 45 m³.
5. Try Upgrades (B), Shop (G), Rebirth (K) and Quests (J). Check the delivery reward in the Driver Log. The second and third loads earn an extra $40 and $80. The cycle then repeats at $20, $40 and $80. Check that progress survives a reload.
6. Use Pause → Garage for the storage silo and contracts. Store a partial load and check the market price. Once you own an auto-melter, toggle it in Settings → Driving to choose between melting snow and filling bags faster.
7. In a timed job, clear the dots inside the gold circle. Check that the end-of-shift payment covers remaining cargo. In Powder Rush, start driving to begin a 60-second score attack. Follow the crystals or choose a different road. Collect five less than five seconds apart for eight seconds of triple points, longer pickup range and unlimited boost. A drift pickup adds 50 points before multiplication. Check the banked payout and local best after retry and reload.

The earlier lesson stopped before explaining upgrades. The new sequence uses real actions, contextual prompts, skip and replay, following [Apple’s game onboarding guidance](https://developer.apple.com/app-store/onboarding-for-games/). The shop and payout share the same price calculation, including player and contract multipliers. The turntable uses the playable truck builder and existing renderer. Repeated parts share geometry via [Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html). The depot details require no extra downloaded textures. See the [Android graphics guide](https://developer.android.com/games/optimize/textures) for texture budget considerations.

## Truck progression

Shop shows every model immediately. A new purchase requires the listed rebirth, player level and cash together. An owned truck can always be equipped, including the Aurora on earlier saves. The Rebirth Shrine previews the next model. Rebirth resets cash, silo stock, storm level and regular upgrades, so budget for the truck after the reset.

| Truck | Rebirth | Level | Price | Permanent kit | Effect | Kit price |
| --- | ---: | ---: | ---: | --- | --- | ---: |
| Timberpeak Pickup | 0 | 1 | Free | Drop sides | +25% bag capacity | $450 |
| Alpine Ranger 4×4 | 0 | 2 | $1,250 | Rally turbo | +35% boost | $750 |
| Summit Titan 6×6 | 0 | 4 | $4,800 | Hydraulic wings | +16% blade width | $1,900 |
| Aurora Glacier | 1 | 6 | $11,000 | Crystal separator | +25% snow value | $4,200 |
| Forge Ironclad | 2 | 10 | $28,500 | Foundry hopper | +30% bag capacity | $10,500 |
| Lynx Snowcat | 3 | 15 | $74,000 | Glacier cutters | +15% blade width | $26,000 |
| Tempest RS | 4 | 21 | $190,000 | Twin afterburners | +10% speed | $65,000 |
| Apex Sovereign | 5 | 28 | $490,000 | Royal refinery | +40% snow value | $175,000 |

Equip a truck and reach one level above its purchase level to fit its kit in Shop or Upgrades. The same rebirth requirement applies. Kits affect only the equipped truck. Owned trucks and kits persist through rebirth and reload on this device. A progress backup includes them. Standalone cloud profiles sync summary stats only.

The shop compares models with the current workshop levels and each truck's fitted kit. Snow value scales the snow sale price, including silo trades. Quest rewards and fixed delivery bonuses stay separate. Speed assumes an empty truck on a clear road without boost. Prices are initial balance choices. Test time to afford each tier with real players before adjusting the curve.

The modeled [rescue winch and tracks](https://www.prinoth-snowgroomers.com/02_snow-grooming/Downloads/Prinoth_Bison_feel_the_difference_catalogue_printer_friendly.pdf) and [blade wings](https://westernplows.com/resource-articles/winged-plows-versus-v-plows/) draw on real equipment. These are original procedural models. The winch is decorative.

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
