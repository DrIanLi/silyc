# BusinessOS Beta 1.17.4

This is the static frontend for BusinessOS. Keep these files together so the app can be served at a subpath of Silyc.com.

## What changed

BusinessOS now has 173 workspace types. Startup Launchpad is the default for a new workspace. New founder-focused workspaces include Furniture Resale & Flipping, Marketplace Resale, and Economic Scenario Research. Each new workspace describes who it is for, provides relevant record forms, and offers a short starting guide.

## Backend

This release uses the existing Supabase records table and requires no database migrations or Edge Function changes. The browser-safe publishable key is in `businessos-config.js`; never put a secret or service-role key in frontend files.

## Beta limitations

Parent or guardian approval, email delivery, and full live browser testing remain incomplete. Keep sensitive personal, customer, patient, legal, and financial information out of this beta until the documented privacy and security work is complete.
