# Financial data rules

## Amounts and currencies

- Store monetary amounts as integer minor units (`USD` cents; `KRW` won).
- Keep the original transaction currency. Currency conversion is for display, not to rewrite records.
- A foreign exchange value must retain source and observation timestamp when a live FX provider is added.
- The sample rate `1 USD = 1,400 KRW` is fixture data only; it must never be presented as today's rate.

## Accounts and net worth

- Checking, savings, cash, investment and other are assets.
- Credit and loan balances are liabilities, stored as **positive amount owed**.
- Net worth = sum of converted assets minus sum of converted liabilities.
- Cash availability should be separate from net worth.
- Snapshot balance changes do not automatically create income or expense transactions.

## Consumer spending

- A card purchase is an expense and increases the owed credit balance.
- Paying that credit balance is a transfer from checking to credit, not a second expense.
- Transfers between owned accounts do not count as income or consumption.
- Refunds reduce net spending.
- In the current prototype, changing an account opening/snapshot balance can alter reconstructed balances; a proper dated snapshot ledger belongs in a later milestone.

## Imported transactions (next milestone)

- Provider identifiers should be unique per connection/account, not globally.
- Preserve the raw provider category and user override separately.
- `pending` and `posted` records must be reconciled rather than blindly appended.
- Incremental sync must process added/modified/removed events and persist the sync cursor after successful reconciliation.
- Repeated webhook notifications and CSV imports must be idempotent.
- Do not promise exactly-once delivery from an external provider. Enforce an effectively-once result at the data store with unique keys and transactions.

## Goals and Feathers

- Nest branches derive deterministically from funded/allocated goal progress; a goal is not an additional financial asset.
- Multiple goals should not silently earmark more cash than the user intends.
- Feathers, when implemented, are noncash cosmetic points. Grant rewards with one event ID per action and bounded earning rules.
- Never reward spending more, moving real money repeatedly or daily login streak compulsion.

## Purchase decisions

- Store a decision's input assumptions and calculated output together, separately from transactions. Validate the snapshot before saving; replay uses the original assumptions.
- Amounts remain integer minor units in the selected account's native currency. Cross-currency budget display uses labeled demo FX.
- Cash preview subtracts the price from the selected balance; credit preview adds the price to the amount owed. Do not double count a future repayment as spending.
- Goal projection is `ceil(max(0, target - allocated) / monthlySaving)` before purchase and `ceil(max(0, target - allocated + price) / monthlySaving)` after purchase. This assumes the price is diverted from this goal and contributions are constant. It does not move goal allocations.
- Waiting or skipping does not automatically create savings or cosmetic points.
- Link only an existing expense in the same currency; one expense can belong to only one decision. Deleting the expense clears the reference. Editing its amount updates the comparison, but not the original scenario.
- Appearance selection is cosmetic. Do not infer age or financial eligibility from the selected swallow.
