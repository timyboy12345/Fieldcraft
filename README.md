# Fieldcraft

Fieldcraft is a tabletop terrain maker built with Next.js. Terrain generation runs in the browser. Maps can be saved on this device, or signed-in users can store map records and images in Supabase.

## Accounts and maps

Sign in at `/login` or create an account at `/signup`. After authentication, `/dashboard` shows the maps saved to your account. Open an individual map from the dashboard at `/maps/<map-id>`, or create and save a new map at `/create` (the terrain studio is also available at `/studio`). The studio and map pages require a signed-in Supabase account. Supabase configuration and connection errors are shown before authentication is available.

## Run locally

Install dependencies and start the Next.js development server:

```sh
npm install
npm run dev
```

Open the local URL printed by Next.js. After signing in, describe a terrain, optionally upload an image to guide the layout, then select **Generate terrain**. The procedural generator supports woodland, desert, alpine, swamp, volcanic, coast, and stone/dungeon styles. **Export PNG** downloads a full-resolution image.

## Supabase database, image storage, and authentication

To enable account sign-in and private cloud saves:

1. Create a Supabase project and run [`supabase/setup.sql`](supabase/setup.sql) in its SQL Editor.
2. In Project Settings → API Keys, copy the **Project URL** and **publishable key** into Vercel as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Enable Email authentication in Supabase Auth settings and add your Vercel deployment's `/dashboard` URL (for example, `https://your-app.vercel.app/dashboard`) to its allowed redirect URLs.
4. Sign in at `/login` or create an account at `/signup`; authenticated saves upload each map image to private Supabase Storage and its record to the `terrain_maps` database table. The dashboard lists account maps and opens them through private, signed image URLs. The app also keeps a local copy on the current device.

The app reads the two `NEXT_PUBLIC_` settings during server rendering and provides them to the browser Supabase client using the active deployment's runtime configuration. `@supabase/ssr` manages the auth session in cookies for both the browser and server clients. The workspace layout verifies the user once for the route group; Next.js Proxy refreshes auth tokens and writes updated cookies. Database and storage requests use the publishable key and Row Level Security, so no Supabase secret key is needed. Set both values in Vercel for the appropriate deployment environment or in `.env.local` for development. The app displays an actionable setup error for missing or malformed values.

The Next.js App Router groups login and account creation under `app/(auth)` and authenticated dashboard, map, and studio routes under `app/(workspace)`.

## Deploy to Vercel

Import the repository into Vercel, configure all three Supabase environment variables for the deployment environments, and deploy. The server-side environment check requires the Next.js runtime, so the app is deployed as a Next.js application rather than a static export.

## Project with HDMI

Connect the laptop to the projector, set it as a display in the operating system, and move the browser window to that display. Select **Project** to show the map full-screen; press **Esc** to return.

The map generator is procedural and local, not a general-purpose AI image-generation service. Your text selects terrain families and influences each generated variation; an optional uploaded image is layered over the generated terrain as a visual reference.
