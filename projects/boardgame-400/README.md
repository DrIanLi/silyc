# 400 — Online Starter

This starter adds Firebase Authentication (permanent email/password or temporary anonymous identity), a shared General chat, and a shared leaderboard view to the existing board-game prototype. The game itself remains client-side for now.

## IMPORTANT
This is not production-secure competitive multiplayer. Client-written leaderboard scores can be falsified. Do not use for prizes or official competition until score validation is implemented server-side. Online chat should only be launched with adult supervision and moderation/reporting protections.

## Setup (adult should do these steps)
1. Create a Firebase project and register a Web app in Firebase Console.
2. Enable Authentication: Email/Password and Anonymous.
3. Create Cloud Firestore database. Choose a secure/production starting mode.
4. Copy the Web app config into `firebase-config.js`, replacing `window.FIREBASE_CONFIG = null` with the config object. The web config is not a service-account secret. Never put private service-account credentials in the site.
5. In Firestore Rules, paste/deploy `firestore.rules`.
6. Host on Firebase Hosting or another HTTPS static host. Firebase Hosting quick start: install Firebase CLI, run `firebase login`, `firebase init hosting` in this folder (choose existing project and public directory `.`), then `firebase deploy --only hosting,firestore:rules`.
7. Test using two separate browsers/devices.

## Current online features
- Permanent email/password sign-in (optional)
- Temporary anonymous sign-in with chosen display name
- Shared General chat, message length limit
- Shared leaderboard display
- Profiles document per authenticated user

## Not yet online / not yet secured
- Custom chat rooms, invites, join requests
- Server-authoritative score/game validation
- Moderation queue, block/report controls, rate limiting, profanity filtering
- Rank calculation/score upload integration from completed matches
- Verified profile ownership for imported JSON saves

## Firebase references
Official setup docs: https://firebase.google.com/docs/web/setup
Firestore quickstart: https://firebase.google.com/docs/firestore/quickstart
Security rules: https://firebase.google.com/docs/firestore/security/get-started

Use a parent/adult to set up and supervise the online service. Do not use real names or personal details in usernames or chat.
