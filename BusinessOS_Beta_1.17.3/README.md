# BusinessOS Beta 1.17.3

This is the BusinessOS static frontend release. Its files stay together in this directory so the app can be served at a subpath of Silyc.com.

## What changed

The Overview now puts open tasks, direct add actions, actual revenue and profit, workspace operations, and recent activity first. The main menu keeps four common destinations visible and places less-used tools under More. New workspaces start with the flexible General Workspace.

## Backend

This release changes the frontend only. It adds no database migrations or Edge Function changes. The app connects to the existing Supabase project through the browser-safe publishable key in `businessos-config.js`; never put a secret or service-role key in frontend files.

## Beta limitations

Parent or guardian approval, email delivery, and full live browser testing remain incomplete. Keep sensitive personal, customer, patient, legal, and financial information out of this beta until the documented privacy and security work is complete.
