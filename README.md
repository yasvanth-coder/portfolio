# B.Yasvanth — Portfolio & World Log

Static personal portfolio website for [yasvanth-coder/portfolio](https://github.com/yasvanth-coder/portfolio) and GitHub Pages (no build step or framework required).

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

## Deploy to GitHub Pages

1. Keep the website files and `assets` folder in the repository root.
2. In GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch (`main` / root)**.
3. Keep the existing `CNAME` file for your custom domain. Only replace it with a copy of `CNAME.example` if you intentionally change domains.
4. In VS Code, commit your changes and use **Sync Changes** to push them to GitHub.

## Local Preview

```powershell
python -m http.server 4173 --bind 127.0.0.1 --directory B:\loan\code
```

Then open `http://127.0.0.1:4173/index.html`.
