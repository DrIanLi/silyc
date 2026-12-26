# BusinessOS Beta 1.17.7 — Local AI Advisor

## Included changes
- Added an AI Advisor page to the workspace navigation.
- Added summaries of records, open work, completed work, overdue items, and dates due within seven days.
- Added local answers about surveys and recorded income and expenses.
- Added quick prompts for a workspace summary, urgent work, a next step, and money statistics.
- Kept prompts and advisor replies in browser memory only.
- Used built-in business rules and templates; no paid model API or external AI service is called.
- Carried forward private Storage backed cloud snapshots from Beta 1.17.6.
- Preserved older database-only cloud snapshot downloads.

## AI Advisor scope
The advisor is a small, domain-specific local assistant, not a general-purpose language model. Its answers come from records already loaded for the selected business page. It does not learn from conversations, predict outcomes, or provide financial advice.

## Supabase setup
The AI Advisor requires no additional database migration or API key. Cloud snapshots require these migrations, already applied to the Business OS project:
1. `supabase/migrations/20261223010000_add_team_messages.sql`
2. `supabase/migrations/20261226000211_businessos_storage_backups.sql`

## Validation status
- Supabase bucket, snapshot metadata column, and four Storage RLS policies: verified in the Business OS project.
- AI Advisor browser behavior and signed-in snapshot upload/download: not exercised.
- JavaScript tests: not run for this change.
