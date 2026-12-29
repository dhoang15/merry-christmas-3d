# Merry Christmas 3D

**An interactive, personalized holiday greeting experience built with WebGL.**

Merry Christmas 3D combines animated particle scenes, optional camera-based hand controls and a greeting-card creator. A recipient opens a personalized link or scans a QR card to see the message, photos and 3D experience in the browser. The core application is static; an optional serverless image-upload endpoint helps keep photo-sharing links smaller.

[Open the 3D experience](https://dhoang15.github.io/merry-christmas-3d/) · [Create a greeting card](https://dhoang15.github.io/merry-christmas-3d/create.html) · [GitHub Pages deployment](https://github.com/dhoang15/merry-christmas-3d/actions)

## Features

| Area | Implementation |
| --- | --- |
| 3D experience | Particle-based Christmas tree, meteor transition, greeting card, starburst, 3D text and heart with halo; automatic or manual scene transitions |
| Interaction | Mouse/touch zoom, optional camera gestures and photo zoom |
| Personalization | Custom headings, wishes, background audio selection, optional four-digit PIN gate and up to eight uploaded photos |
| Shareable cards | URL-fragment encoding, copy/preview links, and downloadable bouquet or letter QR cards as PNG |
| Optional image hosting | Browser-side image resizing, Cloudflare Worker proxy, ImgBB URL response and a local-image fallback |

The interface is in Vietnamese. Camera and image-hosting functionality are optional.

## Technology

- **Frontend:** HTML, CSS, vanilla JavaScript (ES modules).
- **Rendering:** Three.js 0.160.0, WebGL and GLSL shaders.
- **Hand tracking:** MediaPipe Tasks Vision 0.10.14, with browser-side landmark processing, temporal smoothing and gesture debouncing.
- **Sharing:** Canvas API, QRCode Generator 1.4.4, UTF-8/base64url encoding and browser CompressionStream where supported.
- **Optional integration:** Cloudflare Workers, ImgBB, CORS origin checks and per-IP rate limiting.
- **Development:** Node.js static file server and built-in Node test runner. No npm runtime dependencies or frontend compilation step.

## Architecture

```mermaid
flowchart LR
    A[Card creator] --> B[Share payload encoder]
    B --> C[URL fragment and QR card]
    C --> D[Recipient's browser]
    D --> E[Three.js scene renderer]
    F[Camera - optional] --> G[MediaPipe hand tracker]
    G --> E
    A -. optional image uploads .-> H[Cloudflare Worker]
    H --> I[ImgBB]
    I --> H
    H --> B
```

The greeting payload travels in the link rather than a project database. The optional Worker accepts image uploads; it does not generate the 3D scenes or store greeting messages. If the image-host integration is not configured or an upload fails, the full link can embed compressed image data instead.

## Quick start

**Requirements:** Node.js with npm (worker tests verified on Node.js 24), Git and a modern WebGL-capable browser. Internet access is required for CDN-hosted libraries and the optional MediaPipe model.

```bash
git clone https://github.com/dhoang15/merry-christmas-3d.git
cd merry-christmas-3d
npm start
```

| URL | Purpose |
| --- | --- |
| `http://localhost:3000/` | Interactive 3D experience |
| `http://localhost:3000/create.html` | Card creator, link preview and QR export |

The development server uses port 3000 by default. If it is busy, override the port in the terminal:

```powershell
$env:PORT=3107
npm start
```

For macOS or Linux: `PORT=3107 npm start`. This server is for local development; use a static hosting service for public deployment.

### Interaction and sharing

- Select **Tự chọn / Auto** to switch between manual and automatic scene transitions. Click or tap the scene to advance manually; scroll or pinch to zoom.
- Enable the camera button only if hand gestures are desired. Fist selects the tree, thumbs-up selects the meteor, open palm selects the starburst, two fingers select 3D text, and pinch selects the heart.
- In the creator, enter the message and photo choices, select audio preferences, and choose **TẠO LINK**. Copy or preview the resulting link; select **Tạo QR** to export a bouquet (900 × 990 px) or letter (900 × 1070 px) PNG.
- The creator accepts up to eight local photos and HTTPS image URLs. Local images are resized in the browser, with share images capped at 1280 px on the longer edge.
- Links exceeding 1,600 characters use a lighter QR payload that may omit locally embedded images; the full link retains them.

## Optional image-upload service

The frontend works without an upload service. To test only the static experience without external photo uploads, clear `imageUploadEndpoint` in [src/config.js](src/config.js) in your local copy. An optional [Cloudflare Worker](worker/index.mjs) can receive encoded image data and return an ImgBB-hosted URL without exposing the provider key in browser code.

**Upload contract:** `POST /upload`, multipart form fields `image` (base64) and optional `name`; successful responses use HTTP 201 with a JSON `url` field containing an HTTPS ImgBB URL. The implementation restricts the permitted origin, validates the encoded payload and upstream URL, limits image data to approximately 4 MB and reports rate-limited requests with HTTP 429. The configured Worker rate limit is 10 requests per minute per IP. These are defensive controls, not a user-authenticated upload service.

To configure the integration in a separate account:

1. Create an ImgBB API key and sign into Cloudflare with Wrangler. The existing configuration expects Wrangler 4.36 or later.
2. Set `ALLOWED_ORIGIN` in [wrangler.toml](wrangler.toml) to the frontend's origin (without a path), and choose an account-appropriate rate-limit namespace ID.
3. Deploy the Worker and store the API key as a Worker secret:

   ```bash
   npx wrangler@latest login
   npx wrangler@latest deploy
   npx wrangler@latest secret put IMGBB_API_KEY
   ```

4. Set `imageUploadEndpoint` in [src/config.js](src/config.js) to the deployed Worker URL ending in `/upload`. Never put the API key in frontend code or commit it to the repository.

See [Cloudflare Workers documentation](https://developers.cloudflare.com/workers/) for deployment and secret configuration.

## Testing and verification

```bash
npm run test:worker
```

[worker/index.test.mjs](worker/index.test.mjs) defines eight mocked tests covering CORS preflight, disallowed origins, successful uploads, invalid image data, rate limiting, missing configuration and upstream failures. These exercise the Worker without sending photos to ImgBB.

For a manual browser check:

1. Open the scene and switch between manual and Auto mode.
2. Generate a card without a PIN, preview the link and export a QR PNG.
3. Repeat with a PIN and verify the intended gate behavior.
4. If camera access is available, enable hand tracking and switch scenes using the gesture guide.

The repository includes no automated browser end-to-end test suite. The Worker tests do not prove live ImgBB availability, device compatibility or 3D rendering performance.

## Repository layout

```text
merry-christmas-3d/
├── index.html                 # Recipient-facing 3D experience
├── create.html                # Greeting and QR creator
├── src/
│   ├── config.js              # Defaults and scene configuration
│   ├── js/
│   │   ├── main.js            # Scene orchestration and controls
│   │   ├── shapes.js          # Particle geometry
│   │   ├── shaders.js         # GLSL materials
│   │   ├── effects.js         # Scene effects
│   │   ├── palettes.js        # Color transitions
│   │   ├── hand-tracker.js    # MediaPipe input
│   │   ├── photos.js          # Photo gallery
│   │   ├── create.js          # Creator flow and QR export
│   │   ├── share-codec.js     # Share payload encoding/decoding
│   │   ├── image-host.js      # Image resizing and optional upload
│   │   ├── qr-bouquet.js      # Bouquet QR canvas
│   │   └── playlist.js        # Audio selection
│   └── styles/                # Main and creator page styles
├── worker/
│   ├── index.mjs              # Optional image upload API
│   └── index.test.mjs         # Mocked Worker tests
├── scripts/dev-server.js      # Node.js development server
├── assets/audio/              # Existing audio assets
├── package.json
├── wrangler.toml
└── vercel.json
```

## Deployment and configuration

The repository uses relative frontend asset URLs and includes both `.nojekyll` for GitHub Pages and a Vercel static-output configuration. GitHub Pages is the published frontend; the optional Worker is deployed separately.

Customize the title, greeting, palette, default audio and automatic scene timings in [src/config.js](src/config.js). For custom audio, the app supports direct audio URLs; a recognized YouTube video URL opens the video in a separate tab instead of embedding a player.

## Privacy, limitations and asset credits

- The optional four-digit PIN is a presentation-level gate, **not authentication or encryption**. Anyone with the share URL can decode its payload. Do not share confidential information.
- Hosted images are accessible to people with the image URL. Only upload photos you have permission to share.
- Camera input needs a secure context (HTTPS or localhost), device permissions and a compatible browser. Playback may need a user gesture because of browser autoplay policies.
- CDN availability, device capabilities and URL-length limits can affect the experience.
- The original repository documentation credits the recordings of “Jingle Bells,” “We Wish You a Merry Christmas,” “Silent Night” and “Deck the Halls” to Kevin MacLeod under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The separate “Last Christmas” asset has no verified redistribution permission documented here. Third-party media retain their respective rights; use only audio you are authorized to redistribute.
- The package metadata declares MIT for the project; it is not a blanket license for included third-party media.

Maintained by [dhoang15](https://github.com/dhoang15). Please use [GitHub Issues](https://github.com/dhoang15/merry-christmas-3d/issues) for reproducible bug reports.
