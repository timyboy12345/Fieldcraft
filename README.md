# Fieldcraft

Fieldcraft is a tabletop terrain maker built with Next.js. Terrain generation runs in the browser. Maps can be saved on this device, or signed-in users can store map records and images in Supabase.

## Sign in and use the studio

The home page is the sign-in and account creation page. Create or sign in with your Supabase email account to open the protected terrain studio at `/studio`. If there is no authenticated session, the studio redirects to sign in. Supabase configuration and connection errors are shown before authentication is available.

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
2. In Project Settings → API Keys, copy the **Project URL**, **publishable key**, and **secret key** into Vercel as `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY`.
3. Enable Email authentication in Supabase Auth settings and add your Vercel deployment's `/studio` URL (for example, `https://your-app.vercel.app/studio`) to its allowed redirect URLs.
4. Sign in or create an account from the home page; authenticated saves upload each map image to private Supabase Storage and its record to the `terrain_maps` database table. The app also keeps a local copy on the current device.

The publishable key is included in the browser bundle at build time. The server checks that the secret key is present and has the expected `sb_secret_` format, but never sends it to the browser or Supabase; authenticated database and storage requests use the publishable key and Row Level Security. Set all three values in Vercel before building or in `.env.local` for development. Keep the secret key server-only and do not give it a `NEXT_PUBLIC_` prefix. The app displays an actionable setup error for missing or malformed values, and verifies the publishable key against Supabase before enabling sign-in.

The Next.js App Router groups the home sign-in page under `app/(auth)` and the protected studio under `app/(workspace)/studio`, keeping account and workspace routes organized as the app grows.

## Deploy to Vercel

Import the repository into Vercel, configure all three Supabase environment variables for the deployment environments, and deploy. The server-side environment check requires the Next.js runtime, so the app is deployed as a Next.js application rather than a static export.

## Project with HDMI

Connect the laptop to the projector, set it as a display in the operating system, and move the browser window to that display. Select **Project** to show the map full-screen; press **Esc** to return.

The map generator is procedural and local, not a general-purpose AI image-generation service. Your text selects terrain families and influences each generated variation; an optional uploaded image is layered over the generated terrain as a visual reference.
