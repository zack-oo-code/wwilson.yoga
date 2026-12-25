# wwilson.yoga

One-page website for wwilson.yoga, served with GitHub Pages:
https://zack-oo-code.github.io/wwilson.yoga/

Plain HTML, CSS and JavaScript. No build step: edit a file, commit it, and Pages republishes in a minute or two.

## Files

```
index.html                         Page content, links and share-preview tags
styles.css                         All styling (base styles first, then desktop-only, then mobile)
script.js                          Menu, scroll animations, flip cards, price switch and class cards, FAQ open/close, footer year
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
4. The top photo and the studio photo also have smaller copies for phones (`hero-yoga-class-640.jpg`, `hero-yoga-class-1000.jpg`, `docklands-yoga-studio-640.jpg`), listed in each photo's `srcset` in `index.html`. If you replace one of those photos, make new smaller copies at the same widths too, or remove its `srcset` and `sizes`.

## Making changes show up straight away

`index.html` loads `styles.css?v=…` and `script.js?v=…`. After editing either file, change that version in `index.html` so returning visitors don't get the old cached version.

## Brand

- Colours live at the top of `styles.css`: red `#8d1e16`, light grey `#d7d6d4`, white `#ffffff`, olive `#404222`.
- Headings use Ogg, everything else PP Mori (see Typography below for the stand-ins).

## Changing prices

Prices appear in three places; change all three together:

1. The two switch buttons in `index.html` (`$40` / `$25` inside the "Ways to practice" section).
2. The text inside each `<span class="class-price">` in `index.html` (what shows before anyone taps the switch).
3. `PRICES` near the "Ways to practice" part of `script.js` (what the switch writes onto the cards and the booking summary).

## Animations

- As you scroll, headings rise word by word, photos unfold from the bottom, and everything else fades up. Items that arrive together come in one after another.
- "New to yoga?" cards turn over when tapped; the class cards highlight when tapped and update the booking button.
- The hero card rises in on load and the hero photo slowly breathes (zooms in and out). The three photos drift a little slower than the page as you scroll.
- The "New to yoga?" cards each peek once when they come into view, so it's clear they turn over.
- In the price switch the olive highlight slides between the two options, and the card prices count from one price to the other.
- The chosen class card lifts slightly.
- These extras are in the "Extra motion" block of `styles.css` and near the end of `script.js`.
- **Opening:** on a visitor's first page view, the logo is painted in stroke by stroke and the page fades in (about 1.5 seconds; a tap, key or scroll skips it). It shows once per visit; a new tab shows it again, and adding `?intro` to the address forces it. The brush paths are in the `.intro` block at the top of `index.html`; timings are under "Opening, breathing and ink" in `styles.css`.
- **One breathing rhythm:** the hero photo and the "Let's meet" button in "Begin here" breathe together, 4 seconds in and 6 seconds out ("One breathing rhythm" at the end of `script.js`).
- **Ink underline:** a hand-drawn red line is drawn under "here." in "Begin here" once the heading has come in.
- **Booking buttons** ("Let's meet", "Book a class"): on hover, olive ink spreads from the pointer, the letters roll up in a wave and the arrow flies out and back; a tap sends a soft ripple from the finger. "Book a class" rolls to the chosen class name and a band of light passes over it. `script.js` builds the buttons' inner parts from their text, so to change a button's words just edit its text in `index.html`.
- The list of what animates is kept in two places that must match: the first rules under "Scroll reveals" in `styles.css` and `REVEAL` at the top of the scroll-reveal part of `script.js`. To animate something new, add its selector to both.
- Visitors whose device is set to reduce motion see the page without animation.
- If `script.js` ever fails to load, the page shows everything after 2.5 seconds, so it is never left blank.

## Screen sizes

The page is checked from 320 px phones up to 2560 px monitors, including phones turned sideways, unfolded folding phones and iPads:

- Phones: one column, title slide fills the first screen; sideways, the title slide goes side by side so it fits.
- 700–899 px (tablets, unfolded phones): the "New to yoga?" cards and the ritual steps sit side by side.
- 900 px and up: the desktop layout; content stops widening at 1240 px (1440 px on screens 1800 px and wider).
- Every button and link is at least 44 px tall to tap, text is at least 14 px, and paragraphs stop at about 75 characters a line.
- The title is sized from the width of its own column so each line fills it; if the licensed Ogg font runs wider than the stand-in, lower `12.4cqi` in the title slide rules of `styles.css`.

## Share preview

The `og:` tags in `index.html` control the title, text and picture that appear when the link is pasted into Instagram, WhatsApp or Messages. They use the full site address, so update them if the address changes. Previews are cached by each app; a change can take a while to appear.

## Typography

Until the brand fonts are added, the page shows Playfair Display (for Ogg) and DM Sans (for PP Mori) from Google Fonts. To use licensed **Ogg** and **PP Mori** files instead:

1. Create a `fonts/` folder at the project root.
2. Add `Ogg-Regular.woff2` and `PPMori-Regular.woff2`.
3. Uncomment the `@font-face` lines at the top of `styles.css`.

Only commit font files if the licence allows web use.

## Publishing with GitHub Pages

Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save.
