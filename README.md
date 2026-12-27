# B.Yasvanth — Portfolio & World Log

Static personal portfolio website for GitHub Pages and a custom `.me` domain (no build step or framework required).

## Files

- `index.html` — Single-page home page (`B.Yasvanth`, `ABOUT`, links to Blog, GitHub, and LinkedIn)
- `style.css` — Home page styling (monochrome black & white Dark Mode, coastal blue Light Mode)
- `ocean.js` — 4×4 Bayer ordered-dithered pixel ocean, crescent moon/sun, hanging Dragonslayer sword, drop & sink transition, and Brand of Sacrifice zoom-in reveal
- `whale3d.js` — Interactive 3D Bayer-dithered glowing humpback whale and water-spout `0.5s` whiteout transition (Dark → Light)
- `blog.html` — Dark monochrome blog & timeline page (`#AlgOlympia`, `7 August 2026`)
- `blog.css` — Pure black & white styling for the blog and timeline page
- `globe.js` — Interactive 3D Bayer-dithered monochrome Earth globe with red target regions (`Finland`, `Japan`, `Australia`, `New Zealand`, `California`) and gold `Chandigarh` pin
- `script.js` — Shared live India (IST) clock, theme toggle hooks, and photo zoom lightbox
- `assets/algolympia.jpg` — Un-mirrored `#AlgOlympia` hackathon team photo (`FractureLens`)
- `assets/avatar.png` — Browser tab favicon
- `CNAME.example` — Template for your `.me` custom domain

## Deploy to GitHub Pages (with a `.me` domain)

1. Rename `CNAME.example` to `CNAME` (no extension) and replace `yourdomain.me` with your exact `.me` domain.
2. Upload/push all files from this folder (except `manga.css`, which is an unused leftover from an earlier draft) to your `yasvanth-coder.github.io` repository.
3. In GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch (`main` / root)**.
4. Set your `.me` DNS records to point to GitHub Pages and enable **Enforce HTTPS**.

## Local Preview

```powershell
python -m http.server 4173 --bind 127.0.0.1 --directory B:\loan\code
```

Then open `http://127.0.0.1:4173/index.html`.
