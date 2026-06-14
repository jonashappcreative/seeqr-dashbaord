/* ============================================================
   SEEQR — shared formatting helpers
   Loaded by every dashboard BEFORE the data file, so that
   swapping sample-data.js → data.php (live) needs no other
   change. Pure presentation utilities, no data here.
   ============================================================ */
window.SEEQR = {
  num: (n) => new Intl.NumberFormat('de-DE').format(Math.round(n || 0)),
  dateDE: (iso) => { if (!iso) return '—'; const [y, m, d] = String(iso).slice(0, 10).split('-'); return `${d}.${m}.${y}`; },
  dayMonth: (iso) => { const p = String(iso).slice(0, 10).split('-'); return `${p[2]}.${p[1]}.`; },
  ago: (iso) => {
    const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (s < 60) return `vor ${s}s`;
    const m = Math.floor(s / 60); if (m < 60) return `vor ${m} Min`;
    const h = Math.floor(m / 60); if (h < 24) return `vor ${h} Std`;
    const d = Math.floor(h / 24); return `vor ${d} ${d === 1 ? 'Tag' : 'Tagen'}`;
  },
  weekdayDE: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
};
