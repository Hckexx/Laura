Put your Android build here and name it exactly:

    LauraTV.apk

After you deploy, the Download buttons on the About page serve this file (/downloads/LauraTV.apk).
Set VITE_APK_VERSION in Vercel (for example 1.15.0) so the page can show the version.
Vercel's static file limit is about 100 MB per file. If your APK is bigger, host it on a GitHub Release and set VITE_APK_URL instead.
