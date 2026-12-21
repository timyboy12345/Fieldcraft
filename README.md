# Fieldcraft — Tabletop Terrain Studio

A small, offline-first terrain maker for tabletop RPG sessions. It runs in a browser and needs no account, API key, or internet connection after the files have been downloaded.

## Run it

Open `index.html` in a modern desktop browser. Enter a terrain description, optionally sketch rivers, paths, walls, and landmarks, then select **Generate terrain**. The local generator uses your description to choose a terrain style and creates a new illustrated map variation each time.

## Save and project maps

- **Save** stores a map in this browser's local IndexedDB database on this laptop. Use **Saved maps** to load or delete maps. Browser storage belongs to the browser profile, so saved maps are not automatically shared with other browsers or devices.
- **Export PNG** downloads a full-resolution map image.
- Connect the laptop to the projector with HDMI, set the projector as a display in your operating system, and move the browser window to that display. Select **Project** to show the map full-screen; press **Esc** to return.

The app generates procedural maps locally rather than calling a remote image-generation service. The description selects a terrain family (woodland, desert, alpine, swamp, volcanic, coast, or stone/dungeon); the sketch is layered over the generated terrain as drawn.
