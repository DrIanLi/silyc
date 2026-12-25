# BusinessOS Beta 1.17.6 — Team Messages

## Included changes
- Added a shared Team Messages page to the workspace navigation.
- Added workspace-wide message history, newest-message loading, and manual refresh.
- Added message submission with a 4,000-character limit and clear sending/error states.
- Added a 15-second refresh while the Team Messages page is open and visible.
- Preserved a message draft and cursor position when incoming messages require a re-render.
- Rendered message bodies as escaped text to prevent user-submitted markup from executing.
- Added member-only database read and authenticated self-attributed insert policies in the included migration.
- Added the requested tiny “Ian Li” credit at the bottom of the sidebar.
- Carried forward the Beta 1.17.5 visual refinements and expanded account agreement.

## Setup requirements
Apply `supabase/migrations/20261223010000_add_team_messages.sql` to the intended Supabase project before testing real team messaging. The app code does not apply database migrations automatically.

## Validation status
- JavaScript syntax compilation check: passed during source preparation.
- Static feature integration checks: passed.
- Browser end-to-end testing of this 1.17.6 merged build: not run.
- Live Supabase migration, RLS, cross-account messaging, and production hosting: not verified.
- Do not use Team Messages for passwords, payment credentials, or sensitive client records.
