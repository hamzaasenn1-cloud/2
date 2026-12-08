# SCENT / SIGNAL — a breathing scent pavilion

First-person architectural walkthrough at **1:70** for the *Scent Lab* brief.
One public HTTPS link opens on a desktop computer and in **Meta Quest 3 Browser**. It needs no backend, no build and no server installation.

A utopian distillery pavilion on the Datça terraces. Eight aromatic plants grow in beds around a copper still: thyme, sage, rosemary, lavender, oregano, myrtle, laurel and pine. You harvest up to 3 oils, compose a blend (5-axis scent radar) and diffuse it. The plume becomes visible particles carried by sun and wind (meltem). Fabric petals breathe, and a "virtual nose" turns the scent around you into synesthetic sound. The recipe can be exported as JSON.

## Publish on GitHub Pages
1. Create a new public repository and upload **everything in this folder**: `index.html`, `.nojekyll`, `css/`, `js/`.
2. Go to **Settings → Pages → Source: Deploy from a branch → main / (root) → Save**.
3. After about 1 minute the link is `https://<username>.github.io/<repo>/`.

## Desktop
- **Start with webcam hands** uses MediaPipe hand tracking. A pinch is a click, an open palm walks, a fist switches Model ⇄ Walk. **Start with mouse** is the alternative.
- `M` switches Model 1:70 ⇄ Walk 1:1 · `WASD` / arrow keys walk · drag the mouse to look · `V` voice (hold) · `H` help · `F` fullscreen
- Keys 1–8 harvest a plant · J diffuses · U undoes · R resets · K changes the sun · L changes the wind · P shows the scent map

## Meta Quest 3
Open the same link in Quest Browser and press **Enter VR**. WebXR hand tracking starts with the immersive session.
- Pinch to select · turn your palm up for the wrist menu · poke buttons and keys with your index finger · controller sticks also work.

## Files
`index.html` (intro + HUD) · `js/main.js` (this project) · `js/core/` (shared engine: XR, webcam hands, panels, sound) · `css/core.css`.
three.js r170 and MediaPipe Tasks Vision are loaded from the jsDelivr CDN.

## Troubleshooting
- Old version on screen → hard refresh with **Ctrl+Shift+R**.
- Camera or mic does not start → the page must be opened over **https** (GitHub Pages does this) and the permission must be allowed.
- No Enter VR button → use Quest Browser over https. A desktop browser without a headset shows mouse/webcam mode only.
