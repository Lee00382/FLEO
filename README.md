# FLEO

<img src="mobile/assets/images/icon-dev.png" width="88" alt="FLEO swallow">

A local-first personal finance app built with Expo, React Native, TypeScript and SQLite. FLEO helps someone compare a planned purchase with their remaining budget and a savings goal, then revisit the decision after the actual expense posts.

## Walkthrough

1. On **Home**, review the sample monthly budget and recent activity.
2. In **Plan**, choose a savings goal and adjust the amount allocated to it. Each goal has a customizable swallow companion.
3. In **Decide**, enter a price and compare paying with cash or credit. Save the assumptions without posting an expense.
4. Add the actual expense in **Activity**. Link it to a saved decision and compare the forecast with the final amount.
5. Review account balances in **Assets**. A card payment is a transfer. Recording it as another expense would double count the purchase.

The app uses integer cents for USD and whole won for KRW. A fixed sample exchange rate supports display testing. All seeded accounts are fictional. The app does not connect to banks or move money.

## Development

Use Node.js 24, npm and an Android development environment with JDK 17 and the Android SDK.

```sh
cd mobile
npm ci
npm run typecheck
npm run lint
npm run test:logic
node --test ../tests/database-contract.test.cjs
npm run android
```

To check JavaScript bundling separately, run `npx expo export --platform android` from `mobile`. This produces a bundle for a native runtime. A signed release build and physical-device testing are separate steps.

## Code map

| Directory | Responsibility |
| --- | --- |
| [mobile/app](mobile/app) | Navigation and screens |
| [mobile/src/domain](mobile/src/domain) | Money, transfers, purchase forecasts and goal rules |
| [mobile/src/data](mobile/src/data) | SQLite, migrations and demo fixtures |
| [mobile/tests](mobile/tests) | Domain rules, persisted decisions and replay |
| [tests](tests) | SQLite contract tests with Node's built-in database |

See [financial rules](docs/DATA_RULES.md) and [product scope](docs/PRODUCT.md). This portfolio prototype is for sample data. Avoid entering real credentials or sensitive financial information. The Expo template license is retained under `mobile/LICENSE`.
