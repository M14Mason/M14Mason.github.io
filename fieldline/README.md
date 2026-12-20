# Fieldline: land and wildlife PWA

Live parcel lines with GPS boundary alerts, nearby wildlife, a sound library, and offline photo ID for plants and animals. Built for Marin County (Novato). San Diego County parcels also work.

## Put it on your phone (GitHub Pages, free)

GPS, offline mode and installing all need HTTPS, so host it on GitHub Pages.

1. On github.com create a new **public** repo, e.g. `fieldline`.
2. Upload everything in this folder (keep the folder structure: `css/`, `js/`, `icons/`, `sounds/`, `index.html`, `sw.js`, `manifest.json`).
3. Go to repo **Settings > Pages**, set Source to `main` branch, folder `/ (root)`, and save.
4. After about a minute, open `https://YOUR-USERNAME.github.io/fieldline/` in **Safari** on your iPhone.
5. Tap **Share > Add to Home Screen**. Open it from the home screen icon.
6. Allow **Location** when asked. Type your address in the Map tab and confirm your parcel.
7. On Wi-Fi: **Tools > Download for offline**, and tick everything, including the AI (about 155 MB).

Your address, home parcel, sightings, photos and recordings stay on your phone only. None of it is in the code or uploaded anywhere.

## Test it on your Mac first

```
cd fieldline
python3 -m http.server 8000
```

Open http://localhost:8000. Localhost counts as secure, so GPS and offline mode work there too.

## What's inside

| File | What it does |
|---|---|
| `js/core.js` | Shared state, settings, geometry math (inside/outside, distance to the line, area), IndexedDB storage |
| `js/map.js` | Map layers, parcel lookup (Marin County GIS, SanGIS/SANDAG), address search, GPS, boundary alerts |
| `js/guide.js` | Built-in list of about 170 Marin species, plus the offline region pack download |
| `js/wild.js` | Live iNaturalist sightings within your radius, safety watch, field guide cards |
| `js/sounds.js` | Bundled sound clips, live recordings, a recorder, and sound-clue filters |
| `js/ai.js` | Offline photo ID: CLIP model running in the browser through transformers.js |
| `js/sky.js` | Sun, moon, solunar periods, weather, wildlife activity estimate, elevation |
| `js/log.js` | Sightings, waypoints, GPS tracks; GeoJSON/GPX/CSV export; KML/GeoJSON/GPX import |
| `js/tools.js` | Compass navigation, corner finder, measuring, drawing a boundary, offline downloads, settings, safety guide |
| `sw.js` | Service worker: offline app, map tiles, photos, sounds |
| `sounds/` | Creative Commons recordings from iNaturalist (credits in `sounds/index.json`) |

## Limits

- Parcel lines come from county assessor maps. They are not a legal survey and can be off by several feet. Phone GPS adds 10 to 30 ft.
- iPhone pauses web apps in the background, so boundary alerts and track recording only run while the app is open on screen.
- The AI is a strong hint, not proof. Never use it to decide whether a plant or mushroom is safe to eat or touch.
- Sound clips are licensed CC BY / CC BY-NC / CC BY-SA. That's fine for personal use. Do not sell the app with them inside.
