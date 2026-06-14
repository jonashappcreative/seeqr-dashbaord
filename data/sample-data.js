/* ============================================================
   SEEQR — Sample Data Layer
   ------------------------------------------------------------
   We have not started gathering real scans yet, so every
   dashboard reads from this file. It deterministically
   GENERATES a realistic 90-day scan history (seeded PRNG, so
   numbers are stable across reloads) and aggregates it into the
   exact shape the real SQL queries/views return.

   ▶ GOING LIVE LATER
     Replace this file with an endpoint that prints the same
     `window.SEEQR_DATA = {…}` object from the real database
     (dashboard.seeqr.de/data.php). The mapping from this shape
     to the `qr_scans` / `qr_stickers` schema is documented in
     README.md. The dashboards never need to change.

   Privacy note: everything here is AGGREGATE and city-level
   (Kiez). No IPs, no individual identifiers — safe to show in
   public, matching seeqr.de's DSGVO-first stance.
   ============================================================ */
(function () {
  'use strict';

  // ── Seeded PRNG (mulberry32) → stable, reproducible numbers ──
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = rng(20260614); // fixed seed
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const jitter = (v, amt) => v + (rand() - 0.5) * amt;

  const DAYS = 90;                 // history window
  const TARGET_SCANS = 4380;       // total events to synthesise

  // ── Dimensions ──────────────────────────────────────────────
  // campaign = motive (utm_campaign), with an "audience" that
  // drives time-of-day behaviour, and a launch offset (days ago).
  const CAMPAIGNS = [
    { key: 'free-beer',           label: 'Free Beer',           audience: 'night', launch: 86, color: '#CCFF00' },
    { key: 'deine-ex',            label: 'Deine Ex',            audience: 'night', launch: 78, color: '#ff4d8d' },
    { key: 'hamburger-hafentour', label: 'Hafentour',           audience: 'day',   launch: 64, color: '#3ddbd9' },
    { key: 'cafe-eppendorf',      label: 'Café Eppendorf',      audience: 'day',   launch: 52, color: '#61CE70' },
    { key: 'komm-in-die-gruppe',  label: 'Komm in die Gruppe',  audience: 'mixed', launch: 33, color: '#FFD600' },
    { key: 'hub-visitenkarte',    label: 'Hub Visitenkarte',    audience: 'biz',   launch: 21, color: '#9b8cff' },
    { key: 'safer-scan',          label: 'Safer Scan',          audience: 'mixed', launch: 12, color: '#ff8a3d' },
  ];

  // location = Kiez (utm_content), with real Hamburg coordinates.
  const LOCATIONS = [
    { key: 'st-pauli',     label: 'St. Pauli',      lat: 53.5497, lng: 9.9637, w: 5.0 },
    { key: 'schanze',      label: 'Sternschanze',   lat: 53.5630, lng: 9.9610, w: 4.2 },
    { key: 'altona',       label: 'Altona',         lat: 53.5503, lng: 9.9355, w: 3.0 },
    { key: 'ottensen',     label: 'Ottensen',       lat: 53.5527, lng: 9.9210, w: 2.2 },
    { key: 'eppendorf',    label: 'Eppendorf',      lat: 53.5907, lng: 9.9870, w: 2.6 },
    { key: 'hafen',        label: 'Landungsbrücken',lat: 53.5460, lng: 9.9690, w: 3.4 },
    { key: 'st-georg',     label: 'St. Georg',      lat: 53.5550, lng: 10.0110, w: 2.0 },
    { key: 'innenstadt',   label: 'Innenstadt',     lat: 53.5503, lng: 9.9925, w: 2.4 },
    { key: 'winterhude',   label: 'Winterhude',     lat: 53.5870, lng: 9.9990, w: 1.4 },
    { key: 'hafencity',    label: 'HafenCity',      lat: 53.5413, lng: 10.0010, w: 1.6 },
  ];

  // material = printed artefact (utm_source).
  const MATERIALS = [
    { key: 'sticker',      label: 'Sticker',       w: 6.0 },
    { key: 'flyer',        label: 'Flyer',         w: 1.8 },
    { key: 'poster',       label: 'Poster',        w: 1.4 },
    { key: 'roll-up',      label: 'Roll-Up',       w: 0.5 },
    { key: 'visitenkarte', label: 'Visitenkarte',  w: 0.8 },
  ];

  // ── Individual stickers/units (qr_stickers) ─────────────────
  // Each binds a campaign + location + material, has its own
  // tracking id (utm_term), deploy date and (jittered) coords.
  const lc = (k) => LOCATIONS.find((l) => l.key === k);
  const STICKER_DEFS = [
    ['free-beer', 'st-pauli', 'sticker', 86, 5.5],
    ['free-beer', 'schanze', 'sticker', 84, 4.4],
    ['free-beer', 'altona', 'sticker', 80, 2.6],
    ['deine-ex', 'st-pauli', 'sticker', 78, 4.8],
    ['deine-ex', 'schanze', 'sticker', 76, 3.6],
    ['deine-ex', 'st-georg', 'poster', 70, 1.7],
    ['hamburger-hafentour', 'hafen', 'sticker', 64, 4.2],
    ['hamburger-hafentour', 'hafen', 'flyer', 60, 1.9],
    ['hamburger-hafentour', 'hafen', 'poster', 58, 1.2],
    ['cafe-eppendorf', 'eppendorf', 'sticker', 52, 3.0],
    ['cafe-eppendorf', 'winterhude', 'flyer', 48, 1.3],
    ['komm-in-die-gruppe', 'ottensen', 'sticker', 33, 2.4],
    ['komm-in-die-gruppe', 'altona', 'sticker', 30, 1.9],
    ['hub-visitenkarte', 'innenstadt', 'visitenkarte', 21, 1.6],
    ['hub-visitenkarte', 'hafencity', 'roll-up', 18, 1.0],
    ['safer-scan', 'st-pauli', 'sticker', 12, 3.2],
    ['safer-scan', 'schanze', 'sticker', 10, 2.8],
    ['safer-scan', 'innenstadt', 'poster', 8, 1.4],
  ];

  let serial = {};
  const STICKERS = STICKER_DEFS.map((d, i) => {
    const [campaign, locKey, material, launch, weight] = d;
    const loc = lc(locKey) || lc('innenstadt');
    serial[locKey] = (serial[locKey] || 0) + 1;
    const term = isoCompact(daysAgo(launch)) + '-' +
                 locKey.slice(0, 2) + String(serial[locKey]).padStart(2, '0');
    const camp = CAMPAIGNS.find((c) => c.key === campaign);
    return {
      term,
      label: camp.label + ' · ' + loc.label,
      campaign, campaignLabel: camp.label,
      location: loc.key, locationLabel: loc.label,
      material,
      deployOffset: launch,
      deployed: iso(daysAgo(launch)),
      lat: +jitter(loc.lat, 0.006).toFixed(6),
      lng: +jitter(loc.lng, 0.010).toFixed(6),
      w: weight,
      _scans: 0, _mobile: 0, _last: 0, _byDay: {},
    };
  });

  // ── Day-weight curve: ramp-up trend × weekly seasonality ────
  // Recent weeks busier (campaign scaling). Fri/Sat spike.
  const dayWeight = [];
  for (let off = DAYS - 1; off >= 0; off--) {
    const d = daysAgo(off);
    const trend = 0.45 + (DAYS - off) / DAYS * 1.15;     // grows over time
    const dow = d.getDay();                               // 0=Sun..6=Sat
    const season = (dow === 5 || dow === 6) ? 1.7 : (dow === 0 ? 1.15 : 1.0);
    const noise = 0.75 + rand() * 0.5;
    dayWeight[off] = trend * season * noise;
  }

  // Hour profiles by audience (24 weights).
  const HOUR_PROFILE = {
    night: hours([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23],
                 [6,5,4,2,1,1,1,1,2,2,3,4,5,5,5,6,7,8,9,11,13,15,14,10]),
    day:   hours24([1,1,1,1,1,1,2,4,7,9,10,11,11,10,9,9,8,7,6,5,4,3,2,1]),
    mixed: hours24([2,2,1,1,1,1,2,4,6,7,8,8,9,9,9,9,9,9,9,9,8,7,5,3]),
    biz:   hours24([1,1,1,1,1,1,2,5,9,11,11,9,8,9,10,10,9,7,4,3,2,2,1,1]),
  };

  // ── Synthesise events ───────────────────────────────────────
  const daily = {};   // iso -> {scans, mobile}
  const hourly = new Array(24).fill(0);
  const weekday = new Array(7).fill(0);
  const campAgg = {};
  const locAgg = {};
  const matAgg = {};
  const recent = [];  // collect newest for the live feed

  const stickerCdf = cdf(STICKERS.map((s) => s.w));

  for (let i = 0; i < TARGET_SCANS; i++) {
    const s = STICKERS[sampleCdf(stickerCdf)];

    // pick a day within this sticker's deployed window
    const maxOff = s.deployOffset;
    let off = pickDayOffset(maxOff);
    const date = daysAgo(off);
    const isoDay = iso(date);

    // hour by campaign audience
    const camp = CAMPAIGNS.find((c) => c.key === s.campaign);
    const hour = sampleCdf(cdf(HOUR_PROFILE[camp.audience]));
    const isMobile = rand() < 0.93 ? 1 : 0;

    // timestamp (for "last scan" + feed ordering)
    const ts = date.getTime() + hour * 3600e3 + Math.floor(rand() * 3600e3);

    // accumulate
    daily[isoDay] = daily[isoDay] || { scans: 0, mobile: 0 };
    daily[isoDay].scans++; daily[isoDay].mobile += isMobile;
    hourly[hour]++;
    weekday[date.getDay()]++;

    s._scans++; s._mobile += isMobile; s._last = Math.max(s._last, ts);
    s._byDay[isoDay] = (s._byDay[isoDay] || 0) + 1;

    bump(campAgg, s.campaign, isMobile, off, ts);
    bump(locAgg, s.location, isMobile, off, ts);
    bump(matAgg, s.material, isMobile, off, ts);

    recent.push({ ts, location: s.locationLabel, campaign: s.campaignLabel,
                  material: s.material, mobile: isMobile });
  }

  // ── Build ordered daily array across full window ────────────
  const dailyArr = [];
  for (let off = DAYS - 1; off >= 0; off--) {
    const isoDay = iso(daysAgo(off));
    const d = daily[isoDay] || { scans: 0, mobile: 0 };
    dailyArr.push({ date: isoDay, scans: d.scans, mobile: d.mobile });
  }

  const total = TARGET_SCANS;
  const sumWindow = (n) => dailyArr.slice(-n).reduce((a, b) => a + b.scans, 0);
  const todayScans = dailyArr[dailyArr.length - 1].scans;
  const totalMobile = dailyArr.reduce((a, b) => a + b.mobile, 0);

  // ── Aggregate tables (sorted desc by total) ─────────────────
  const campaigns = CAMPAIGNS
    .filter((c) => campAgg[c.key])
    .map((c) => finalize(c.key, c.label, campAgg[c.key], { color: c.color, launch: c.launch }))
    .sort((a, b) => b.total - a.total);

  const locations = LOCATIONS
    .filter((l) => locAgg[l.key])
    .map((l) => Object.assign(
      finalize(l.key, l.label, locAgg[l.key], {}),
      { lat: l.lat, lng: l.lng }))
    .sort((a, b) => b.total - a.total);

  const materials = MATERIALS
    .filter((m) => matAgg[m.key])
    .map((m) => finalize(m.key, m.label, matAgg[m.key], {}))
    .sort((a, b) => b.total - a.total);

  const stickers = STICKERS.map((s) => ({
    term: s.term,
    label: s.label,
    campaign: s.campaign, campaignLabel: s.campaignLabel,
    location: s.location, locationLabel: s.locationLabel,
    material: s.material,
    deployed: s.deployed,
    lat: s.lat, lng: s.lng,
    total: s._scans,
    mobile: s._mobile,
    mobilePct: s._scans ? +(s._mobile / s._scans * 100).toFixed(1) : 0,
    week: windowCount(s._byDay, 7),
    month: windowCount(s._byDay, 30),
    lastScan: s._last ? new Date(s._last).toISOString() : null,
    spark: lastNDays(s._byDay, 14),
  })).sort((a, b) => b.total - a.total);

  // ── Live feed: newest 50 anonymised scans ───────────────────
  const feed = recent
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 50)
    .map((e) => ({
      ts: new Date(e.ts).toISOString(),
      location: e.location,
      campaign: e.campaign,
      material: e.material,
      device: e.mobile ? 'mobile' : 'desktop',
    }));

  // ── Headline / mission framing numbers ──────────────────────
  const peakDay = dailyArr.reduce((a, b) => (b.scans > a.scans ? b : a), dailyArr[0]);
  const peakHour = hourly.indexOf(Math.max(...hourly));

  // ── Public object ───────────────────────────────────────────
  window.SEEQR_DATA = {
    meta: {
      generated: new Date().toISOString(),
      isSample: true,
      windowDays: DAYS,
      source: 'sample-data.js (seeded) — replace with data.php for live',
    },
    kpis: {
      total,
      today: todayScans,
      week: sumWindow(7),
      month: sumWindow(30),
      prevWeek: dailyArr.slice(-14, -7).reduce((a, b) => a + b.scans, 0),
      mobilePct: +(totalMobile / total * 100).toFixed(1),
      activeCampaigns: campaigns.length,
      activeStickers: stickers.filter((s) => s.month > 0).length,
      totalStickers: stickers.length,
      locations: locations.length,
      avgPerDay: Math.round(total / DAYS),
      peakDay: { date: peakDay.date, scans: peakDay.scans },
      peakHour,
      firstScan: dailyArr.find((d) => d.scans > 0)?.date || dailyArr[0].date,
    },
    daily: dailyArr,
    hourly: hourly.map((scans, hour) => ({ hour, scans })),
    weekday: weekday.map((scans, day) => ({ day, scans })),
    campaigns,
    locations,
    materials,
    stickers,
    feed,
  };

  // ── helpers ────────────────────────────────────────────────
  function bump(agg, key, isMobile, off, ts) {
    const a = agg[key] || (agg[key] = { total: 0, mobile: 0, byOff: {}, last: 0 });
    a.total++; a.mobile += isMobile; a.last = Math.max(a.last, ts);
    a.byOff[off] = (a.byOff[off] || 0) + 1;
  }
  function finalize(key, label, a, extra) {
    const week = Object.keys(a.byOff).reduce((s, o) => s + (+o < 7 ? a.byOff[o] : 0), 0);
    const month = Object.keys(a.byOff).reduce((s, o) => s + (+o < 30 ? a.byOff[o] : 0), 0);
    return Object.assign({
      key, label,
      total: a.total,
      mobile: a.mobile,
      mobilePct: +(a.mobile / a.total * 100).toFixed(1),
      week, month,
      share: +(a.total / TARGET_SCANS * 100).toFixed(1),
      lastScan: a.last ? new Date(a.last).toISOString() : null,
    }, extra);
  }
  function windowCount(byDay, n) {
    let s = 0;
    for (let off = 0; off < n; off++) s += byDay[iso(daysAgo(off))] || 0;
    return s;
  }
  function lastNDays(byDay, n) {
    const out = [];
    for (let off = n - 1; off >= 0; off--) out.push(byDay[iso(daysAgo(off))] || 0);
    return out;
  }
  function pickDayOffset(maxOff) {
    // weighted sample within [0, maxOff] using dayWeight
    const w = [];
    for (let o = 0; o <= maxOff; o++) w.push(dayWeight[o] || 0.1);
    return sampleCdf(cdf(w)); // index == offset
  }
  function cdf(weights) {
    const c = []; let s = 0;
    for (const w of weights) { s += w; c.push(s); }
    return c;
  }
  function sampleCdf(c) {
    const r = rand() * c[c.length - 1];
    let lo = 0, hi = c.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (c[m] < r) lo = m + 1; else hi = m; }
    return lo;
  }
  function hours24(arr) { return arr.slice(); }
  function hours(idx, vals) { const a = new Array(24).fill(0); idx.forEach((h, i) => a[h] = vals[i]); return a; }
  function daysAgo(n) { const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() - n); return d; }
  function iso(d) { return d.toISOString().slice(0, 10); }
  function isoCompact(d) { return iso(d).replace(/-/g, ''); }
})();
/* Formatting helpers live in assets/seeqr.js (loaded first). */
