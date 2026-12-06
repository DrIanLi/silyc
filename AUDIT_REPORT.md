# BusinessOS Button and Startup Audit — Fix 1

## Root cause found

The application startup called `setAuthMode(false)` when entering the sign-in flow. That function unconditionally accessed `#age-field` and `#auth-age`, but neither element exists in the supplied HTML. The resulting null-reference TypeError interrupted the startup/auth-view transition. The related `updateAgeGate()` function also assumed those optional age-gate elements existed.

## Changes made

1. Made `setAuthMode()` safely update optional fields only when those fields exist.
2. Made `updateAgeGate()` tolerate absent optional age-gate elements while still updating the actual sign-up controls.
3. Removed an obsolete service-worker registration for `./sw.js`. The supplied app shell uses `./businessos-sw.js`; the remaining registration points to that actual file.
4. Packaged the HTML as `index.html` for GitHub Pages, alongside its required JavaScript, config, service worker, and manifest.
5. Added a simple app-shell service worker. It does not cache Supabase API data or user records.

## Checks performed

- `node --check businessos-app.js`: PASS
- `node --check businessos-config.js`: PASS
- `node --check businessos-sw.js`: PASS
- HTML parser pass: PASS
- Duplicate HTML IDs: none found
- Required local script references: present (`businessos-config.js`, `businessos-app.js`)
- Required package files: present
- Static scan identified missing `age-field` and `auth-age` elements referenced by the old auth-mode functions; those references are now guarded.

## Remaining verification

A full interactive browser test could not be completed in this environment because the browser runtime blocked local test-site navigation. Therefore, the patch is syntax-checked and statically audited, but actual clicks still need a browser smoke test after the fixed files are deployed to a preview URL.

## Important deployment note

Do not upload only `index.html`. Upload all files in this package to the same GitHub repository root. Keep `businessos-config.js` alongside `index.html`; it contains only the Supabase URL and publishable key, not a secret/service-role key. Supabase authentication, database schema, RLS policies, and Edge Functions remain separate setup tasks.
