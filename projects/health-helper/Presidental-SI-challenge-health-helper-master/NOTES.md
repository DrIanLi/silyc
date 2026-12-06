# Health Helper — Version 1.3 notes

## SDK

- Expo SDK: **58**
- Keep SDK 58 unless Expo Go on the phone changes.

## Run it

The app is in the `health-helper` folder. Open two terminals there:

1. Start the computer-only AI helper:

   ```text
   npm run helper
   ```

2. Start Expo on the same Wi-Fi as the phone:

   ```text
   npx expo start --lan
   ```

Scan the Expo QR code with Expo Go. The current helper address is:
`http://192.168.0.74:8787`.

If the computer's Wi-Fi address changes, update `EXPO_PUBLIC_HELPER_URL` in the local `.env` file and restart Expo. A tunnel can connect Expo Go to Metro, but it does not automatically make the AI helper reachable; use `--lan` on the same Wi-Fi.

## Web version

- Expo web packages were installed with `npx expo install react-dom react-native-web @expo/metro-runtime`.
- The web app keeps the same phone layout inside a centered, 400-pixel-wide frame. Native Expo Go does not use that web-only frame.
- On the web, AI requests go to `/api/ask`. Expo Go continues to use `EXPO_PUBLIC_HELPER_URL` and the local helper.
- For optional local web testing, set `EXPO_PUBLIC_WEB_API_URL=http://127.0.0.1:8787` in the ignored `.env` file and run `npm run helper` in another terminal. Leave it unset when deploying so production uses the Vercel function.
- Start the web version with:

  ```text
  npx expo start --web
  ```

## Put it online with Vercel

The repository root contains `vercel.json`, the committed `dist` web bundle, and the `api/ask.js` Vercel function. Keep the Vercel project's Root Directory set to the repository root. Vercel serves `dist` directly and does not run Expo during deployment. When the app changes, regenerate the bundle locally with PowerShell (`$env:NODE_ENV='production'; npx expo export -p web`), copy the generated `health-helper/dist` contents into the root `dist` folder, then commit and push the updated bundle.

In Vercel Project Settings → Environment Variables, add these two server-only variables for Preview and Production:

- `KEYGEN_URL`
- `KEYGEN_TOKEN`

The Vercel function reads those names on the server, calls `getKey()`, and never sends the MindDo token or returned AI key to the browser. Keep `health-helper/.env` ignored and never paste its values into Expo public variables. `OPENAI_MODEL` is optional; the code defaults to `gpt-5.4-mini`.

After connecting the GitHub repository, Vercel can build on each push. No additional Vercel environment variable is required. The only non-environment setting to check is that the project Root Directory remains the repository root.

## API key safety

- The AI connects through `getKey()`.
- Available model containing “luna”: `gpt-5.6-luna`.
- The helper gets the real OpenAI key through `getKey()` in `health-helper/ai-helper/getKey.js`.
- Keep `KEYGEN_URL` and `KEYGEN_TOKEN` in `health-helper/.env` on the computer only.
- `.env` is ignored by Git. The phone never receives the MindDo token or OpenAI key.
- Keep `OPENAI_MODEL=gpt-5.4-mini` unless the project owner intentionally chooses another model.
- The project brief is read from `BRIEF.md` and sent as the AI system instructions with every request.

## What is done in Version 1

- Enter symptoms and get a careful AI first guess.
- Show a call-a-doctor/trusted-adult notice whenever the AI is unsure.
- Enter temperature and heart rate, save them on the phone, and share them only with the opt-in switch.
- Ask the AI a real health question and receive a safe answer.
- Show `Thinking…` and disable AI buttons while a request is running.
- Keep AI requests in the small, server-only `health-helper/ai-helper/askOpenAI.js` helper.

## What is done in Version 1.1

- Show broad, clearly labeled guides for temperature and heart rate.
- Save body numbers once per day on the phone and show a simple 7-day trend.
- Log sleep hours once per day on the phone and show the latest seven entries.
- Keep all logs local; the AI only receives body numbers when the sharing switch is on.

## What is done in Version 1.2

- Add Expo web dependencies while keeping Expo SDK 58.
- Render the complete app inside a phone-sized web frame.
- Add the server-only Vercel `/api/ask` function for online AI requests.
- Keep the existing local AI helper path for Expo Go.

## What is done in Version 1.3

- Deploy the working web bundle directly from the root `dist` folder.
- Keep only `/api/ask` server-side for online AI requests.
- Remove Expo from Vercel's deployment/build step.

## Maybe Later

- Add richer age-aware guidance with a trusted medical source.
- See emergency signs that mean get help right away.
- Answer AI follow-up questions to explain symptoms better.
- Show a symptom summary to a parent or doctor.
- Set a daily reminder to check temperature.
- Delete all saved health data from the phone.

## Save point

- Verification: `npm run lint` passed, `npx expo install --fix` completed, `npx expo-doctor` passed all 20 checks, and `npx expo export --platform android` passed.
- Expo LAN link: `exp://192.168.0.74:8081`.
- QR image: `expo-go-qr.png`.
- Current GitHub save point: `89a83a6` on `origin/master`.
- The web/Vercel setup is ready for the next push after any future changes.
