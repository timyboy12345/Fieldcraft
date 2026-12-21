# Fieldcraft — Tabletop Terrain Studio

Fieldcraft is an offline-first terrain maker for tabletop RPG sessions. Terrain generation runs in the browser. Maps are saved in browser storage by default; optionally connect a Supabase project to sync them between signed-in devices.

## Run locally

Open `index.html` in a modern browser. Enter a terrain description, optionally sketch rivers, paths, walls, and landmarks, then select **Generate terrain**. The procedural generator supports woodland, desert, alpine, swamp, volcanic, coast, and stone/dungeon styles. **Export PNG** downloads a full-resolution image.

Local saves use the browser's IndexedDB. Connect Supabase in `supabase-config.js`, then sign in or create an account in the app to sync saves. Signed-in saves are cached locally as well as uploaded to private Supabase Storage.

## Connect Supabase

1. Create a Supabase project and run [`supabase/setup.sql`](supabase/setup.sql) in its SQL Editor. It creates the private map-image bucket, the public static-site bucket, the map metadata table, and per-user row/storage policies.
2. In Project Settings → API, copy the **Project URL** and the **publishable (anon) key** into `supabase-config.js`.
3. Enable Email authentication in Supabase Auth settings. For email confirmation, add the app's hosted URL to the allowed redirect URLs.
4. Serve the app over HTTP(S), sign in, and use **Save**. Saved images go to the private `fieldcraft-maps` bucket; each account can access only its own maps.

The browser intentionally uses only the public publishable/anon key. **Never put a service-role key in `supabase-config.js` or any browser code.** Keep Row Level Security enabled and use the supplied policies.

Example config values look like `https://your-project-ref.supabase.co` and `sb_publishable_…`. Configured cloud mode loads Supabase JS from esm.sh; it needs an internet connection. Local generation and browser saves continue to work if cloud sync is not configured or unavailable.

## Host the app with Supabase Storage

Supabase is not a Git repository host. Keep Git for source history, and publish the static app files through Supabase Storage:

1. Run the setup SQL above; it creates a public `fieldcraft-site` bucket.
2. Configure `supabase-config.js` with the project URL and publishable key.
3. Upload `index.html`, `styles.css`, `app.js`, `supabase-config.js`, and `favicon.svg` to the root of `fieldcraft-site`. Preserve the filenames and set their normal HTML, CSS, JavaScript, and SVG content types.
4. Open `https://<project-ref>.supabase.co/storage/v1/object/public/fieldcraft-site/index.html`.
5. Add that URL to Supabase Auth's allowed redirect URLs if email confirmation is enabled.

The site bucket is public because browsers need to fetch the app files. Terrain images are stored separately in the private `fieldcraft-maps` bucket. This is static-file hosting, not Git-based deployment or server-side rendering.

## Project with HDMI

Connect the laptop to the projector, set it as a display in the operating system, and move the browser window to that display. Select **Project** to show the map full-screen; press **Esc** to return.

The map generator is procedural and local, not a general-purpose AI image-generation service. Your text selects terrain families and influences each generated variation; the sketch is layered over the generated terrain.
