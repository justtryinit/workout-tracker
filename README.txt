WORKOUT TRACKER — ANDROID PWA

WHAT'S INCLUDED
- Multiple editable workout routines (includes your three starter kettlebell days).
- Per-set weight and reps/time logging; each-side, both-together, left-only and right-only options.
- Rest timer with start, pause, reset, audible beep and vibration.
- Workout history and a basic progress summary.
- Local phone/browser storage plus JSON backup export and restore.
- Offline app shell after the first successful load.

IMPORTANT TIMER LIMITATION
A browser-based PWA cannot guarantee an alarm if Android fully suspends/closes Chrome or the app. The app requests a screen wake lock during a workout and should be kept open in the foreground for the most reliable beep. Allow notifications and sound/vibration permissions. For guaranteed background alarms when the screen is off, a native Android app is a better fit.

INSTALLATION
This folder must be hosted from a secure HTTPS website for Chrome to install it as a PWA. Opening index.html directly from a file manager will not enable installation or service-worker offline support.

EASIEST PUBLISHING PATH (GitHub Pages)
1. On a computer, sign in to GitHub and create a new public repository named workout-tracker.
2. Upload all files and the icons folder from this package to the repository's main/root folder.
3. In the repository, open Settings > Pages.
4. Under Build and deployment, choose Deploy from a branch, select main and /(root), then Save.
5. Wait for GitHub Pages to publish. It will show a website address ending in github.io.
6. On your Samsung S21, open that address in Google Chrome.
7. Tap Chrome's three-dot menu and choose Install app (or Add to Home screen).
8. Open the installed app. In Settings, enable notifications if desired.

BACKUP
Open Backup in the app and download the JSON file regularly. Store it in Google Drive or another safe location. To restore on a new phone, open the app, go to Backup, and choose the saved JSON file.

DATA PRIVACY
Workout data stays in the browser's local storage on this device unless you export it. Clearing Chrome site data can erase the local copy. Keep backups.
