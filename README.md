# RoboSense AI — The Smart Sensor Playground

A privacy-first React playground that connects a browser to local camera, microphone, and device-motion sensors. Pick a mode, activate its sensor, and watch Robo respond to sound or movement in real time.

## Features

- **Sound mode:** Web Audio API RMS amplitude meter and live visualizer.
- **Vision mode:** live camera preview with local frame-difference motion detection.
- **Motion mode:** DeviceMotion acceleration readout with iOS permission support.
- Animated CSS robot with blinking eyes, motion-driven expressions, and activity text.
- Sensor status dashboard, intensity meters, responsive layouts, and graceful permission/hardware errors.
- Supabase email/password sign-in, sign-up, password reset, and Google/GitHub OAuth when configured; guest access remains available.
- Privacy details built into the app. No sensor data is recorded, uploaded, or saved.

Camera and microphone access require a secure context: use `localhost` in development or HTTPS in production. Device motion is available only on supported devices and browsers.

## Requirements

- Node.js 18 or newer
- A current browser
- Camera/microphone hardware for those sensors
- HTTPS or `localhost` for camera and microphone access

## Install and run locally

```bash
npm install
npm run dev
```

For account features, create a Supabase project and copy `.env.example` to `.env.local`:

```powershell
Copy-Item .env.example .env.local
```

Set the project URL and public anon/publishable key in `.env.local`. Never use a Supabase `service_role` or secret key in a `VITE_` variable. Configure local and deployed URLs in **Authentication → URL Configuration**. Enable Google/GitHub under **Authentication → Sign In / Providers** if you want those buttons to work.

Open the localhost URL printed by Vite. You can create an account, sign in, reset a password, or continue as a guest. Without Supabase environment variables, account actions show a setup message while guest access and the sensor playground remain available. Once inside, choose an interaction mode and activate the corresponding sensor. Grant the browser permission prompt when it appears. Motion permission on iOS must be requested by tapping the Motion sensor button.

Create and verify a production build:

```bash
npm run build
npm run preview
```

## Deploy to Vercel

1. Push this project to a GitHub repository.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Keep the framework preset as **Vite**. Use `npm run build` as the build command and `dist` as the output directory.
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel project settings if you want account features. Use the public anon/publishable key, never the service-role secret.
5. Deploy and open the generated HTTPS URL. Sensors and guest mode work without auth configuration.

## Deploy to GitHub Pages

1. Push the project to a GitHub repository.
2. In GitHub, open **Settings → Pages** and select **GitHub Actions** as the build and deployment source.
3. For account features, add repository Actions secrets named `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Use the public anon/publishable key only, never the service-role secret.
4. The included `.github/workflows/deploy.yml` builds the Vite app and publishes `dist` on each push to `main` (or when manually triggered).
5. Add the Pages URL to Supabase **Authentication → URL Configuration** and allow it as a redirect URL. Open the Pages URL shown in the completed deployment workflow.

Vite uses a relative base path, so the build also works when served from a repository subpath.

## Privacy and processing

All sensor processing takes place in the browser. The microphone stream is analyzed as short-lived amplitude samples; camera frames are compared in a small in-memory canvas; motion values are read only while the listener is enabled. No frames, audio, or readings are recorded, persisted, or sent to a server. Turning a sensor off stops its media tracks or removes its event listener. Closing the page also releases active resources.

If you use account sign-in, Supabase receives authentication details (such as your email) and manages the auth session. The “Remember me” option controls whether the browser keeps that session across restarts or only for the current tab. Sensor data is never included in auth requests.
