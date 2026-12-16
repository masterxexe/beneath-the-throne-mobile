# The Hollow Crown — Android wrapper

This folder packages a **static web build** of The Hollow Crown (the browser game also called Beneath the Throne) into an Android app. It does not change the game. Capacitor is used instead of a Trusted Web Activity because a TWA only displays a site that is already hosted with Digital Asset Links. This wrapper copies whatever folder you give it into the app, so a closed-test build can work offline and does not have to wait on hillbillyai.com.

The copy in `btt-web-playtest/` is an old snapshot. A newer game is developed elsewhere. Point `--web-dir` at that newer static folder when you are ready to upload. Do not upload an AAB of this old snapshot: its images are about 350 MB, and Play’s base module download limit is 200 MB.

Suggested application id, already set in the project: `com.hillbillyai.hollowcrown`. Play will not let you change it after the first upload.

## What you need

- Node.js 22 or newer
- JDK 21
- Android SDK with platform `android-36` and build-tools `36.0.0`
- `ANDROID_HOME` (or `ANDROID_SDK_ROOT`) pointing at that SDK

```bash
cd android-wrapper
npm ci
```

`npm ci` installs Capacitor. It does not create a keystore.

## Build a debug APK from a static folder

Default folder is the old snapshot at `../btt-web-playtest`. Pass `--web-dir` for any other static build that contains `index.html`.

```bash
export ANDROID_HOME="$HOME/Android/Sdk"   # your SDK path
npm run debug -- --web-dir ../btt-web-playtest --version-code 1 --version-name 1.0.0
```

The APK is written to:

`android/app/build/outputs/apk/debug/app-debug.apk`

Install it on a phone with USB debugging:

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

A debug APK is signed with the automatic debug keystore on this machine. Do not upload it to Play.

`npm run sync -- --web-dir /path/to/static/folder` only copies the site into `www/` and into the Android project. It does not compile.

The copy skips `node_modules`, `dist`, `scripts`, markdown, and `package.json`. It then adds two wrapper files the game source does not have:

- `hollow-crown-shell.js` — back button
- `offline.html` — shown if the packaged shell cannot load (`server.errorPath`)

## Build a release AAB and sign it

Create the upload key yourself. This repo must not contain it.

```bash
cd android-wrapper/android
keytool -genkeypair -v \
  -keystore upload.keystore \
  -alias hollowcrown \
  -keyalg RSA -keysize 2048 -validity 10000
cp keystore.properties.example keystore.properties
```

Edit `keystore.properties`. `storeFile` is relative to `android/`. Both `keystore.properties` and `upload.keystore` are gitignored.

From `android-wrapper/`:

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
npm run release -- --web-dir /path/to/the/newer/static/build --version-code 1 --version-name 1.0.0
```

Output:

`android/app/build/outputs/bundle/release/app-release.aab`

`bundleRelease` and `assembleRelease` stop if `android/keystore.properties` is missing. Bump `--version-code` by at least 1 on every Play upload. You can leave `--version-name` as the player-facing version (`1.0.1`, `1.1.0`, and so on).

In Play Console, turn on **Play App Signing** and upload the AAB yourself. Google holds the app signing key. Keep `upload.keystore` somewhere you can back up. Losing it means you cannot ship updates to this application id.

## What the wrapper does

| Piece | Behavior |
| --- | --- |
| App id | `com.hillbillyai.hollowcrown` |
| Name | The Hollow Crown (`android/app/src/main/res/values/strings.xml`) |
| Orientation | Portrait. Change `android:screenOrientation` on the activity if a later build should rotate. |
| Version | `versionCode` 1 and `versionName` 1.0.0 unless you pass flags |
| Icons and splash | Dark placeholders with a simple crown mark. Replace the `mipmap-*` PNGs and `res/drawable/splash_mark.xml` before the store listing. |
| Offline | There is no remote `server.url`. The static folder is inside the app and is served on `https://localhost`. Cleartext traffic is off. `INTERNET` stays because the Android WebView expects it; the wrapper does not call a server. |
| Failed load | `offline.html` is shown if the WebView cannot open the packaged shell. |
| Back button | Closes an open `.modal-back` or `<dialog>` without activating its buttons. A second press within two seconds leaves the app. |

Target SDK is 36 and minimum SDK is 24 (`android/variables.gradle`). Confirm Play’s current target-API rule before you upload.

## Play closed testing

Google requires a **new personal developer account** to run a closed test with **at least 12 testers for 14 continuous days** before that account can ship to production. Recruit the testers before you upload. Send them the Play opt-in link, and ask them to install from that link and open the app at least once. Testers who are only listed, or who install and never launch, do not count. The 14 days start when the 12th qualifying tester opts in, and the test has to stay open the whole time.

Use an internal testing track first and install the release AAB on your own phone. Move to closed testing once that install looks right.

### Store listing

Fill these in Play Console. The text below is a draft you can edit.

- App name: The Hollow Crown
- Short description: A dark-fantasy RPG of ash-choked roads, painted battles, and a throne that remembers.
- Full description: A mobile install of the browser game. Chapter 1 of this build is the playable part. Saves stay on the device. English and Spanish. No account and no ads.
- Category: Game → Role playing
- Tags: Single player, offline, RPG
- Contact email: the email on the Play developer account
- Privacy policy URL: the public `privacy.html` from the web build, for example `https://hillbillyai.com/games/hollow-crown/privacy.html`, once that page is on the site you want testers to read
- Phone screenshots: at least two, at Play’s current size. Take them from the build you actually upload.
- Feature graphic: 1024×500. Not in this repo.
- High-res icon: 512×512. The in-repo launcher is a placeholder. Replace it before review.
- Release notes: say this is a closed playtest and that later regions may still be thin, if that is still true of the folder you packaged.

### Content rating

Complete the IARC questionnaire from the build you upload. For this game, as it works today, the honest answers are:

- Fantasy or light violence against fictional characters. No sexual content, no real-money gambling, no user-to-user interaction, and no unrestricted web browser.
- No ability for players to publish content to other players.
- The app is not a news, dating, or social product.

Download the rating certificate and apply it to the app. Do not ship to the closed track without a rating.

### Data safety

The wrapper adds no analytics, ads, accounts, or advertising id. The game saves on the device (the browser game’s `localStorage`).

In the Data safety form, for this no-tracking package:

- Data is not collected
- Data is not shared
- No data is sent off the device
- Users cannot create an account in the wrapper
- The app does not use advertising ID
- Location is not requested

If a later web build adds a server, payments, or crash reporting, stop and update the form before uploading that build. The old snapshot still contains an optional Court Ledger screen. Do not configure payment links in a Play build, and say “no financial features” only if the folder you packaged has none.

The `INTERNET` permission is not data collection. Do not add a tracking SDK to explain it.

### Closed-test track

1. Create the app with package name `com.hillbillyai.hollowcrown`.
2. Opt in to Play App Signing.
3. Upload the signed AAB to internal testing and install it yourself.
4. Open closed testing, add at least 12 testers, and send the opt-in URL.
5. Leave the track running for 14 days after Play counts 12 testers who joined and stayed opted in.
6. Apply for production only after Play says the closed-test requirement is met.

Each replacement AAB needs a higher `versionCode`. Testers get it from the same opt-in link.

## What this project does not do

- It does not create, store, or upload a signing key.
- It does not submit the store listing.
- It does not modify the game’s story, art, or rules.
- It is not an iOS project. A home-screen web install is separate, and an App Store build needs a Mac and an Apple Developer account.
