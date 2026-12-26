# BusinessOS Beta 1.17.7

This directory contains the complete static BusinessOS frontend release.

## Website
Serve this folder as a path-preserving directory. Keep `index.html`, `businessos-config.js`, `businessos-app.js`, `businessos-sw.js`, and `manifest.webmanifest` together. The Silyc site root remains separate.

## BusinessOS AI Advisor
The AI Advisor runs in the browser over the currently loaded business page. It summarizes record counts, open and overdue work, upcoming due dates, survey status, and recorded income and expenses. It uses built-in rules and templates; it is not a general-purpose language model. It does not call a paid AI provider or send prompts/workspace data to an AI service.

The advisor gives statistics and practical next-step prompts from recorded data. It can explain the Analytics category chart as plain language with percentage shares, grouping categories under 5% as smaller categories. Requests for the first or second half use record creation dates and explain when there is not enough date data. It does not predict outcomes or provide financial advice. Chat history stays in memory and clears when the user switches business pages or signs out.

## Supabase
BusinessOS cloud snapshots use the private `businessos-files` bucket. Object access is scoped to the organization and business path and limited to authenticated Owners and Administrators. Existing database-only snapshots remain downloadable.

The migrations in this folder are:
1. `supabase/migrations/20261223010000_add_team_messages.sql`
2. `supabase/migrations/20261226000211_businessos_storage_backups.sql`

The Business OS project already has both migrations applied. The app never contains a service-role key or secret key.

## Validation
The bucket, snapshot metadata column, and Storage RLS policies were verified in Supabase. A signed-in browser upload/download and browser end-to-end run have not been performed for this release. See `RELEASE_VALIDATION.md`.

Do not put passwords, payment credentials, patient records, or confidential case details in BusinessOS.
