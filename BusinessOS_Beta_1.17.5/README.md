# BusinessOS Beta 1.17.5

This folder contains the static BusinessOS frontend, database migration source, and Edge Function source for the existing team-management backend.

## Website

The app shell is `index.html`. Keep `businessos-config.js`, `businessos-app.js`, `businessos-sw.js`, and `manifest.webmanifest` beside it. Deploy the folder as a path-preserving directory; do not move those files to the Silyc site root.

## Supabase

- Database migration history and details: `supabase/migrations/`
- Edge Function source: `supabase/functions/` (the deployed `invite-inner-account` and `manage-inner-account` functions)
- Deployment status and remaining setup: `SUPABASE_DEPLOYMENT.md`

The live Supabase database and two Edge Functions have already been updated for the 1.16.8 backend baseline; the 1.16.10 account-creation flow and agreement is included here. SQL migration files are included as source history for review and reproducibility; do not blindly re-run them on the already-updated production project.

## Release limitations

This is a beta build. Parent/guardian registration, real email delivery, and full browser end-to-end testing remain incomplete. Do not onboard real customers or store sensitive client, patient, legal, or financial information until the remaining security and privacy work is reviewed.


## Account creation

Current account-creation update: `BUSINESSOS_BETA_1.16.10_ACCOUNT_CREATION.md`. Earlier 1.16.10 reliability notes: `BUSINESSOS_BETA_1.16.10.md`. Agreement draft: `ACCOUNT_AGREEMENT.md`. Sign-in remains separate. Under-18 approval requires server-side Edge Functions that are documented but not yet deployed; under-18 registration is intentionally blocked until those functions are active and tested.


## Current release — Beta 1.17.5

This release restores the layouts designed for each screen and updates the visual system with warmer colors, quieter borders, and more measured card shapes. It retains the 13 founder-focused workspaces added in 1.17.4. See `BUSINESSOS_BETA_1.17.5.md` for details.


## Beta 1.17.1 maintenance fix

- Corrected multi-step form validation so required inputs in hidden wizard stages do not block the active step.
- Corrected the landing-page workspace catalog count to 160.
- Updated the service-worker cache name to ensure clients receive the corrected app shell.

Browser test results and environment limitations are documented in `BROWSER_TEST_REPORT.md`.


## Beta 1.17.2 maintenance update

- Improved status and date consistency for open work, reminders, reports, invoices, projects, and documents.
- Added visibility for pending financial transactions without including them in actual totals.
- Strengthened survey validation and active-business scoping.
- Improved missing-data handling in inventory, workload, cash-flow, invoice, and project summaries.
- Updated the service-worker cache key.

