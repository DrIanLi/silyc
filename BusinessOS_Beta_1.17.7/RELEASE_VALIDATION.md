# BusinessOS Beta 1.17.7 validation

## Verified
- GitHub release source includes the AI Advisor navigation entry, page route, local answer logic, and app-shell version.
- Supabase has a private `businessos-files` bucket restricted to JSON with a 50 MB limit.
- Supabase has the `storage_path` snapshot metadata column.
- Supabase has authenticated Storage SELECT, INSERT, UPDATE, and DELETE policies scoped to organization/business paths and Owner/Administrator roles.
- Supabase migration history includes `businessos_storage_backups`.

## Not verified
- Browser end-to-end behavior of the AI Advisor.
- Cloud snapshot upload/download through a signed-in BusinessOS account.
- Browser/mobile layout and offline behavior for this release.
- AI output quality against real workspace data.

The advisor uses local rules and does not send data to an external AI provider.
