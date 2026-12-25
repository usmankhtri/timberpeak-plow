# Timberpeak Plow platform requirements

Official documentation reviewed for this release. A local build qualifies for testing only. Distribution rights, exclusivity, monetization eligibility and account terms remain with the owner. Recheck dashboards before upload.

| Target | Candidate | Decision before publication |
| --- | --- | --- |
| Standalone | `dist` | Existing Vercel target. Verify sign-in and rules in staging. |
| Poki | `build/poki` | Run Inspector and submit for review only after approval. |
| CrazyGames Basic | `build/crazygames` | No ads. Test Progress Save and GameplayStart in Preview. |
| CrazyGames Full | `build/crazygames-full` | Hold for Full Launch eligibility, Preview and ad QA. |
| GameDistribution | Configured build only | Await assigned game hash and dashboard validation. |
| GamePix | `build/gamepix` | Run the Testing Toolkit including host pause and save sync. |
| Y8 | Generic portal candidate | Confirm SDK and packaging requirements in the Developer Portal. |
| itch.io | Generic portal candidate | Preview a draft on desktop and touch devices. |
| Newgrounds | Generic portal candidate | Verify original authorship, content eligibility and iframe preview. |

All portal outputs use relative files, WebGL2 and responsive layouts. They exclude username sign-in, Firebase, the standalone leaderboard, install UI, service worker and social metadata. No tracker, outbound link, rewarded ad or simulated ad is shipped. Host lifecycle calls provide the only portal telemetry. The HTML entry is at archive root. Use HTTP(S), never a file URL. Browser storage may be partitioned by host or top-level site, blocked, evicted or lost in private mode. Test a return visit in the real embed. The Vercel save does not automatically follow a player to another origin.

## Poki

The [HTML5 SDK](https://developers.poki.com/guide/sdk-html5) and [event rules](https://developers.poki.com/guide/sdk-overview) use v2. Initialize before boot, report loading completion after the first WebGL render, and alternate gameplay start and stop around play, menus, pause and summary. Resume, restart and post-summary continuation can request a break. Opening the shop does not request one. User mute survives breaks. Test SDK failure and no fill.

[Requirements](https://developers.poki.com/guide/requirements-quality) include responsive desktop, phone and tablet use, keyboard scroll containment, private browsing, and still and animated thumbnails for global release. Test 640×360, 836×470 and 1031×580. The [external resource policy](https://developers.poki.com/guide/external-resources-policy) blocks outside services by default. Only the Poki SDK is requested. Check the ZIP and event sequence in [Inspector](https://developers.poki.com/guide/inspector). Confirm partner access, creative specifications and distribution terms separately.

## CrazyGames

Use the HTML5 uploader with the contents of the chosen folder and `index.html` at its root. Follow the [launch matrix](https://docs.crazygames.com/requirements/intro/) and [technical limits](https://docs.crazygames.com/requirements/technical/). The total limit is 250 MB and 1,500 files, initial download 50 MB or 20 MB for the mobile homepage. Test desktop landscape, tablet, phone orientation, touch and 4 GB Chromebooks.

[SDK v3](https://docs.crazygames.com/sdk/intro/) is optional for Basic but integrated here. Outside supported local or platform environments the game remains playable. Both variants use [game events and host mute](https://docs.crazygames.com/sdk/game/) and [system device information](https://docs.crazygames.com/sdk/user/). Basic has no banner or midgame request code. Full can show a [300×250 SDK banner](https://docs.crazygames.com/sdk/banners/) beside the pause menu after 45 seconds of play and five seconds in the visible menu, when enough space remains. Full uses [video callbacks](https://docs.crazygames.com/sdk/video-ads/) on continuation from a timed job or Powder Rush result. Follow the [ad rules](https://docs.crazygames.com/requirements/ads/). Never place ads on navigation or interrupt driving.

Enable the [Data module](https://docs.crazygames.com/sdk/data/) in the Progress Save selection. Its string storage has a 1 MB limit and delayed synchronization. Verify guest-to-account conversion, sign-out, second device, quota and immediate exit. Disabled or unavailable Data uses local storage. Validate the setting in Dashboard Preview since localhost behavior can differ. Account linking and proprietary login are absent.

## GameDistribution

The [official SDK implementation](https://github.com/GameDistribution/GD-HTML5/wiki/SDK-Implementation) requires a dashboard game hash, the CDN loader and SDK pause/start events. The adapter initializes GD_OPTIONS before loading and requests showAd from play and summary transitions. Test pre-roll and mid-roll with actual pointer release, no fill, audio and automatic host pause in the dashboard. Use only approved host ads. Do not publish the isolated QA output.

Plan to upload the game files with a root entry. Confirm current archive limits, iframe permissions, orientation and storage support in the account. The [self-hosted wrapper instructions](https://github.com/GameDistribution/GD-HTML5) describe a different ZIP with a referrer parameter. No wrapper, backend, cross-device sync or self-hosting agreement is assumed.

## GamePix

[Submission guidelines](https://partners.gamepix.com/guidelines/submission) allow SDK-free games, restrict third-party SDKs, links, analytics and advertising, and require relative resources, a loading screen and testing in a 640×480 iframe. Test supported mobile orientations and real touch. Use a root-entry ZIP and confirm current file limits in the uploader. The [JavaScript v3 adapter](https://partners.gamepix.com/sdk/doc/javascript) sets manual lifecycle before loading the script, reports percentage, waits for loaded acknowledgement and sends gameStart once. Host pause and resume control simulation and sound. Only continuation from a timed job or Powder Rush result can request an interstitial. Light localStorage progress uses GamePix synchronization. Verify quotas and account changes with the [Testing Toolkit](https://partners.gamepix.com/faq).

## Y8

The [Developer Portal](https://docs.y8.com/studio/overview/) provisions an App ID and Game ID and accepts builds on the Builds tab. [SDK features](https://docs.y8.com/sdk/intro/) include cloud storage, authentication and ads. Public material reviewed did not establish that every ad-free build must use them. Confirm acceptance of the SDK-free ZIP, size limits and host storage before submission. No Y8 adapter or credentials are included. If required, register [development addresses](https://docs.y8.com/sdk/local-development/) and validate initialization, cloud and ad callbacks in a dedicated build. [Game requirements](https://docs.y8.com/studio/game-requirements/) require focus-loss pause and mute, supported orientations and only Y8 advertising. Test the actual iframe and controls.

## itch.io and Newgrounds

- [itch.io HTML5 upload](https://itch.io/docs/creators/html5) accepts a self-contained ZIP without an SDK. Use case-sensitive UTF-8 paths, at most 1,000 files, paths up to 240 characters, 500 MB extracted and 200 MB per file. Select HTML and browser play, preview responsive click-to-play and fullscreen, and enable mobile only after testing. Use local saves and check browser privacy settings. Ship ad-free. The [quality guidelines](https://itch.io/docs/creators/quality-guidelines) do not establish permission for an external ad provider.
- [Newgrounds submission](https://www.newgrounds.com/wiki/help-information/content-submission/games-and-movies) uses a ZIP with root index.html displayed in an iframe. The base game needs no medals or cloud API. Check project filesize allowance, preview, mobile fit, input and local retention. [Game guidelines](https://www.newgrounds.com/wiki/help-information/terms-of-use/game-guidelines) address authorship, AI-prompt-generated games and thumbnails, ad-driven shovelware and third-party tracking notice and opt-out. Confirm original project eligibility with the owner before submission. No external ad or tracking code is present.
