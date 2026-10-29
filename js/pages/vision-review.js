/* Vision Review — people decide what the vision engine is not sure about.
   Same two steps as Inspections: an overview of what is waiting (nothing
   open yet) → one item: evidence, the biggest thing on screen, and the
   decision. Keyboard first; after a decision the next item opens.
   The AI never changes a record by itself (BR-005). */
(function(){
  var M = window.MOCK;
  var $ = function(id){ return document.getElementById(id); };
  var ST = { mode:'list', kind:'all', sel:null, frame:1, auto:true };
  var P = new URLSearchParams(location.search);
  function byId(id){ return M.ulds.filter(function(u){ return u.id === id; })[0]; }
  function clock(min){
    var d = new Date(Date.now() - min * 60000 + (SHELL.tz() === 'IST' ? 330 * 60000 : 0));
    return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');
  }
  var KIND = {}; VIS.KINDS.forEach(function(k){ KIND[k.k] = k; });
  var CK = { damage:'ai', read:'read', unknown:'unknown', dup:'dup', dir:'dir' };
  var TAG = { damage:['AI damage', 'gap'], read:['ID read', 'p2'], unknown:['Unknown ID', 'p3'], dup:['Duplicate', 'p1'], dir:['Direction', 'idle'] };

  function list(){ var L = VIS.items(); return ST.kind === 'all' ? L : L.filter(function(i){ return i.kind === ST.kind; }); }
  function kindOf(k){ return KIND[k] ? k : 'all'; }   /* unknown ?kind= values fall back to everything */
  function listUrl(){ return location.pathname + (ST.kind !== 'all' ? '?kind=' + ST.kind : ''); }

  /* ── step 1 · overview: what is waiting, nothing opened yet ─────── */
  function late(i){ return i.due < 0; }
  var VIC = {
    damage:'<path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    read:'<path d="M4 8V5.5A1.5 1.5 0 015.5 4H8M16 4h2.5A1.5 1.5 0 0120 5.5V8M20 16v2.5a1.5 1.5 0 01-1.5 1.5H16M8 20H5.5A1.5 1.5 0 014 18.5V16"/><path d="M8 9.5h5M8 12h8M8 14.5h6"/>',
    unknown:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.2a2.5 2.5 0 014.8.9c0 1.7-2.4 2.2-2.4 3.6M12 17v.2"/>',
    dup:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0014.5 4h-9A1.5 1.5 0 004 5.5v9A1.5 1.5 0 005.5 16H8"/>',
    dir:'<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>'
  };
  function vic(k, cls){ return '<span class="' + (cls || 'vrc-ic') + '" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' + (VIC[k] || VIC.read) + '</svg></span>'; }
  function tone(i){ return i.kind === 'damage' ? 'gap' : i.conf >= 90 ? 'ok' : i.conf >= 70 ? 'p2' : 'p1'; }
  /* one queue card: kind tile + ID · what the engine saw · its confidence against the auto-accept line · where and when */
  var ICAM = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5A1.5 1.5 0 014.5 7H7l1.6-2.2h6.8L17 7h2.5A1.5 1.5 0 0121 8.5v9a1.5 1.5 0 01-1.5 1.5h-15A1.5 1.5 0 013 17.5z"/><circle cx="12" cy="12.8" r="3.4"/></svg>', ICLK = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  function card(i){
    var due = late(i) ? 'p1' : i.due < 15 ? 'p2' : '', dmg = i.kind === 'damage', t = tone(i);
    return '<button type="button" class="iqc vrc c-' + CK[i.kind] + '" role="listitem" data-open="' + i.key + '">' +
      '<span class="vrc-top">' + vic(i.kind) + '<span class="vrc-id"><b>' + R.uldId(i.id) + '</b><span>' + TAG[i.kind][0] + ' · ' + R.esc(R.zoneName(i.zone)) + '</span></span></span>' +
      '<span class="vrc-what"><span class="vrc-note" title="' + R.esc(i.note) + '">' + R.esc(i.note) + '</span>' +
        '<span class="vrc-meta"><span>' + ICAM + i.cam + '</span><span>' + ICLK + R.ago(i.min) + '</span></span></span>' +
      '<span class="vrc-cf"><span class="k">' + (dmg ? 'AI confidence' : 'Read confidence') + '</span><b class="' + t + '">' + i.conf + '%</b>' +
        '<span class="vrc-bar" aria-hidden="true"><i class="' + t + '" style="width:' + i.conf + '%"></i>' + (dmg ? '' : '<s style="left:' + M.models.autoAccept + '%"></s>') + '</span></span>' +
      (i.urgent ? '<span class="vrc-urg"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/></svg><span>' + R.esc(i.urgency) + '</span></span>' : '') +
      '<span class="vrc-foot"><span class="vrc-due ' + due + '">' + R.esc(i.dueLabel) + '</span><span class="go">Review <i>→</i></span></span></button>';
  }
  function chip(k){ return '<span class="vtag cchip c-' + CK[k] + '">' + (k === 'damage' ? '✦ ' : '') + TAG[k][0] + '</span>'; }
  function renderOverview(){
    var all = VIS.items(), L = list(), first = L[0];
    var tile = function(k, label, G){
      var od = G.filter(late).length, nx = G[0];
      return '<button type="button" class="itile' + (k === 'all' ? ' all' : ' c-' + CK[k]) + (ST.kind === k ? ' on' : '') + '" data-kind="' + k + '" aria-pressed="' + (ST.kind === k) + '">' +
        '<span class="tl">' + label + '</span><b>' + G.length + '</b>' +
        '<span class="ts' + (od ? ' p1' : '') + '">' + (!G.length ? 'Nothing waiting' : od ? od + ' overdue' : 'Next: ' + R.esc(nx.dueLabel.charAt(0).toLowerCase() + nx.dueLabel.slice(1))) + '</span></button>';
    };
    var D = VIS.decided;
    $('ov').innerHTML = '<header class="iov-h"><div><h2 id="h-ov">Vision Review</h2><p class="vq-sub">For a person to confirm before the record changes</p></div>' +
        (first ? '<button type="button" class="abtn prim istart" data-open="' + first.key + '" title="' + R.esc(String(R.uldId(first.id) + ' · ' + KIND[first.kind].label).replace(/<[^>]+>/g, '')) + '"><span>Start next review →</span></button>' : '') + '</header>' +
      '<div class="iov-k">' + tile('all', 'To review', all) + VIS.KINDS.map(function(k){ return tile(k.k, k.label, all.filter(function(i){ return i.kind === k.k; })); }).join('') + '</div>' +
      '<div class="iov-bar"><span><b>' + L.length + '</b> ' + (ST.kind === 'all' ? 'items' : KIND[ST.kind].label.toLowerCase()) + ' · most urgent first</span>' +
        (ST.kind !== 'all' ? '<button type="button" class="lnk" data-kind="all">Show all</button>' : '') + '</div>' +
      '<div class="iov-t">' + (L.length ? '<div class="icards vrcards" role="list">' + L.map(function(i){ return card(i);
        }).join('') + '</div>' :
        '<div class="iq-empty big"><b>Queue clear</b><span>Nothing for ' + (ST.kind === 'all' ? 'anyone' : KIND[ST.kind].label.toLowerCase()) + ' to decide right now.</span></div>') + '</div>' +
      (D.length ? '<details class="vq-done"><summary>Decided this session · <b>' + D.length + '</b></summary>' +
        D.slice().reverse().map(function(d){ return '<div><span class="mono">' + R.uldId(d.id) + '</span><span>' + R.esc(d.what) + '</span></div>'; }).join('') + '</details>' : '');
  }
  function open(key){
    ST.sel = key; ST.mode = 'rev'; ST.frame = 1;
    var i = current(); if (!i) return back();
    if (ST.kind !== 'all' && i.kind !== ST.kind) ST.kind = 'all';   /* deep link to an item outside the filter: step through everything */
    UI.hist('?uld=' + i.id + (ST.kind !== 'all' ? '&kind=' + ST.kind : ''), 1);
    render(); window.scrollTo(0, 0);
  }
  function back(){
    if (UI.histBack()) return;   /* opened from the list: Back returns to it through history */
    ST.mode = 'list'; ST.sel = null;
    UI.hist(listUrl());
    render();
  }

  /* ── evidence ────────────────────────────────────────────────────── */
  function current(){ return VIS.items().filter(function(i){ return i.key === ST.sel; })[0]; }
  function renderEvidence(i){
    if (!i){ $('ev').innerHTML = '<div class="ve-empty"><b>Nothing selected</b><span>The queue is clear — every detection has a decision.</span></div>'; return; }
    var u = i.uld && byId(i.uld), ocr = M.models.ocr, dmg = M.models.dmg;
    var base = { id:i.id, pallet:i.pallet, cam:i.cam, caption:clock(i.min) + ' ' + SHELL.tz() + ' · ' + R.zoneName(i.zone) };
    var big, frames = '', cells;
    if (i.kind === 'dup'){
      big = '<div class="dup2"><figure>' + R.still(Object.assign({}, base, { conf:i.conf })) + '<figcaption><b>Sighting A</b> · ' + i.cam + ' · ' + R.zoneName(i.zone) + ' · ' + clock(i.min) + '</figcaption></figure>' +
        '<figure>' + R.still(Object.assign({}, base, { cam:i.cam2, conf:88, frame:1.2, caption:clock(i.min) + ' ' + SHELL.tz() + ' · ' + R.zoneName(i.zone2) })) + '<figcaption><b>Sighting B</b> · ' + i.cam2 + ' · ' + R.zoneName(i.zone2) + ' · 40 s later</figcaption></figure></div>';
      cells = [['Sighting A', i.cam, R.zoneName(i.zone) + ' · ' + clock(i.min)], ['Sighting B', i.cam2, R.zoneName(i.zone2) + ' · 40 s later'], ['Gap', '40 s · 1.6 km', 'model ' + ocr]];
    } else {
      var o = Object.assign({}, base, { conf:i.kind === 'damage' ? 95 : i.conf, ai:i.kind === 'damage' ? i.conf : null, dir:i.kind === 'dir' ? (ST.frame < 1 ? 'in' : ST.frame > 1 ? 'out' : '?') : null, frame:ST.frame });
      big = '<figure class="vbig">' + R.still(o) + '</figure>';
      frames = '<div class="frames" role="group" aria-label="Frames">' + [[.75, 'before', '−2 s'], [1, 'at detection', '0 s'], [1.25, 'after', '+2 s']].map(function(f){
        return '<button type="button" class="fr' + (ST.frame === f[0] ? ' on' : '') + '" data-fr="' + f[0] + '">' + R.still(Object.assign({}, o, { frame:f[0], cam:'', caption:f[2] })) + '<span><b>' + f[1] + '</b><em>' + f[2] + '</em></span></button>';
      }).join('') + '</div>';
      cells = [['Camera', i.cam, R.zoneName(i.zone)], ['Detected', clock(i.min) + ' ' + SHELL.tz(), R.ago(i.min)], ['Confidence', i.conf + '%', 'model ' + (i.kind === 'damage' ? dmg : ocr)]];
    }
    var title = ({ damage:'AI damage candidate', read:'Low-confidence ID read', unknown:'Unknown ID', dup:'Duplicate sighting', dir:'Direction unclear' })[i.kind];
    var L = list(), pos = L.findIndex(function(x){ return x.key === i.key; });
    $('ev').innerHTML = '<header class="ihd vrh">' +
        '<button type="button" class="iback" data-nav="back" aria-label="All items" title="All items · Esc"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>' +
        vic(i.kind, 'vrc-ic vrh-ic') + '<div class="ihd-m"><div class="ihd-1"><h2 id="h-e" class="ihd-id">' + (u ? R.uldLink(u.id) : R.uldId(i.id)) + '</h2>' + chip(i.kind) +
            (u ? R.serv(u.serv) + R.sb(u.ops === 'Unknown' ? 'Unknown (missing)' : u.ops, R.opsCls[u.ops]) : '<span class="wt">Not in the registry</span>') + '</div>' +
          '</div>' +
        '<div class="ihd-a">' + (u ? '<a class="abtn" href="uld-detail.html?id=' + u.id + '">Open ULD 360° →</a>' : '') +
          '<span class="ipager"><button type="button" data-nav="prev" aria-label="Previous item" title="Previous item · K"' + (pos > 0 ? '' : ' disabled') + '>‹</button>' +
            '<span>' + (pos + 1) + ' <i>of</i> ' + L.length + '</span>' +
            '<button type="button" data-nav="next" aria-label="Next item" title="Next item · J"' + (pos < L.length - 1 ? '' : ' disabled') + '>›</button></span></div></header>' +
      '<div class="pbody ve-b"><div class="vr-strip vr-facts"><div class="w"><span>Detection</span><b>' + title + '</b><em>' + (u ? R.esc(u.type + ' · owner ' + u.owner) : 'not in the registry') + '</em></div>' +
        cells.map(function(m){ return '<div><span>' + m[0] + '</span><b>' + R.esc(m[1]) + '</b><em>' + R.esc(m[2]) + '</em></div>'; }).join('') + '</div>' +
      '<div class="ve-img' + (frames ? ' has-film' : '') + '">' + big + (frames ? '<div class="ve-film"><span class="lbl">Frames</span>' + frames + '</div>' : '') + '</div>' +
      history(i, u) +
      '<p class="vnote">Synthetic still for the prototype — real evidence comes from the camera platform; people in frame are blurred.</p></div>';
  }

  /* context for the decision: where this unit was seen recently */
  function history(i, u){
    var E = u ? M.eventsFor(u).slice(0, 5) : [];
    return '<section class="ve-sec vhist"><h4>' + (u ? 'This ULD recently' : 'History') + '</h4>' + (E.length ? R.timeline(E, { compact:true, evBtn:false }) : '<div class="empty">No history — this ID is not in the registry.</div>') + '</section>';
  }

  /* ── decision ────────────────────────────────────────────────────── */
  function btn(action, key, label, cls, sub, off){
    return '<button class="dbtn ' + (cls || '') + '" type="button" data-act="' + action + '"' + (off ? ' disabled' : '') + '><kbd>' + key + '</kbd><b>' + label + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + '</button>';
  }
  function unitCard(u){
    if (!u) return '';
    var v = ULDACT.verdict(u);
    return '<div class="ucard"><span class="lbl">Registry match</span><div class="ur1">' + R.uldLink(u.id) + '<span class="mute">' + u.type + ' · owner ' + u.owner + '</span></div>' +
      '<div class="ur2">' + R.serv(u.serv) + R.sb(u.ops, R.opsCls[u.ops]) + '<span class="mute">' + R.zoneName(u.zone) + '</span></div>' +
      '<div class="ur3 ' + (v.ok ? 'ok' : v.busy ? 'busy' : 'no') + '">' + (v.ok ? '✓ Allocatable' : v.busy ? 'In use' : 'Not allocatable') + ' — ' + R.esc(v.ok ? (v.warn || 'nothing holding it') : v.why) + '</div></div>';
  }
  function renderDecision(i){
    if (!i){ $('dec').innerHTML = '<div class="pbody"><p class="note">Pick an item from the queue.</p></div>'; return; }
    var u = i.uld && byId(i.uld), K = KIND[i.kind], says = '', acts = '';
    if (i.kind === 'read'){
      says = '<div class="says"><span class="lbl">The AI read</span><b class="big">' + R.uldId(i.id) + '</b><span class="chip ' + (i.conf >= 70 ? 'p2' : 'gap') + '">' + i.conf + '%</span>' +
        '<p>' + R.esc(i.note) + '. Below the ' + M.models.autoAccept + '% auto-accept band, so a person decides.</p>' +
        (i.alts.length ? '<span class="lbl">Other candidates</span><ul class="alts">' + i.alts.map(function(a){ return '<li><span class="mono">' + R.uldId(a.id) + '</span><span>' + a.conf + '%</span><span class="' + (a.known ? 'ok' : 'mute') + '">' + (a.known ? 'registered' : 'not registered') + '</span></li>'; }).join('') + '</ul>' : '') + '</div>' + unitCard(u);
      acts = btn('confirm', 'A', 'Confirm read', 'prim', 'the image shows ' + R.uldId(i.id)) + (VIS.correctOptions(i).length ? btn('correct', 'C', 'Correct to another ID…', '', 'attach to the unit really in the image') : btn('correct', 'C', 'Correct to another ID', '', 'no candidate is a registered ID — scan the label instead', true)) +
        btn('scan', 'S', 'Unreadable — request a scan', '', 'a ramp agent scans the label') + btn('notuld', 'N', 'Not a ULD…', 'danger', 'discard the detection');
    }
    if (i.kind === 'damage'){
      var f = u && u.flight && M.flightByNo[u.flight];
      says = '<div class="says"><span class="lbl">The AI suggests</span><b class="big">' + R.esc(i.part.charAt(0).toUpperCase() + i.part.slice(1)) + '</b><span class="chip gap">✦ ' + i.conf + '%</span>' +
        '<div class="sugg"><span>Component <b>' + i.comp + '</b></span><span>Severity <b>' + i.sev + '</b></span><span class="mute">suggested — you decide</span></div>' +
        '<p>Serviceability stays <b>Serviceable</b> until you decide. Confirming moves it to quarantine and opens a work order.</p>' +
        (f ? '<div class="warnbox">⏱ On <b>' + f.no + '</b> departing in ' + R.mins(f.t) + ' — if you confirm, it must come off the flight.</div>' : '') + '</div>' + unitCard(u);
      acts = btn('confirm', 'A', 'Confirm damage…', 'prim', 'quarantine + work order') + btn('within', 'W', 'Within limits…', '', 'real but acceptable — stays serviceable') +
        btn('reject', 'R', 'Reject — false positive…', 'danger', 'no damage in the image');
    }
    if (i.kind === 'unknown'){
      says = '<div class="says"><span class="lbl">The camera read</span><b class="big">' + R.uldId(i.id) + '</b><span class="chip ' + (i.conf >= 90 ? 'ok' : i.conf >= 70 ? 'p2' : 'gap') + '">' + i.conf + '%</span>' +
        '<p>This ID is <b>not in the registry</b> — ' + R.esc(i.note) + '.</p>' +
        (i.near.length ? '<span class="lbl">Registered IDs one character away</span><ul class="alts">' + i.near.map(function(n){ return '<li>' + R.uldLink(n.id) + '<span>' + R.zoneName(n.zone) + '</span><span class="ok">registered</span></li>'; }).join('') + '</ul>' : '') + '</div>';
      acts = (i.near.length ? btn('existing', 'E', 'It is ' + R.uldId(i.near[0].id) + '…', 'prim', 'the camera misread a registered unit') : '') +
        btn('register', 'G', 'Register as a new ULD →', i.near.length ? '' : 'prim', 'opens the form filled from this read') + btn('notuld', 'N', 'Not a ULD…', 'danger', 'discard the detection');
    }
    if (i.kind === 'dup'){
      says = '<div class="says"><span class="lbl">Same ID, two places</span><b class="big">' + R.uldId(i.id) + '</b>' +
        '<p>Read at <b>' + i.cam + '</b> and <b>' + i.cam2 + '</b> within 40 s, 1.6 km apart — one sighting is wrong. Allocation is blocked until you decide.</p></div>' + unitCard(u);
      acts = btn('a', '1', 'Sighting A is this unit…', 'prim', i.cam + ' · ' + R.zoneName(i.zone)) + btn('b', '2', 'Sighting B is this unit…', '', i.cam2 + ' · ' + R.zoneName(i.zone2)) +
        btn('clone', 'L', 'Possible cloned label', '', 'raise an inspection; stays blocked');
    }
    if (i.kind === 'dir'){
      says = '<div class="says"><span class="lbl">Movement</span><b class="big">Direction unclear</b><span class="chip p2">' + i.conf + '%</span><p>' + R.esc(i.note) + '. Step through the frames, then choose.</p></div>' + unitCard(u);
      acts = btn('in', 'I', 'Entering ' + R.zoneName(i.zone), 'prim') + btn('out', 'O', 'Leaving ' + R.zoneName(i.zone)) + btn('unknown', 'M', 'Can’t tell — record a manual move…', '', 'mobile / manual fallback');
    }
    var Q = ({ damage:'Is there real damage here?', read:'Is this the right ID?', unknown:'Which ULD is this?', dup:'Which sighting is really this unit?', dir:'Was it entering or leaving?' })[i.kind];
    var bar = '<div class="cbar vd-cf ' + tone(i) + '"><div class="cbar-t"><span>' + (i.kind === 'damage' ? 'AI confidence' : 'Read confidence') + '</span><b>' + i.conf + '%</b></div>' +
      '<div class="cbar-b"><i class="' + (i.kind === 'damage' ? 'gap' : i.conf >= 90 ? 'ok' : i.conf >= 70 ? 'p2' : 'p1') + '" style="width:' + i.conf + '%"></i>' + (i.kind === 'damage' ? '' : '<s style="left:' + M.models.autoAccept + '%" title="auto-accept at ' + M.models.autoAccept + '%"></s>') + '</div>' +
      '<span class="cbar-n">' + (i.kind === 'damage' ? 'AI damage is never accepted automatically — a person always decides' : 'auto-accepted at ' + M.models.autoAccept + '% — below that a person decides') + '</span></div>';
    $('dec').innerHTML = '<header><h2>Decision</h2><span class="whotag">' + TAG[i.kind][0] + '</span></header><div class="pbody vd-b">' +
      bar + '<div class="vq-q">' + Q + '</div>' + says +
      '<div class="dacts"><span class="lbl">Your answer</span>' + acts + '</div>' +
      '<label class="auto"><input type="checkbox" id="auto"' + (ST.auto ? ' checked' : '') + '> Open the next item after a decision</label></div>';
  }

  function render(){
    var i = ST.mode === 'rev' && current();
    if (ST.mode === 'rev' && !i) ST.mode = 'list';
    $('ov').hidden = !!i; $('vr').hidden = !i;
    if (i){ renderEvidence(i); renderDecision(i); } else renderOverview();
  }

  /* ── deciding ────────────────────────────────────────────────────── */
  function decide(action){
    var i = current(); if (!i) return;
    var map = { within:'reject' };                      /* "within limits" is a reject with that reason */
    var L = list(), idx = L.map(function(x){ return x.key; }).indexOf(i.key);
    VIS.decide(i, map[action] || action, function(t, m){
      var next = list()[Math.min(idx, list().length - 1)];
      if (ST.auto && next) open(next.key); else back();
      UI.toast(t, m); paintBadge();
    });
  }
  function move(d){
    var L = list(), idx = L.map(function(x){ return x.key; }).indexOf(ST.sel);
    var n = L[Math.max(0, Math.min(L.length - 1, idx + d))]; if (n && n.key !== ST.sel) open(n.key);
  }
  function paintBadge(){
    var nb = document.querySelector('.nv-i[data-href="vision-review.html"] .nb'), n = VIS.count();
    if (nb){ nb.textContent = n; nb.hidden = !n; }
  }

  $('vr').addEventListener('click', function(e){
    var nv = e.target.closest('[data-nav]'); if (nv) return nv.dataset.nav === 'back' ? back() : move(nv.dataset.nav === 'next' ? 1 : -1);
    var f = e.target.closest('[data-fr]'); if (f){ ST.frame = +f.dataset.fr; return renderEvidence(current()); }
    var a = e.target.closest('[data-act]'); if (a) return decide(a.dataset.act);
  });
  $('ov').addEventListener('click', function(e){
    var k = e.target.closest('[data-kind]'); if (k){ ST.kind = ST.kind === k.dataset.kind ? 'all' : k.dataset.kind; UI.hist(listUrl()); return renderOverview(); }
    var o = e.target.closest('[data-open]'); if (o) open(o.dataset.open);
  });
  $('vr').addEventListener('change', function(e){ if (e.target.id === 'auto') ST.auto = e.target.checked; });
  var KEYS = { a:'confirm', c:'correct', s:'scan', n:'notuld', w:'within', r:'reject', e:'existing', g:'register', '1':'a', '2':'b', l:'clone', i:'in', o:'out', m:'unknown' };
  document.addEventListener('keydown', function(e){
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey || $('modal')) return;
    if (ST.mode !== 'rev') return;
    if (e.key === 'Escape') return back();
    var k = e.key.toLowerCase();
    if (k === 'j' || k === 'arrowdown'){ e.preventDefault(); return move(1); }
    if (k === 'k' || k === 'arrowup'){ e.preventDefault(); return move(-1); }
    if (KEYS[k] && $('dec').querySelector('[data-act="' + KEYS[k] + '"]:not([disabled])')){ e.preventDefault(); decide(KEYS[k]); }
  });

  /* deep links from other screens: ?uld=<id> or ?kind=damage */
  ST.kind = kindOf(P.get('kind'));
  var hit = P.get('uld') && VIS.items().filter(function(i){ return i.id === P.get('uld').toUpperCase(); })[0];
  if (hit) open(hit.key); else render();
  window.addEventListener('load', paintBadge);
  /* browser Back / Forward inside the module */
  UI.onPop(function(Q){ ST.kind = kindOf(Q.get('kind')); var h = Q.get('uld') && VIS.items().filter(function(i){ return i.id === Q.get('uld').toUpperCase(); })[0]; if (h) return open(h.key); back(); });
})();
