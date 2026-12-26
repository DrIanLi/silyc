# BusinessOS Beta 1.17.6

This directory contains the complete static frontend release and the Team Messages and Storage migration sources.

## Website
Serve this folder as a path-preserving directory. Keep `index.html`, `businessos-config.js`, `businessos-app.js`, `businessos-sw.js`, and `manifest.webmanifest` together. Do not move these files into the Silyc site root; the root site is preserved separately.

## Team Messages
Team Messages provides one shared conversation channel for members of the active workspace. It supports reading the latest 100 messages, sending messages up to 4,000 characters, manual refresh, and a 15-second foreground refresh. Draft text is retained when incoming messages require a redraw.

## Cloud snapshots and Storage
New cloud snapshots are uploaded as JSON to the private `businessos-files` bucket at `organization_id/business_id/filename.json`. Workspace Owners and Administrators can access files for businesses in their organization. Older snapshots stored in the database remain downloadable.

Cloud snapshots require both the existing `businessos_cloud_backups` table and the private Storage bucket policies. The app uses the authenticated Supabase client; no service-role or secret key belongs in browser code.

## Database migrations
Apply these migrations in order:
1. `supabase/migrations/20261223010000_add_team_messages.sql`
2. `supabase/migrations/20261226000211_businessos_storage_backups.sql`

The migrations use the existing BusinessOS membership helpers. This release's migrations have been applied to the Business OS Supabase project.

## Supabase configuration
`businessos-config.js` contains only the project's URL and browser publishable key. Never put a service-role key, secret key, database password, or email-provider secret in browser code.

## Validation and limitations
The Storage migration and bucket configuration have been applied. A signed-in browser upload/download through the app has not been exercised. Review `TEAM_MESSAGES_TEST_REPORT.md` before enabling Team Messages for real teams.

Do not store passwords, payment information, patient records, confidential legal case information, or other sensitive client data in Team Messages or cloud snapshots.
