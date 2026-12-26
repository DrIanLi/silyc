# BusinessOS Beta 1.17.6 — Team Messages and Cloud Storage

## Included changes
- Added a shared Team Messages page to the workspace navigation.
- Added workspace-wide message history, newest-message loading, and manual refresh.
- Added message submission with a 4,000-character limit and clear sending/error states.
- Added a 15-second refresh while the Team Messages page is open and visible.
- Preserved a message draft and cursor position when incoming messages require a re-render.
- Rendered message bodies as escaped text to prevent user-submitted markup from executing.
- Added member-only database read and authenticated self-attributed insert policies for Team Messages.
- Added private Supabase Storage for cloud snapshot JSON files, with organization and business scoped paths.
- Restricted snapshot file reads and writes to workspace Owners and Administrators.
- Kept older database-only cloud snapshots downloadable.
- Added the requested tiny “Ian Li” credit at the bottom of the sidebar.
- Carried forward the Beta 1.17.5 visual refinements and expanded account agreement.

## Supabase setup
Apply these migrations in order to the intended Supabase project:
1. `supabase/migrations/20261223010000_add_team_messages.sql`
2. `supabase/migrations/20261225020000_businessos_storage_backups.sql`

The Storage migration creates or hardens the private `businessos-files` bucket, adds the optional `storage_path` metadata field, and adds RLS policies limited to workspace Owners and Administrators. App code does not apply migrations automatically.

## Validation status
- Team Messages migration: applied to the Business OS project.
- Storage bucket and scoped RLS migration: applied to the Business OS project.
- App syntax and browser end-to-end testing: not run for this storage change.
- Live upload/download through a signed-in BusinessOS account: not verified.
- Do not use Team Messages or cloud snapshots for passwords, payment credentials, or sensitive client records.
