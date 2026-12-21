/* Rendering helpers shared by every page (window.R). */
(function(){
  var R = {};

  R.esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
    return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); };

  /* IATA ULD id: type(3) + serial(4–5) + owner(2) → "AKE 12345 EK" */
  R.uldId = function(id){
    if (!id) return '—';
    var m = /^([A-Z]{3})(\d{4,5})([A-Z0-9]{2})$/.exec(id);
    return m ? m[1] + ' ' + m[2] + ' ' + m[3] : id;
  };

  /* a ULD ID that opens its ULD 360° (pages live side by side in /pages) */
  R.uldLink = function(id, cls){
    var root = (document.getElementById('app') || { dataset:{} }).dataset.root || '';
    return '<a class="ulink' + (cls ? ' ' + cls : '') + '" href="' + root + 'uld-detail.html?id=' + encodeURIComponent(id) + '" title="Open ULD 360°">' + R.uldId(id) + '</a>';
  };

  /* synthetic camera still (no people): the unit, its painted ID and the boxes.
     o: { id, pallet, conf (OCR %, or null for no box), ocr (text the engine read, if it
     differs), ai (AI damage %), cam, caption, dir ('in' | 'out' | '?'), frame (0.6–1.4 shift) } */
  R.still = function(o){
    var pallet = !!o.pallet, idTxt = R.uldId(o.id), dx = Math.round(((o.frame || 1) - 1) * 70);
    var body = pallet
      ? '<rect class="s-ld" x="70" y="104" width="180" height="10" rx="2"/><path class="s-load" d="M78 104 L86 64 L234 64 L242 104 Z"/><path class="s-net" d="M86 64 L242 104 M110 64 L234 104 M78 104 L210 64 M78 104 L180 64"/>'
      : '<path class="s-ld" d="M88 118 L88 58 L216 58 L216 92 L238 118 Z"/><rect class="s-door" x="96" y="66" width="80" height="44" rx="2"/>';
    var tx = pallet ? 96 : 100, ty = pallet ? 126 : 86, read = o.ocr ? R.uldId(o.ocr) : idTxt;
    var tag = 'OCR · ' + (o.conf != null ? o.conf + '%' : '—');
    return '<svg class="stillsvg" viewBox="0 0 320 180" role="img" aria-label="Camera still of ' + idTxt + '">' +
      '<rect class="s-bg" width="320" height="180"/><rect class="s-floor" y="118" width="320" height="62"/><path class="s-lane" d="M0 150 H320"/>' +
      '<g transform="translate(' + dx + ' 0)">' + body + '<text class="s-id" x="' + tx + '" y="' + ty + '">' + idTxt + '</text>' +
      (o.conf != null ? '<rect class="s-box' + (o.conf < 90 ? ' low' : '') + '" x="' + (tx - 4) + '" y="' + (ty - 12) + '" width="' + (idTxt.length * 7.2 + 8) + '" height="17" rx="2"/>' +
        '<rect class="s-tagbg' + (o.conf < 90 ? ' low' : '') + '" x="' + (tx - 4.75) + '" y="' + (ty - 25) + '" width="' + ((o.ocr ? tag + ' · ' + read : tag).length * 5.4 + 8) + '" height="12" rx="2"/>' +
        '<text class="s-tag" x="' + tx + '" y="' + (ty - 16) + '">' + (o.ocr ? tag + ' · ' + read : tag) + '</text>' : '') +
      (o.ai != null ? '<rect class="s-ai" x="' + (pallet ? 200 : 186) + '" y="' + (pallet ? 92 : 96) + '" width="40" height="22" rx="2"/>' +
        '<rect class="s-aibg" x="' + (pallet ? 200 : 186) + '" y="' + (pallet ? 140 : 121) + '" width="62" height="12" rx="2"/>' +
        '<text class="s-aitag" x="' + (pallet ? 204 : 190) + '" y="' + (pallet ? 149 : 130) + '">✦ AI ' + o.ai + '%</text>' : '') + '</g>' +
      (o.dir ? '<path class="s-dir" d="' + (o.dir === 'out' ? 'M150 162 H250 M240 156 L250 162 L240 168' : o.dir === 'in' ? 'M250 162 H150 M160 156 L150 162 L160 168' : 'M150 162 H250') + '"/>' +
        '<text class="s-dirt" x="256" y="165">' + (o.dir === '?' ? 'direction ?' : o.dir === 'in' ? 'entering' : 'leaving') + '</text>' : '') +
      '<text class="s-cam" x="8" y="14">' + R.esc(o.cam || '') + '</text><text class="s-time" x="8" y="172">' + R.esc(o.caption || '') + '</text></svg>';
  };

  R.num = function(n){ return Number(n).toLocaleString('en-US'); };
  R.pct = function(v, d){ return (v * 100).toFixed(d || 0) + '%'; };

  R.ago = function(min){
    if (min < 1) return 'now';
    if (min < 60) return Math.round(min) + ' min ago';
    if (min < 1440) return Math.round(min / 60) + ' h ago';
    return Math.round(min / 1440) + ' d ago';
  };
  R.dur = function(h){
    if (h < 1) return Math.round(h * 60) + 'm';
    if (h < 48) return Math.round(h) + 'h';
    return Math.round(h / 24) + 'd';
  };
  R.mins = function(m){
    var neg = m < 0; m = Math.abs(m);
    var s = Math.floor(m / 60) + 'h ' + String(Math.round(m % 60)).padStart(2, '0') + 'm';
    return neg ? '−' + s : s;
  };

  /* state dimension → colour class (Design.md §7.6) */
  R.servCls = { 'Serviceable':'sc-forest', 'Unserviceable':'sc-crimson', 'Quarantine':'sc-crimson', 'Condemned':'sc-charcoal', 'Damage suspected':'sc-amber' };   /* status colour families (css/tokens.css "status colours v4") */
  R.opsCls = { 'Available':'sc-forest', 'Assigned':'sc-teal', 'Built-up':'sc-teal', 'Loaded':'sc-teal', 'In-flight':'sc-ocean', 'In-transit':'sc-ocean', 'Empty':'sc-slate', 'Unknown':'sc-slate', 'Retired':'sc-charcoal' };
  R.maintCls = { 'None':'sc-slate', 'Awaiting inspection':'sc-amber', 'WO open':'sc-violet', 'Under repair':'sc-crimson', 'Awaiting RTS':'sc-violet', 'Released':'sc-forest' };

  R.chip = function(text, cls){ return '<span class="chip ' + (cls || 'ghost') + '">' + R.esc(text) + '</span>'; };
  /* on screen the states read "In flight" / "In transit"; the stored values keep their hyphen */
  R.opsName = function(v){ return v === 'In-flight' ? 'In flight' : v === 'In-transit' ? 'In transit' : v; };
  R.sb = function(text, cls){ return '<span class="sb ' + (cls || 'idle') + '"><i></i>' + R.esc(R.opsName(text)) + '</span>'; };
  R.serv = function(v){
    var lock = v === 'Quarantine' ? '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>' : '';
    return '<span class="sb ' + (R.servCls[v] || 'idle') + '">' + (lock || '<i></i>') + R.esc(v) + '</span>';
  };
  /* derived flags are chips, never states (IA §4). AI suspicion is amber (pending inspection) and
     marked "suggested" until a human confirms it (BR-005) */
  R.flagCls = { 'Missing':'sc-orange', 'Duplicate identity':'sc-crimson', 'Custody mismatch':'sc-amber', 'Damage suspected':'sc-amber', 'Misplaced':'sc-orange', 'Overdue return':'sc-orange', 'Dwell exceeded':'sc-orange' };
  R.flag = function(f){
    return '<span class="sb ' + (R.flagCls[f] || 'p2') + '">' + (f === 'Damage suspected' ? '✦ AI damage suspected' : R.esc(f)) + '</span>';
  };

  var SRC_IC = {
    CAM:'<path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
    MOB:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    RFID:'<path d="M5 12.6a10 10 0 0114 0M8.5 16a5 5 0 017 0M12 20h.01"/>',
    MAN:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
    MSG:'<path d="M4 4h16v12H5.2L4 17.2z"/>'
  };
  R.src = function(k, conf){
    return '<span class="src" title="Source: ' + k + '"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (SRC_IC[k] || SRC_IC.MAN) + '</svg>' + k + (conf != null ? ' · ' + Math.round(conf) + '%' : '') + '</span>';
  };

  R.zoneName = function(id){
    if (id === 'FLT') return 'In flight';
    if (id === 'ALL') return 'Airport-wide';   /* airport-wide audit sessions */
    var z = window.MOCK && MOCK.zoneById[id]; return z ? z.short : id;
  };

  /* severity = FRD §13 words only (Critical · High · Medium); p1–p3 are just
     the colour classes. The FRD has no P-codes and no "Low". */
  R.PRI = {
    p1:{ n:'Critical', label:'Critical' }, p2:{ n:'High', label:'High' },
    p3:{ n:'Medium', label:'Medium' },     p4:{ n:'Info', label:'Info' }
  };
  R.sevLabel = { p1:'CRITICAL', p2:'HIGH', p3:'MEDIUM', p4:'INFO' };
  /* colour token behind each priority (P4 Low uses the reference's p4 → ok) */
  R.priVar = { p1:'--p1', p2:'--p2', p3:'--p3', p4:'--info' };


  /* ── one event timeline: ULD 360° Timeline tab and Vision Review "This ULD recently" ──
     grouped by day · a source icon on a line · route + direction · source, confidence, evidence.
     R.timeline(events, { ev:selected evidence id, evBtn:false to hide "View clip", compact:true for side panels }) */
  var TL = R.TL = {};
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var tz = function(){ return window.SHELL && SHELL.tz ? SHELL.tz() : 'IST'; };
  TL.at = function(min){ return new Date(Date.now() - min * 60000 + (tz() === 'IST' ? 330 * 60000 : 0)); };
  TL.hhmm = function(min){ var d = TL.at(min); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
  TL.daysAgo = function(min){ var d = TL.at(min), n = TL.at(0); return Math.round((Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()) - Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())) / 864e5); };
  TL.dayShort = function(min){ var k = TL.daysAgo(min), d = TL.at(min); return k === 0 ? 'today' : k === 1 ? 'yesterday' : d.getUTCDate() + ' ' + MON[d.getUTCMonth()]; };
  TL.dayLong = function(min){ var k = TL.daysAgo(min), d = TL.at(min), lab = d.getUTCDate() + ' ' + MON[d.getUTCMonth()]; return (k === 0 ? 'Today' : k === 1 ? 'Yesterday' : WD[d.getUTCDay()]) + ' · ' + lab; };
  /* where an event happened, in words ('FLT' = on the aircraft) */
  TL.place = function(z){ var M = window.MOCK || {}; return z === 'FLT' ? 'Aircraft' : M.zoneById && M.zoneById[z] ? R.zoneName(z) : z; };
  TL.DIR = { in:['↘', 'In'], out:['↗', 'Out'], pass:['→', 'Through'] };
  /* previous → new location, with the direction; "no move" for a re-sighting */
  TL.moved = function(e){
    var M = window.MOCK || {}, place = TL.place, DIR = TL.DIR;
    if (e.geo) return '<span class="mv geo' + (e.geo.alert ? ' bad' : '') + '">' + (e.from && e.from !== e.to ? '<span>' + R.esc(place(e.from)) + '</span><i>→</i>' : '') + (e.to ? '<b>' + R.esc(place(e.to) + (e.geo.sub ? ' › ' + ((M.subOf && M.subOf(e.zone, e.geo.sub) || {}).name || e.geo.sub) : '')) + '</b>' : '<span class="mute">on its way out</span>') +
      '<span class="dir d-' + e.dir + '" title="Direction">' + DIR[e.dir][0] + ' ' + DIR[e.dir][1] + '</span><span class="tg ' + (e.geo.act === 'alert' ? 'late' : 'gf') + '" title="Geofence set in Locations &amp; Zones">' + (e.geo.act === 'alert' ? 'Geofence · alert' : 'Geofence') + '</span>' +
      (e.geo.alert ? ' <a href="alerts.html?id=' + e.geo.alert + '">' + e.geo.alert + '</a>' : '') + '</span>';
    if (!e.loc) return e.zone && e.zone !== '—' && e.zone !== 'FLT' ? '<span class="mv"><span class="mute">at</span> ' + R.esc(place(e.zone)) + '</span>' : '';
    var to = e.to ? '<b>' + R.esc(place(e.to)) + '</b>' : '<span class="mute">on its way out</span>';
    return '<span class="mv' + (e.sup ? ' sup' : '') + '">' + (e.from && e.from !== e.to ? '<span>' + R.esc(place(e.from)) + '</span><i>→</i>' : '') + to +
      (e.dir ? '<span class="dir d-' + e.dir + '" title="Direction">' + DIR[e.dir][0] + ' ' + DIR[e.dir][1] + '</span>' : e.from === e.to ? '<span class="mute">no move</span>' : '') +
      (e.now ? '<span class="tg cur" title="This event sets the current location">Current</span>' : '') + '</span>';
  };
  var TI = {
    cam:'<path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
    tag:'<path d="M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L2 12V2h10l8.6 8.6a2 2 0 010 2.8z"/><circle cx="7" cy="7" r="1.5"/>',
    msg:'<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    mob:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    man:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-1a7 7 0 0114 0v1"/>',
    ai:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    geo:'<path d="M12 22s7-6.2 7-12a7 7 0 00-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'
  };
  TL.SRCW = { CAM:'Camera', RFID:'RFID tag', BLE:'BLE tag', UWB:'UWB tag', GPS:'GPS', MOB:'Ramp app', MAN:'Manual', MSG:'Message', WMS:'Warehouse system', DCS:'Departure control', SYS:'System' };
  TL.kindOf = function(e){ return e.geo ? 'geo' : e.type === 'AI detection' ? 'ai' : e.src === 'CAM' ? 'cam' : /RFID|BLE|UWB|GPS/.test(e.src) ? 'tag' : e.src === 'MOB' ? 'mob' : e.src === 'MAN' ? 'man' : 'msg'; };
  R.timeline = function(L, o){
    o = o || {};
    var SRCW = TL.SRCW, day = null, rows = [];
    L.forEach(function(e){
      var d = TL.dayLong(e.min); if (d !== day){ day = d; rows.push('<li class="tday"><span>' + d + '</span></li>'); }
      var k = TL.kindOf(e), bad = /Damage|Flagged|Disputed/.test(e.type) || (e.geo && e.geo.alert);
      var tags = (e.confirmed ? '<span class="tg ok" title="' + (e.sess ? 'Confirmed by a person in Vision Review' : 'Read below 90% — confirmed by a person') + '">Confirmed</span>' : '') +
        (e.lagMin ? '<span class="tg late" title="Received ' + e.lagMin + ' min after it happened — kept at its real time">Late ' + e.lagMin + ' min</span>' : '');
      rows.push('<li class="tle k-' + k + (e.now ? ' now' : '') + (e.sup ? ' sup' : '') + (bad ? ' bad' : '') + (e.sess ? ' fresh' : '') + '">' +
        '<span class="tt"><b>' + TL.hhmm(e.min) + '</b>' + (TL.daysAgo(e.min) ? '' : '<i>' + R.ago(e.min) + '</i>') + '</span>' +
        '<span class="ti" title="' + (SRCW[e.src] || e.src) + '"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + TI[k] + '</svg></span>' +
        '<div class="tb"><span class="te">' + R.esc(e.type) + '</span><div class="t1">' + R.esc(e.text) + tags + '</div>' +
          TL.moved(e) +
          (e.by || (e.flight && e.text.indexOf(e.flight) < 0) ? '<div class="t3">' + [e.by ? R.esc(e.by) : '', e.flight && e.text.indexOf(e.flight) < 0 ? e.flight : ''].filter(Boolean).join(' · ') + '</div>' : '') +
          (e.prec ? '<div class="prec ' + (e.sup ? 'lost' : 'won') + '"><b>' + (e.sup ? 'Superseded' : 'Set the location') + '</b> — ' + R.esc(e.prec.why) + ' · <a href="admin/source-precedence.html?id=location" title="' + R.esc(e.prec.order) + '">source precedence</a></div>' : '') +
        '</div>' +
        '<div class="tm"><span class="sw">' + (SRCW[e.src] || e.src) + (e.conf != null && (e.src === 'CAM' || /RFID|BLE|UWB/.test(e.src)) ? ' <b class="' + (e.conf >= 90 ? 'ok' : 'p2') + '">' + Math.round(e.conf) + '%</b>' : '') +
          (e.cam || e.rdr ? ' <span class="dev">· ' + (e.cam || e.rdr) + '</span>' : '') + '</span>' +
          (e.ev && o.evBtn !== false ? '<button type="button" class="evb2' + (o.ev === e.ev ? ' on' : '') + '" data-ev="' + e.ev + '" title="' + e.ev + ' — show it in Evidence">' + (/^CLIP/.test(e.ev) ? '▶ View clip' : '▣ View still') + '</button>' : '') + '</div></li>');
    });
    return '<ol class="tlv' + (o.compact ? ' compact' : '') + '">' + rows.join('') + '</ol>';
  };

  /* ── right-panel building blocks ("Next step" on every detail page) ──
     R.pclock({ lbl, val, st:'over'|'soon'|'ok', pct, l, r })  the deadline that matters now
     R.steps(html)                                           advice split into numbered steps (one sentence → a line)
     R.prow(x, title, sub, { rec, danger, quiet, attr, href, ico })  an action that opens a dialog or a page */
  var PI = {
    pin:'<path d="M12 22s7-6.2 7-12a7 7 0 00-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>', arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
    edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>', warn:'<path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    check:'<path d="M20 6L9 17l-5-5"/>', eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    minus:'<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>', swap:'<path d="M17 3l4 4-4 4"/><path d="M3 7h18"/><path d="M7 21l-4-4 4-4"/><path d="M21 17H3"/>',
    wrench:'<path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
    clip:'<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"/><path d="M9 14l2 2 4-4"/>',
    done:'<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>', x:'<path d="M18 6L6 18M6 6l12 12"/>', phone:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    tune:'<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3"/><path d="M1 14h6M9 8h6M17 16h6"/>', shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    ask:'<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 015.8 1c0 2-3 3-3 3M12 17h.01"/>', chev:'<path d="M9 18l6-6-6-6"/>'
  };
  R.pico = function(k, n){ return '<svg width="' + (n || 15) + '" height="' + (n || 15) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (PI[k] || PI.arrow) + '</svg>'; };
  /* the icon for an action, from its key */
  var PICK = [[/sight|found/, 'pin'], [/^move|manual/, 'arrow'], [/correct|edit/, 'edit'], [/confirm|dispute|raise/, 'warn'], [/accept|approve|reject|restore|healthy|auto/, 'check'],
    [/vision|review/, 'eye'], [/remove|cancel|decline/, 'minus'], [/swap|transfer/, 'swap'], [/wo|ticket|repair/, 'wrench'], [/audit|inspect|count/, 'clip'],
    [/resolve|close/, 'done'], [/waive/, 'x'], [/scan|mobile/, 'phone'], [/adjust|cal/, 'tune'], [/info|ask/, 'ask']];
  R.prow = function(x, title, sub2, o){
    o = o || {}; var ic = o.ico || (PICK.filter(function(p){ return p[0].test(x); })[0] || [0, 'arrow'])[1];
    var t = String(title).replace(/…$|\s?→$/, '');
    var inner = '<span class="fi">' + R.pico(ic) + '</span><span class="ft"><b>' + t + (o.rec ? '<em>Recommended</em>' : '') + '</b>' + (sub2 ? '<span>' + sub2 + '</span>' : '') + '</span>' + R.pico('chev', 14);
    var cls = 'afr' + (o.danger ? ' danger' : '') + (o.quiet ? ' quiet' : '');
    return o.href ? '<a class="' + cls + '" href="' + o.href + '">' + inner + '</a>' : '<button type="button" class="' + cls + '" data-x="' + x + '"' + (o.attr || '') + '>' + inner + '</button>';
  };
  R.steps = function(html){
    var L = String(html || '').split(/;\s+|\.\s+(?=[A-Z])/).map(function(x){ return x.replace(/\.$/, '').trim(); }).filter(Boolean).slice(0, 4);
    if (!L.length) return '';
    if (L.length === 1) return '<p class="anx1">' + L[0].charAt(0).toUpperCase() + L[0].slice(1) + '.</p>';
    return '<ol class="anxs">' + L.map(function(x){ return '<li>' + x.charAt(0).toUpperCase() + x.slice(1) + '</li>'; }).join('') + '</ol>';
  };
  R.pclock = function(o){
    return '<section class="aclk ' + (o.st || 'ok') + '"><div class="ac1"><span>' + o.lbl + '</span><b>' + o.val + '</b></div>' +
      (o.pct != null ? '<div class="acbar"><i style="width:' + Math.max(2, Math.min(100, o.pct)) + '%"></i></div>' : '') +
      (o.l || o.r ? '<div class="ac2"><span>' + (o.l || '') + '</span><span>' + (o.r || '') + '</span></div>' : '') + '</section>';
  };
  /* the one lock glyph (line icon, follows the text colour) — never the 🔒 emoji */
  R.LOCK = '<svg class="lk" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true" style="vertical-align:-1px"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>';
  window.R = R;
})();
