# A Little Wish for You — 2027

    index.html   page structure and envelope artwork
    style.css    colours, ribbon, flap and card animations
    script.js    opening sequence, zoom and pan, "Open again"
    card.png     your card (the original file, unchanged)

No build step and no packages. Fonts load from Google Fonts.

## The card image
It is already in place as `card.png`, next to `index.html`. To swap it, replace that
file and keep the name. For a different shape than 1080 x 1350, update `width` and
`height` on `<img id="card">` in `index.html`.

## Try it on your computer
Double-click `index.html`.

## Deploy with GitHub Pages
1. On github.com, create a new **public** repository, e.g. `little-wish-2027`.
2. Choose **Add file > Upload files**, drag in the files from this folder
   (the files themselves, not the folder), and commit.
3. Open **Settings > Pages**. Under "Build and deployment" choose
   **Deploy from a branch**, then `main` and `/ (root)`. Save.
4. After a minute or two the link is
   `https://YOUR-USERNAME.github.io/little-wish-2027/`

## Or deploy with Vercel
1. Do steps 1 and 2 above.
2. On vercel.com choose **Add New > Project** and import the repository.
3. Framework preset **Other**, leave build settings empty, then **Deploy**.

## Privacy
Anyone with the link can read the card, and a public GitHub repository also shows
the files to anyone who finds it.

## Before sending
Open the link on your own phone once: open, zoom, "Open again".
