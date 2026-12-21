# wwilson.yoga

One-page website for wwilson.yoga, served with GitHub Pages:
https://zack-oo-code.github.io/wwilson.yoga/

Plain HTML, CSS and JavaScript. No build step: edit a file, commit it, and Pages republishes in a minute or two.

## Files

```
index.html                         Page content, links and share-preview tags
styles.css                         All styling (base styles first, then desktop-only, then mobile)
script.js                          Mobile menu, scroll animations, FAQ open/close, back-to-top, footer year
assets/hero-yoga-class.jpg         Top photo (1350×1800)
assets/about-me.jpg                About me photo
assets/docklands-yoga-studio.jpg   "Begin here" photo
assets/og-image.jpg                Picture shown when the link is shared (1200×630)
assets/logo.png                    Logo mark in the header
assets/favicon-32.png              Browser tab icon
assets/apple-touch-icon.png        Icon when saved to an iPhone home screen
```

## Adding or replacing photos

1. **Remove location data first.** Photos straight from a phone carry the GPS position where they were taken, and anyone can read it from a public website. On iPhone, tap Share → Options → turn off Location before saving or sending the photo, or export it through a tool that strips metadata.
2. Keep photos small: about 1500–2000 px on the long side, saved as JPEG at quality 70–80. Aim for under 700 KB each.
3. If you rename a file, update its path in `index.html` (or in `styles.css` for the top photo).

## Making changes show up straight away

`index.html` loads `styles.css?v=…` and `script.js?v=…`. After editing either file, change that version in `index.html` so returning visitors don't get the old cached version.

## Animations

- As you scroll, headings rise word by word, photos unfold from the bottom, divider lines draw in from the left, and everything else fades up. Items that arrive together come in one after another.
- The list of what animates is kept in two places that must match: the "Hidden until revealed" rules in `styles.css` and `REVEAL` at the top of the scroll-reveal part of `script.js`. To animate something new, add its selector to both.
- Visitors whose device is set to reduce motion see the page without animation.
- If `script.js` ever fails to load, the page shows everything after 2.5 seconds, so it is never left blank.

## Share preview

The `og:` tags in `index.html` control the title, text and picture that appear when the link is pasted into Instagram, WhatsApp or Messages. They use the full site address, so update them if the address changes. Previews are cached by each app; a change can take a while to appear.

## Typography

The page uses Playfair Display, DM Sans and DM Mono from Google Fonts. To use licensed **Ogg** and **PP Mori** files instead:

1. Create a `fonts/` folder at the project root.
2. Add `Ogg-Regular.woff2` and `PPMori-Regular.woff2`.
3. Uncomment the two `@font-face` lines at the top of `styles.css`.

Only commit font files if the licence allows web use.

## Publishing with GitHub Pages

Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save.
