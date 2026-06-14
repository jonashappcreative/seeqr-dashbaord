# SEEQR — Public Dashboards

Five **completely different** dashboard concepts for showing the SEEQR QR-scan
campaign publicly — either on **dashboard.seeqr.de** or embedded on the
**seeqr.de** WordPress homepage.

> 🟡 **Sample data only.** We have not started gathering real scans yet, so all
> five pages run on a deterministic, DSGVO-conform sample dataset
> (`data/sample-data.js`). Swapping to live data is a one-line change per page —
> see [Going live](#going-live).

Built by Global Shapers Hamburg (World Economic Forum). Visual identity sourced
from seeqr.de: neon lime `#CCFF00` on near-black, `Prompt` + `JetBrains Mono`.

---

## The five concepts

| # | Page | Concept | Built for |
|---|------|---------|-----------|
| 01 | [`1-mission-control.html`](1-mission-control.html) | **Mission Control** — full command center: KPIs, 90-day trend, time-of-day, campaign/location ranking, materials donut, per-code table | The internal team & decision-makers |
| 02 | [`2-hamburg-map.html`](2-hamburg-map.html) | **Hamburg Map** — interactive Leaflet map, one circle per Kiez sized by volume, toggle to individual codes | Geographic storytelling |
| 03 | [`3-impact-story.html`](3-impact-story.html) | **Impact Story** — scroll-driven narrative with animated counters, growth curve, privacy pledge. Frames numbers as *impact* | The public, funders, WEF · WordPress embed |
| 04 | [`4-leaderboard.html`](4-leaderboard.html) | **Campaign League** — gamified: podium, league table with momentum, "riser of the week", sticker head-to-head A/B | A/B design decisions, engagement |
| 05 | [`5-live-pulse.html`](5-live-pulse.html) | **Live Pulse** — ambient real-time screen: big live counter, incoming scan feed, hourly heartbeat. Simulated stream in demo | Office screen / event kiosk |

[`index.html`](index.html) is a gallery that links to all five.

All concepts show **aggregated, Kiez-level data only** — no IPs, no cookies, no
per-person tracking — matching seeqr.de's privacy-first stance.

---

## Preview locally

No build step. Either open `index.html` directly, or serve the folder (needed so
relative `data/` paths and the live `data.php` resolve cleanly):

```bash
# Python (built in on macOS)
python3 -m http.server 8000

# …or PHP, if installed
php -S localhost:8000
```

Then open <http://localhost:8000>. (Chart.js, Leaflet and the map tiles load from
CDNs, so an internet connection is needed for those three.)

---

## Project structure

```
seeqr-dashboards/
├── index.html              # gallery / concept picker
├── 1-mission-control.html  # ┐
├── 2-hamburg-map.html      # │
├── 3-impact-story.html     # ├─ the 5 dashboards (static HTML/JS)
├── 4-leaderboard.html      # │
├── 5-live-pulse.html       # ┘
├── assets/
│   ├── brand.css           # shared design system (lime + brutalist dark)
│   └── seeqr.js            # shared formatting helpers (window.SEEQR)
├── data/
│   └── sample-data.js      # seeded sample dataset → window.SEEQR_DATA
├── data.example.php        # TEMPLATE: live MySQL endpoint, same shape
└── README.md
```

Each page loads, in order: `assets/brand.css`, any CDN lib, `assets/seeqr.js`,
then the **data file**. Only the data file changes when going live.

---

## Going live

The sample file exposes one global, `window.SEEQR_DATA`, whose shape mirrors the
real SQL (`qr_scans` + `qr_stickers` + the `v_scans_by_sticker` view from
`qr.seeqr.de/schema.sql`):

```js
window.SEEQR_DATA = {
  meta, kpis,                       // headline numbers
  daily[], hourly[], weekday[],     // time series
  campaigns[], locations[], materials[],  // utm_campaign / utm_content / utm_source
  stickers[],                       // per utm_term (from qr_stickers + view)
  feed[],                           // newest scans, aggregate fields only
}
```

To switch every dashboard to real data:

1. Copy [`data.example.php`](data.example.php) → `dashboard.seeqr.de/data.php`
   (it reuses the existing `config.php` DB credentials).
2. In each HTML file change one line:
   ```diff
   - <script src="data/sample-data.js"></script>
   + <script src="data.php"></script>
   ```
3. Done — nothing else changes. `data.php` emits the identical object straight
   from MySQL and **never** exposes `ip_hash` or `user_agent`.

> The map and per-sticker coords read `qr_stickers.location_lat/lng`. Fill those
> in (the link generator can capture them) for accurate pins; otherwise the map
> falls back to Kiez centers.

---

## Deploy options

- **dashboard.seeqr.de** — drop the folder on the Apache host. To make it public,
  remove the Basic-Auth block from `.htaccess` for these pages (the public
  dashboards are designed to be seen).
- **WordPress homepage** — embed any page in an iframe:
  ```html
  <iframe src="https://dashboard.seeqr.de/3-impact-story.html"
          style="width:100%;height:1400px;border:0" loading="lazy"></iframe>
  ```
  (Impact Story and Live Pulse work best as embeds.)
- **GitHub Pages / Netlify** — static, so it just works. Repo settings → Pages →
  deploy from `main`.

---

## Notes

- Sample numbers are **deterministic** (seeded PRNG) so they stay stable across
  reloads, but are generated relative to *today* so the charts always look fresh.
- Want to tune the sample data (campaigns, Kieze, volume)? Edit the dimension
  arrays at the top of `data/sample-data.js`.

*Global Shapers Hamburg · seeqr.de · privacy framework: DSGVO*
