# karibu-bunna-site

Website for Karibu Bunna, Ethiopian coffee house, roastery and Habesha kitchen in Lavington, Nairobi.
Setup, hosting, payments and editing: see **[SETUP.md](SETUP.md)**.

## Commands

| Command | What it does |
|---|---|
| `npm install` | Install dependencies (Node.js 22+) |
| `npm run dev` | Local preview at http://localhost:4321 |
| `npm run build` | Build the site into `dist/` (what gets uploaded) |

## Where things are

| Path | Contents |
|---|---|
| `src/pages/` | Pages: home, menu, shop, checkout, order status, wholesale, teff, policies |
| `src/components/home/` | Home page sections (hero, chapters, reveal, lots, kitchen, reel, teff, gather, supply) |
| `src/content/menu/`, `src/content/coffee/` | Menu items and coffees, one file each (edited in Pages CMS) |
| `src/data/settings.json` | Shop settings: delivery fee, WhatsApp, ordering on/off, preview banner |
| `src/data/teff.ts` | Teff nutrition figures and their sources |
| `src/assets/uploads/` | Photos (Astro turns them into small AVIF/WebP files at build time) |
| `public/media/` | Short muted video loops for the kitchen reel |
| `public/api/` | PHP endpoints on the host: `checkout.php`, `verify.php`, `webhook.php`, `quote.php` |
| `server/karibu-config.sample.php` | Template for the private settings file (lives outside `public_html`) |
| `.pages.yml` | Pages CMS editor configuration |
| `.github/workflows/deploy.yml` | Build and upload to Namecheap on every push to `main` |

## Performance rules of thumb

- Photos go in `src/assets/uploads/` (never `public/`) so they are resized and converted.
- Keep video loops under ~300 KB, muted, 4–6 seconds; they load only when scrolled into view.
- Motion is an extra: phones and reduced-motion users get a still hero.
- Check with https://pagespeed.web.dev after big changes.
