# Duka Express

Marketplace app: one web app (`www/`) that runs in the browser (GitHub Pages) and as an Android app (Capacitor APK), with Firebase Authentication and Realtime Database.

## What the pipelines do
**CI** (`.github/workflows/ci.yml`): syntax check, browser tests in local mode and in Firebase mode (against a mock), uploads the web app as an artifact, deploys to GitHub Pages from `main`.
**Build Android APK** (`.github/workflows/android.yml`): builds `app-debug.apk` and uploads it as the artifact `duka-express-apk`.

## One-time setup
1. **Firebase console > Authentication > Sign-in method:** enable *Email/Password* (only this one is used). Under *Settings > Authorized domains* add `<your-github-username>.github.io`.
2. **Realtime Database:** create it, then open its URL in the console. If it is not `https://dukaexpress-1f42f-default-rtdb.firebaseio.com`, put the exact URL in `www/firebase-config.js` (`databaseURL`).
3. **Rules:** paste `database.rules.json` into *Realtime Database > Rules* and publish (or run `firebase deploy --only database`).
4. **Admin account:** in the app, sign up with your admin email. In Firebase console > Authentication, copy that user's UID. In Realtime Database add `admins/<that UID>: true`. Logging in with that account now opens the admin area only.
5. **GitHub:** push this folder to a repository. Add secrets `ADMIN_EMAIL` and `ADMIN_PASSWORD` (Settings > Secrets and variables > Actions) so the admin tests run. Settings > Pages > Source: *GitHub Actions*.
6. **Android:** Actions > *Build Android APK* > Run workflow. Download the artifact `duka-express-apk`, unzip, copy `app-debug.apk` to the phone and install it (allow "install unknown apps").

## Security notes
- The Firebase web config is public by design. Protect the project with the rules, and restrict the API key in Google Cloud Console.
- Users cannot give themselves a plan: a plan request is saved as *pending*; the admin confirms the Mobile Money payment in Admin > Revenue. Auto-publish after the review time is enforced by the database rules using server time.
- Ads are readable by everyone (including ones in review). Photos are stored (shrunk) inside the database; move them to Firebase Storage when traffic grows.

## Not done yet
- Orders, chats, notifications and the cart still live only on the device. Next: sync them under `orders/`, `chats/`, `notifications/`.
- The debug APK is for testing. A Play Store release needs a signing key.
- Mobile Money payments are not connected; the admin confirms them by hand.
- The database rules were written but not run against a live Firebase project or the emulator here. Test them in the Rules Playground first.
