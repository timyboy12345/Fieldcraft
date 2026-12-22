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
2. In Project Settings → API, copy the **Project URL** and **publishable (anon) key** into your Vercel build environment as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Enable Email authentication in Supabase Auth settings and add your Vercel deployment's `/studio` URL (for example, `https://your-app.vercel.app/studio`) to its allowed redirect URLs.
4. Sign in or create an account from the home page; authenticated saves upload each map image to private Supabase Storage and its record to the `terrain_maps` database table. The app also keeps a local copy on the current device.

These `NEXT_PUBLIC_` values are included in the browser bundle at build time, so add them to Vercel before building or set them in a local `.env.local` file for development. Only the public publishable/anon key belongs in browser code. **Never use a service-role key in a `NEXT_PUBLIC_` variable or any client-side file.** Keep Row Level Security enabled and use the supplied policies. The sign-in page verifies the configured Supabase Auth endpoint and displays an actionable error if the URL, key, or connection is invalid. The studio checks the active Supabase session before rendering.

## Project with HDMI

Connect the laptop to the projector, set it as a display in the operating system, and move the browser window to that display. Select **Project** to show the map full-screen; press **Esc** to return.

The map generator is procedural and local, not a general-purpose AI image-generation service. Your text selects terrain families and influences each generated variation; an optional uploaded image is layered over the generated terrain as a visual reference.
