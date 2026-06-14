<?php
/* ============================================================
   SEEQR — Live data endpoint (TEMPLATE)
   ------------------------------------------------------------
   Goal: print the EXACT same `window.SEEQR_DATA = {…}` object
   that data/sample-data.js produces, but from the real MySQL
   database (qr_scans + qr_stickers + views from schema.sql).

   When you are ready to go live:
     1. Copy this file to  dashboard.seeqr.de/data.php
     2. Make sure config.php (DB_HOST/DB_NAME/DB_USER/DB_PASS)
        is reachable — same one the existing dashboard uses.
     3. In each dashboard HTML, change the data script tag from
          <script src="data/sample-data.js"></script>
        to
          <script src="data.php"></script>
     4. The dashboards need NO other changes — same shape.

   Privacy: only AGGREGATE rows leave the server. No ip_hash,
   no user_agent, no per-person data is ever emitted here.
   ============================================================ */

header('Content-Type: application/javascript; charset=utf-8');
header('Cache-Control: no-cache, no-store, must-revalidate');

require_once __DIR__ . '/config.php';

$dsn = sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', DB_HOST, DB_NAME);
$pdo = new PDO($dsn, DB_USER, DB_PASS, [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);

$WINDOW = 90; // days

/* ── KPIs ───────────────────────────────────────────────── */
$kpiRow = $pdo->query("
    SELECT
        COUNT(*) AS total,
        SUM(scanned_at >= CURDATE())                          AS today,
        SUM(scanned_at >= DATE_SUB(NOW(), INTERVAL 7  DAY))   AS week,
        SUM(scanned_at >= DATE_SUB(NOW(), INTERVAL 30 DAY))   AS month,
        SUM(scanned_at >= DATE_SUB(NOW(), INTERVAL 14 DAY)
            AND scanned_at < DATE_SUB(NOW(), INTERVAL 7 DAY)) AS prevWeek,
        ROUND(AVG(is_mobile)*100, 1)                          AS mobilePct,
        COUNT(DISTINCT utm_campaign)                          AS activeCampaigns,
        COUNT(DISTINCT utm_content)                           AS locations,
        MIN(DATE(scanned_at))                                 AS firstScan
    FROM qr_scans
")->fetch();

/* ── Daily series (fill gaps client-rarely; here straight from DB) ── */
$daily = $pdo->query("
    SELECT DATE(scanned_at) AS date, COUNT(*) AS scans, SUM(is_mobile) AS mobile
    FROM qr_scans
    WHERE scanned_at >= DATE_SUB(CURDATE(), INTERVAL {$WINDOW} DAY)
    GROUP BY DATE(scanned_at) ORDER BY date ASC
")->fetchAll();

/* ── Hour-of-day + weekday distribution ─────────────────── */
$hourly  = $pdo->query("SELECT HOUR(scanned_at)    AS hour, COUNT(*) AS scans FROM qr_scans GROUP BY hour")->fetchAll();
$weekday = $pdo->query("SELECT DAYOFWEEK(scanned_at)-1 AS day, COUNT(*) AS scans FROM qr_scans GROUP BY day")->fetchAll();

/* ── Campaigns / locations (Kieze) / materials ──────────── */
$agg = function ($col) use ($pdo) {
    $stmt = $pdo->prepare("
        SELECT $col AS `key`,
               COUNT(*) AS total,
               SUM(is_mobile) AS mobile,
               ROUND(AVG(is_mobile)*100,1) AS mobilePct,
               SUM(scanned_at >= DATE_SUB(NOW(), INTERVAL 7  DAY)) AS week,
               SUM(scanned_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)) AS month
        FROM qr_scans WHERE $col IS NOT NULL
        GROUP BY $col ORDER BY total DESC
    ");
    $stmt->execute();
    return $stmt->fetchAll();
};
$campaigns = $agg('utm_campaign');   // motive
$locations = $agg('utm_content');    // Kiez
$materials = $agg('utm_source');     // artefact

/* ── Per-sticker breakdown (uses v_scans_by_sticker view) ── */
$stickers = $pdo->query("
    SELECT v.utm_term AS term, v.label, v.utm_campaign AS campaign,
           v.utm_content AS location, v.total_scans AS total,
           v.mobile_scans AS mobile, v.scans_7d AS week, v.scans_30d AS month,
           v.last_scan AS lastScan, k.location_lat AS lat, k.location_lng AS lng,
           k.utm_source AS material, k.deployed_at AS deployed
    FROM v_scans_by_sticker v
    LEFT JOIN qr_stickers k ON k.utm_term = v.utm_term
    ORDER BY v.total_scans DESC
")->fetchAll();

/* ── Live feed: newest 50 scans, AGGREGATE fields only ──── */
$feed = $pdo->query("
    SELECT scanned_at AS ts, utm_content AS location, utm_campaign AS campaign,
           utm_source AS material, IF(is_mobile,'mobile','desktop') AS device
    FROM qr_scans ORDER BY scanned_at DESC LIMIT 50
")->fetchAll();

/* ── Emit identical shape to sample-data.js ─────────────── */
$out = [
    'meta'      => ['generated' => date('c'), 'isSample' => false, 'windowDays' => $WINDOW, 'source' => 'data.php (live)'],
    'kpis'      => $kpiRow,
    'daily'     => $daily,
    'hourly'    => $hourly,
    'weekday'   => $weekday,
    'campaigns' => $campaigns,
    'locations' => $locations,
    'materials' => $materials,
    'stickers'  => $stickers,
    'feed'      => $feed,
];

// Formatting helpers come from assets/seeqr.js (loaded before this file),
// so this endpoint only needs to emit the data object.
echo 'window.SEEQR_DATA = ' . json_encode($out, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . ';';
