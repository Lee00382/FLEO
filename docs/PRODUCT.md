# Product scope

FLEO is a personal finance tracker focused on understandable balances and reliable transaction history.

## Primary views

| View | Current milestone | Next iteration |
|---|---|---|
| Home | Remaining monthly budget, income/spending, quick expense entry, compact savings companion, recent activity, net worth | Recurring payments, cash flow calendar |
| Activity | Local transaction list, search, add/edit/delete, categories, owned-account transfers | CSV mapping, automatic categorization, Plaid Sandbox |
| Plan | Monthly budget, savings goals, allocated goal amounts, direct access to each goal's wardrobe | Category budgets, scheduled contributions, Flight Path |
| Assets | Manual USD/KRW accounts, assets vs liabilities, balance snapshots | Account freshness and sandbox connections |
| Settings | Language and base display currency | Data export, wipe, theme, optional secure sync |
| Companion | Three body shapes, four goal-specific outfits, three shared backdrops, optional native motion that respects Reduce Motion | Individually interchangeable accessories and richer character animation |
| Decide | Pasted link, manual final price, budget/account/goal scenario, saved assumptions and actual expense comparison | Native share intake, server-side product extraction, cash-flow schedule, optional satisfaction follow-up |

## Brand

**FLEO** is a working name representing Fly + Flow. The product uses the user-selected white swallow silhouette on navy. The separate mascot is a navy/ivory swallow with a forked tail.

The swallow represents good news and a steady path forward, not a promise of investment results. Real financial numbers remain clear and neutral.

## Current constraints

- All sample accounts and transactions are **DEMO**, never actual bank data.
- No live account connection in this milestone.
- USD/KRW conversion uses one explicitly fake fixed rate for interface testing.
- Local SQLite is a prototype data store; it is not a production security boundary.
- No in-app purchases, financial products, trading, transfers of real funds, advertising, or public user accounts.

## Planned differentiators

1. **Goal wardrobe (initial version implemented)**: each savings goal can have its own everyday, travel, home or study outfit. The title suggests a look, but the user can override it freely. Body shape, backdrop and motion are shared settings. No purchase or wealth threshold unlocks clothing.
2. **Feathers**: cosmetic points for useful financial housekeeping, not for wealth or spending volume.
3. **Flight Path**: projection of goal completion under stated income/expense assumptions.
4. **Money Inbox**: only uncertain classifications, stale connections, and meaningful exceptions require review.
5. **Decide / Decision Replay (initial version implemented)**: compare purchases, then link actual expense amounts to saved assumptions. Satisfaction feedback and full future cash-flow planning remain later work.
6. **Cross-border manual assets**: useful for one-country and multi-country users without requiring Korean bank integrations.

Nest branches are deferred as a future optional idea. They are not displayed in the current app. Existing goal allocation data and the legacy progress calculation remain intact.

## Interaction standards

- Budget information comes before decorative content.
- Secondary screens use compact fixed back navigation; entry forms use a fixed close toolbar.
- Android overscroll stretching and iOS bounce are disabled on the shared scrolling surfaces.
- Only the character transforms during animation; card dimensions stay fixed.
- Motion stops when the screen loses focus, the app becomes inactive, or Reduce Motion is enabled.
- Development-server connectivity and a standalone installed app are distinct test paths. A successful JavaScript export is not an installed APK test.
