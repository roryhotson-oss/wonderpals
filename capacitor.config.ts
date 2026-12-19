/**
 * Capacitor config for wrapping WonderPals as a native Android/iOS app (APK).
 *
 * This app is a full-stack Next.js + PostgreSQL app, so the recommended
 * production path is:
 *   1. Deploy the Next.js app + database (e.g. Vercel/Render + Neon/Supabase).
 *   2. Point Capacitor at the deployed URL (server.url below), OR
 *   3. Use a Trusted Web Activity (Bubblewrap) from the deployed URL.
 *
 * Uncomment `server.url` after deploying, then run:
 *   npm i -D @capacitor/cli @capacitor/core @capacitor/android
 *   npx cap add android && npx cap sync && npx cap open android
 *   (build the signed APK/AAB from Android Studio)
 */
const config = {
  appId: "ai.wonderpals.app",
  appName: "WonderPals",
  webDir: ".next",
  // server: { url: "https://your-deployed-app.example.com", cleartext: false },
};

export default config;
