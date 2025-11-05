# QR Generator (Expo + Expo Router) by timothy

Simple, production-ready QR code generator built with Expo, Expo Router, and TypeScript.

The app generates a unique alphanumeric code on demand, displays it, and renders a QR code. You can quickly copy the code or share it using the native Share sheet. Works on both Android and iOS.

## Overview

- Home screen shows the current code and its QR representation
- Generate a new code using a base36 timestamp plus random uppercase characters
- Copy to clipboard (Expo Clipboard)
- Share via the native Share API

## Tech Stack

- React Native + Expo Router (TypeScript)
- `react-native-qrcode-svg` for QR rendering
- `react-native-svg` (Expo-managed)
- `expo-clipboard` for copy functionality

## Installation

1. Install dependencies

```bash
npm install
```

2. Install required libraries

```bash
npx expo install react-native-svg
npm install react-native-qrcode-svg
npx expo install expo-clipboard expo-file-system expo-media-library
npm install expo-sharing
```

3. Start the app

```bash
npx expo start
```

Open on a device or simulator via the CLI prompts.

## Project Structure

```
app/
  _layout.tsx      # Expo Router stack
  index.tsx        # Home screen with QR code
utils/
  generateCode.ts  # Unique code generator utility
```

## How It Works

- The function `generateUniqueCode` in `utils/generateCode.ts` creates codes like `kfs28c-4FJ92A` by combining a base36 timestamp (lowercase) with 6 random uppercase alphanumeric characters.
- The home screen (`app/index.tsx`) stores the code in React state and renders it with `react-native-qrcode-svg`.
- You can optionally enter a link; if provided, the QR encodes the link instead of the generated code.
- Buttons allow generating a new code, copying to clipboard, sharing the code, and downloading the QR as an image.

## Scanning the QR Code

- Use your device camera or any QR scanner app to scan the QR on screen.
- The scanned content will be the generated alphanumeric code (e.g., `kfs28c-4FJ92A`).

## Optional Enhancements

- Persist a history of generated codes (e.g., `AsyncStorage`) and show a history screen
- Export QR as an image and save/share the image
- Add haptics feedback on button actions
- Theme switching (light/dark) synchronized with system appearance
- Add validation and error toasts for share/copy failures

## Notes

- This project uses TypeScript exclusively and is compatible with Android and iOS.
- Ensure the correct `react-native-svg` version is installed via `expo install`.
