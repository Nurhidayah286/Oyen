# Oyen · Cat care in Malaysia

Find vets, pet shops, groomers and boarding near you. Oyen is an AI-assisted portfolio project in the Malaysia Synthetic Society Lab.
<img width="754" height="595" alt="image" src="https://github.com/user-attachments/assets/e1fb3a62-36af-4d23-8bda-8adab02ded33" />

[Open the live demo](https://oyen.srv1348071.hstgr.cloud/)

## Try it
Open the map or choose **Share location** for a one-time fix. Search for a Malaysian town, choose a category and tap a paw. Try asking “Ada klinik haiwan kat sini?” or “Which pet shops are in view?” Search **makan** for food near your shared position or the map centre.

## How it works
React, TypeScript and Leaflet display OpenStreetMap data. Express sends submitted place searches to Nominatim and retrieves listings via Overpass. The map view and approximate search area go to map services. Favourites stay in browser storage. Listings may be incomplete. Confirm cat services and hours directly with the venue.

Every chat question goes to the configured model with recent messages and listings from the map. The demo runs Qwen3 1.7B through Ollama on an existing two-core Hostinger server. I used AI coding assistance to recover a travel prototype, repair location handling, design the cat-care experience and test the flow. The smaller Qwen model on a two-core server answered short prompts in about two seconds warm, but struggled with Malay explanations. The first reply can take longer while the model loads. No synthetic personas were used.

## Run locally
Use Node.js 24, npm and Ollama. Run these from the repository root.

    npm ci
    ollama pull qwen3:4b
    npm run dev

Visit http://127.0.0.1:8000 with Ollama running. Set OLLAMA_MODEL=qwen3:1.7b for a smaller local model. Keep any credentials in an ignored .env. Only AI_PROVIDER=openai explicitly enables the optional paid provider with OPENAI_API_KEY.

## Checks
Run npm run check, npm run build and node smoke.cjs. Set BROWSER_PATH to a Chromium executable outside the default Windows Edge installation. The smoke test uses synthetic browser locations and a local chat double. Use npm start for the production build. Serve behind HTTPS for device location.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Respect [tile](https://operations.osmfoundation.org/policies/tiles/) and [search](https://operations.osmfoundation.org/policies/nominatim/) policies. This is a low-volume demo.
