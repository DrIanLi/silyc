# BusinessOS Beta 1.17.6

This directory contains the complete static frontend release and the Team Messages database migration source.

## Website
Serve this folder as a path-preserving directory. Keep `index.html`, `businessos-config.js`, `businessos-app.js`, `businessos-sw.js`, and `manifest.webmanifest` together. Do not move these files into the Silyc site root; the root site is preserved separately.

## Team Messages
Team Messages provides one shared conversation channel for members of the active workspace. It supports reading the latest 100 messages, sending messages up to 4,000 characters, manual refresh, and a 15-second foreground refresh. Draft text is retained when incoming messages require a redraw.

The included migration is:
`supabase/migrations/20261223010000_add_team_messages.sql`

The migration uses the existing `private.businessos_is_member(uuid)` membership helper and enables RLS on `public.team_messages`. Only apply it after verifying that the helper exists in the target database and reviewing the policy behavior. This repository update does not apply the migration to Supabase.

## Supabase configuration
`businessos-config.js` contains only the project's URL and browser publishable key. Never put a service-role key, secret key, database password, or email-provider secret in browser code.

## Validation and limitations
JavaScript syntax compilation and static integration checks passed during preparation. Browser end-to-end testing and live Supabase validation have not been run for this merged build. Review `TEAM_MESSAGES_TEST_REPORT.md` before enabling the feature for real teams.

Do not store passwords, payment information, patient records, confidential legal case information, or other sensitive client data in Team Messages.
