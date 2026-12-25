# Security reports

The deployed game and its current source on `main` are the active release. Use the [repository security page](https://github.com/usmankhtri/timberpeak-plow/security) to look for **Report a vulnerability**. If private reporting is unavailable, ask the [maintainer](https://github.com/usmankhtri) for a private contact channel. A public request for contact should contain no technical details.

Privately include the affected build, browser, expected behavior, observed impact and the smallest reproduction using your own test data. Do not include session credentials, API tokens, exported saves or another player's data.

Use [local Firebase emulators](docs/PUBLISHING_GUIDE.md#username-profiles) for account and access-rule testing. Do not try to take another driver's name, access private records or disrupt the live leaderboard.

## Data boundaries

- The browser holds the Firebase session and the local career save. A public name is insufficient proof of ownership.
- The leaderboard exposes player-selected names and scores. Avoid personal information in a username.
- Firestore access rules restrict private profiles to the signed-in owner. Scores come from the game client and are unsuitable for prize adjudication.
- Firebase web configuration is public client configuration. Never commit service-account files, administrative tokens or private keys.

See [data invariants](security_spec.md), [database rules](firestore.rules) and the [release checklist](docs/TESTING_CHECKLIST.md).
