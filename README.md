# Fieldcraft

Fieldcraft is an offline-first tabletop terrain maker built as a Next.js app and exported as a static site for Firebase Hosting. Terrain generation runs in the browser. Maps are saved in IndexedDB by default; optional Supabase sync lets signed-in users access private maps across devices.

## Run locally

Install dependencies and start the Next.js development server:

```sh
npm install
npm run dev
```

Open the local URL printed by Next.js. Describe a terrain, optionally sketch rivers, paths, walls, and landmarks, then select **Generate terrain**. The procedural generator supports woodland, desert, alpine, swamp, volcanic, coast, and stone/dungeon styles. **Export PNG** downloads a full-resolution image.

## Deploy to Firebase Hosting

The production build uses Next.js static export and writes the deployable site to `out/`. Firebase Hosting serves that directory; no server or Firebase project ID is needed in the repository.

1. Create a Firebase project and install the Firebase CLI (`npm install -g firebase-tools`).
2. Authenticate and select the project:

   ```sh
   firebase login
   firebase use --add
   ```

3. Build and deploy:

   ```sh
   npm run build
   firebase deploy --only hosting
   ```

The Hosting configuration is in `firebase.json`. Rebuild after app changes before deploying.

## Optional Supabase sync

Local generation and browser saves work without Supabase. To enable account sign-in and private cloud saves:

1. Create a Supabase project and run [`supabase/setup.sql`](supabase/setup.sql) in its SQL Editor.
2. In Project Settings → API, copy the **Project URL** and **publishable (anon) key** into `public/supabase-config.js`.
3. Enable Email authentication in Supabase Auth settings. For email confirmation, add your Firebase Hosting URL to the allowed redirect URLs.
4. Rebuild and deploy the app. Sign in and use **Save** to sync maps to private Supabase Storage.

Only the public publishable/anon key belongs in browser code. **Never put a service-role key in `public/supabase-config.js` or any client-side file.** Keep Row Level Security enabled and use the supplied policies. Configured cloud mode loads Supabase JS from esm.sh and requires an internet connection.

## Project with HDMI

Connect the laptop to the projector, set it as a display in the operating system, and move the browser window to that display. Select **Project** to show the map full-screen; press **Esc** to return.

The map generator is procedural and local, not a general-purpose AI image-generation service. Your text selects terrain families and influences each generated variation; the sketch is layered over the generated terrain.
