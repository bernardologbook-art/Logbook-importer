# Pilot Logbook – build and publish guide

This folder is a complete Capacitor project: the same app you tested (logbook, import, world map, Excel/CSV
export, backup) in a real Android/iOS shell, **independent of Claude**.

## What is different from the Claude version
| | |
|---|---|
| Storage | A file on the phone (`logbook.json`), included in the phone's own automatic backup (Google on Android, iCloud on iPhone). "Save backup" in Settings makes a copy you keep. It survives as long as the app stays installed, and normally after a reinstall or new phone if device backup is on. |
| Gmail | Google sign-in (OAuth, read-only `gmail.readonly`). |
| Outlook / Microsoft 365 | Microsoft sign-in (OAuth, read-only `Mail.Read`). Work accounts may need admin approval. |
| iCloud Mail | Apple has no sign-in button for mail. Users create an **app-specific password** and the app reads over IMAP. |
| Privacy | The app never keeps a password or sign-in token. The user signs in each time they import (one tap). Nothing is sent anywhere except to their own mail provider. |

> Not tested: I could only test the web part of the app (parsing, night calculation, logbook, export, storage).
> The native pieces (sign-in screens, the IMAP plugin, the Android/iOS build) are written but **have not been
> compiled or run**. Expect a small fix or two on first build.

## 1. One-time registrations (only you can do these)
Put the resulting IDs in `www/config.js`. They are public identifiers, not secrets.

**Google (Gmail)** – console.cloud.google.com
1. New project → enable **Gmail API**.
2. OAuth consent screen → External → add scope `.../auth/gmail.readonly`.
3. Create two OAuth clients: type **Android** (package `com.pilotlogbook.app` + your signing SHA-1) and type **iOS**
   (bundle ID `com.pilotlogbook.app`). Paste their client IDs into `config.js`.
   For iOS the redirect is `com.googleusercontent.apps.<the part of the client ID before .apps.googleusercontent.com>:/oauth2redirect`.
4. While "Testing", only people you add as test users (max 100) can sign in. To let **anyone** sign in you must submit the app for
   Google verification. `gmail.readonly` is a *restricted* scope, so Google also requires an annual third-party security
   assessment (this can cost thousands). You also need a privacy policy page and a domain.

**Microsoft (Outlook / 365)** – entra.microsoft.com → App registrations → New
1. Supported account types: **Accounts in any organizational directory and personal Microsoft accounts**.
2. Platform: **Mobile and desktop applications** → custom redirect URI `com.pilotlogbook.app://auth`.
3. API permissions: Microsoft Graph → Delegated → `Mail.Read`.
4. Copy the Application (client) ID into `config.js` (`microsoft.clientId`).

**iCloud** – nothing to register. Users follow the note shown in the app.

## 2. Android
Easiest, no Android Studio: put this folder on GitHub; the included workflow (**Actions → Build Android APK**) produces
`app-debug.apk` you can install on any Android phone (allow "install unknown apps").
Or locally: `npm install && npm run add:android && npx cap sync android && npx cap open android`.
Play Store: $25 one-time developer account, a signed release build (Android Studio → Build → Generate Signed Bundle), a
privacy policy, and the Google verification above.

## 3. iOS (needs a Mac with Xcode)
1. `npm install && npm run add:ios && npx cap sync ios && npx cap open ios`
2. In Xcode, target App → Info → **URL Types** → add two: identifier `oauth`, URL schemes `com.pilotlogbook.app` and
   `com.googleusercontent.apps.<your iOS client prefix>`.
3. Make Capacitor see the IMAP plugin: in Xcode create `MyViewController.swift`:
   ```swift
   import Capacitor
   class MyViewController: CAPBridgeViewController {
       override open func capacitorDidLoad() { bridge?.registerPluginInstance(ImapPlugin()) }
   }
   ```
   then in `Main.storyboard` set the view controller's class to `MyViewController` (Module: App).
4. Signing & Capabilities → choose your team. Run on a device.
App Store: Apple Developer Program, $99/year, plus privacy policy and App Review.

## 4. Icons
`npm i -D @capacitor/assets && npx capacitor-assets generate` uses `resources/icon.png`.

## Backup – how it works
* Every change is written immediately to `logbook.json` in the app's private storage.
* Android Auto Backup and iCloud device backup include it automatically (user must have phone backup switched on).
* Settings → **Save backup** shares a `.json` file (to Drive, iCloud Drive, email…); **Restore** merges it back.
* Uninstalling the app removes its data, as on any app; restore from the backup file or device backup.

## Fixed signing key (needed for Google sign-in)
`signing/debug.keystore` is used for every build, so the app's signature never changes between builds.
Its SHA-1 fingerprint is `13:E1:3C:A1:7E:3C:63:CC:8E:A0:6E:F1:42:B5:C9:72:09:A7:AC:91`.
Use this when creating the Google **Android** OAuth client. (It is a personal test key; for the Play Store use your own release key.)

## New in this version
* **Previous experience** (Settings → Previous experience): totals brought forward from before the app. They are added to the totals on the home screen and printed as "BROUGHT FORWARD" in exports.
* **Photos & videos** on every flight (open a flight → Photos & videos → ＋). Stored in the app's private storage on the phone. They are deliberately **excluded from the Google cloud backup** (Android's 25 MB limit would otherwise stop your logbook from backing up at all). Use Share in the viewer to save them elsewhere. Deleting a flight deletes its media.
* **Export to match a paper logbook** (Settings → Export…): ICAO layout (EASA, UK and most national authorities), FAA-style layout, full-data layout, or **Customize columns** to build the layout of any country's logbook (choose, order and rename columns; save it under a name). Choices for time format (HH:MM or decimal), date format, airport codes (ICAO/IATA), page totals every N rows (This page / Previous pages / Total time) and the Brought-forward row.
  Printed logbooks differ by country; the presets follow the common ICAO/FAA structures, and Customize covers the rest. Check the first export against your paper book.
