# My English

Minimal personal English vocabulary & sentence learning app built with React Native, Expo SDK 58, TypeScript, and `expo-sqlite`.

## Features

1. **Add Sentence**
   - Enter a complete English sentence.
   - Tap one word to set it as the missing word.
   - Enter its Vietnamese meaning.
   - Assign one or more context tags (default: `Daily`, `Business`, `Travel`, `All`) and manage tags dynamically (add, edit, delete).

2. **Library**
   - Combined filters: **Time** (`7 Day`, `30 Day`, `All`) and **Tags** (`Daily`, `Business`, `Travel`, custom tags, `All`).
   - Tap the highlighted word in any sentence to show/hide its Vietnamese meaning.
   - Tap **Review** at the top of the Library section to open the Review popup using the currently filtered sentences.

3. **Review Popup**
   - Random fill-in-the-blank questions matching the exact active Library filters.
   - Shows exact underscore blanks (`_`) and character count.
   - Supports `Submit`, `Hint` (Vietnamese meaning), and `Show` (complete sentence).
   - Tracks `correct / total` and accuracy percentage.
   - Correctly answered sentences do not repeat within the same session; once all are answered correctly, the session finishes cleanly.
   - Includes a close (`X`) button to exit at any time.

## Run in Expo Go

```bash
npm install
npx expo start
```

## Verify

```bash
npm run typecheck
npm test
```

## Build IPA & OTA Updates

The app is preconfigured with `expo-updates`, `runtimeVersion: { policy: "appVersion" }`, and EAS channels (`development`, `preview`, `production`).

```bash
eas login
eas init
eas update:configure
eas build --platform ios --profile preview
```

For JS/UI-only updates after installing the IPA:

```bash
eas update --branch preview --message "Update message"
```
