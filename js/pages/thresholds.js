/* Thresholds Management — the numbers the rules run on. ULD Registry frame:
   tabs by area with counts (+ "Waiting for sign-off"), search + a "Used by"
   dropdown, a table of settings (value · default · status), and the setting
   docked on the right on click: slider + number, the safe range, what the new
   value would change today, sign-off and history. Saving takes a reason; the
   value then applies on every page (js/persist.js · js/priority.js). */
(function(){
  var M = window.MOCK, $ = function(id){ return document.getElementById(id); };
  var P = new URLSearchParams(location.search);
  var ST = { k:'all', used:'', q:'', sel:null };
  var NOW = Date.now(), MIN = 60000, HR = 3600e3, ME = 'Master Admin';
  var D = M.thrDefs, BY = {}; D.forEach(function(d){ BY[d.k] = d; });
  var DRAFT = null;   /* { k, v } */
  var AREA = { vision:['Camera reads', 'ai'], location:['Location & dwell', 'loc'], alerts:['Alert response', 'missing'], repair:['Repair & cost', 'approval'], kpi:['Dashboard & KPI norms', 'review'] };
  var TABS = [['all', 'All settings'], ['vision'], ['location'], ['alerts'], ['repair'], ['kpi'], ['pending', 'Waiting for sign-off', 'p2']];

  var val = function(d){ return M.thrVals[d.k] != null ? M.thrVals[d.k] : d.def; };
  var signed = function(d){ var s = M.thrSigned[d.k]; return s && s.v === undefined ? (val(d) === d.def ? s : null) : s && s.v === val(d) ? s : null; };
  function status(d){ return signed(d) ? ['Signed off', 'ok'] : val(d) !== d.def ? ['Changed · not signed off', 'p3'] : ['Default · waiting for sign-off', 'p2']; }
  function fmt(d, v){ return d.unit === '₹' ? '₹' + Number(v).toLocaleString('en-IN') : d.unit === 'min' && v >= 120 ? R.dur(v / 60) + ' (' + v + ' min)' : v + (d.unit === '%' ? '%' : ' ' + d.unit); }
  function inTab(d, k){ return k === 'all' || (k === 'pending' ? !signed(d) : d.area === k); }
  /* search ignores case and spaces, and also finds the area and the screens using it */
  function pool(noUsed, noTab){
    var q = ST.q.replace(/\s+/g, '').toLowerCase();
    return D.filter(function(d){ return (noTab || inTab(d, ST.k)) && (noUsed || !ST.used || d.used.indexOf(ST.used) >= 0) && (!q || (d.label + d.what + AREA[d.area][0] + d.used.join('')).replace(/\s+/g, '').toLowerCase().indexOf(q) >= 0); });
  }
  function list(){ return pool(); }

  /* what a value would change, from the live record */
  function impact(d, v){
    var U = M.ulds;
    if (d.k === 'dwell'){ var n = U.filter(function(u){ return u.serv === 'Serviceable' && u.ops === 'Available' && u.flags.indexOf('Missing') < 0 && u.dwellH >= v; }).length; return n + ' available unit' + (n === 1 ? '' : 's') + ' idle for ' + v + ' h or more right now'; }
    if (d.k === 'missing'){ var m = U.filter(function(u){ return u.lastSeenMin && u.lastSeenMin >= v * 60; }).length; return m + ' unit' + (m === 1 ? '' : 's') + ' not seen for ' + v + ' h or more'; }
    if (d.k === 'repairSla'){ var W = (M.workOrders || []).filter(function(w){ return !w.releasedAt && !w.writtenOff && window.WSH && WSH.ageH(w) > v; }).length; return W + ' open work order' + (W === 1 ? '' : 's') + ' already older than ' + v + ' h'; }
    if (d.k === 'ownerCost'){ var A = (M.workOrders || []).filter(function(w){ return !w.releasedAt && !w.writtenOff && window.WSH && w.parts && WSH.cost(w).total > v; }).length; return A + ' work order' + (A === 1 ? '' : 's') + ' in the shop cost more than ' + fmt(d, v); }
    if (d.k === 'autoAccept' || d.k === 'reviewFrom'){ var rv = (M.reviews || []).filter(function(r){ return r.conf != null; }), a = d.k === 'autoAccept' ? v : val(BY.autoAccept), lo = d.k === 'reviewFrom' ? v : val(BY.reviewFrom);
      var w = rv.filter(function(r){ return r.conf >= lo && r.conf < a; }).length; return w + ' of the ' + rv.length + ' reads waiting today fall between ' + lo + '% and ' + a + '%' + (d.k === 'autoAccept' && v !== val(d) ? ' with this band' : ''); }
    if (/^(crit|high|med)(Ack|Res)$/.test(d.k)){ var p = { crit:'p1', high:'p2', med:'p3' }[d.k.replace(/(Ack|Res)$/, '')], ack = /Ack$/.test(d.k);
      var al = (M.alerts || []).filter(function(x){ return window.PRI && PRI.TYPES[x.type] && PRI.TYPES[x.type].sev === p && (ack ? !x.acked : true); });
      var late = al.filter(function(x){ return x.min > v; }).length; return al.length + ' open ' + R.esc(PRI.SEV[p]) + ' alert' + (al.length === 1 ? '' : 's') + (ack ? ' not acknowledged' : '') + ' · ' + late + ' would be over ' + v + ' min'; }
    if (d.k === 'kServ' || d.k === 'kUnserv'){ var g = U.filter(function(u){ return u.serv !== 'Condemned' && u.ops !== 'Retired'; }), s = g.filter(function(u){ return d.k === 'kServ' ? u.serv === 'Serviceable' : (u.serv === 'Unserviceable' || u.serv === 'Quarantine'); }).length, pc = Math.round(s / g.length * 1000) / 10;
      var bad = d.k === 'kServ' ? pc < v : pc > v; return 'Now ' + pc + '% — the tile would read ' + (bad ? 'amber' : 'normal'); }
    if (d.k === 'dashRefresh'){ var ph = Math.round(3600 / v); return 'The Dashboard re-reads its figures every ' + v + ' s — ' + ph + ' refreshes an hour on each open screen' + (v > 10 ? ' · slower than the 10 s target' : v < 10 ? ' · faster than the 10 s target, more load' : ' · the agreed target'); }
    if (d.k === 'kMissing'){ var mi = U.filter(function(u){ return u.flags.indexOf('Missing') >= 0; }).length; return 'Now ' + mi + ' missing — the tile would read ' + (mi >= v ? 'red' : mi >= 1 ? 'amber' : 'normal'); }
    return '';
  }

  /* ── render ─────────────────────────────────────────────────────── */
  function render(){
    if (!TABS.some(function(t){ return t[0] === ST.k; })) ST.k = 'all';
    var L = list(), B = pool(false, true), pend = D.filter(function(d){ return !signed(d); }).length, chg = D.filter(function(d){ return val(d) !== d.def; }).length;
    /* a setting that drops out of the list closes — unless it has an unsaved change */
    if (ST.sel && !(DRAFT && DRAFT.k === ST.sel) && !L.some(function(d){ return d.k === ST.sel; })) ST.sel = null;
    var tab = function(t){ var on = ST.k === t[0], n = B.filter(function(d){ return inTab(d, t[0]); }).length, lab = t[1] || AREA[t[0]][0];
      return '<button type="button" role="tab" class="rtab' + (on ? ' on' : '') + (t[2] && n ? ' ' + t[2] : '') + '" data-k="' + t[0] + '" aria-selected="' + on + '">' + lab + '<span class="n">' + n + '</span></button>'; };
    var uc = {}; pool(true).forEach(function(d){ d.used.forEach(function(u){ uc[u] = (uc[u] || 0) + 1; }); });   /* counts follow the tab and the search */
    if (ST.used && !uc[ST.used]) uc[ST.used] = 0;   /* keep the chosen screen in the list, at 0, so the filter stays visible */
    $('ov').innerHTML = '<header><h2 id="h-ov">Thresholds Management</h2><span class="hint">' + D.length + ' settings · ' + chg + ' changed from default · ' + pend + ' waiting for sign-off</span><span class="sp"></span>' +
        '<button type="button" class="abtn" data-x="csv">Export CSV</button></header>' +
      '<div class="pbody reg-body">' +
        '<div class="rtabs" role="tablist" aria-label="Area">' + TABS.map(tab).join('') + '</div>' +
        '<div class="rbar"><label class="bigsearch" title="Search settings"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>' +
            '<input id="th-q" type="search" placeholder="Search settings — dwell, SLA, confidence…" autocomplete="off" aria-label="Search settings" value="' + R.esc(ST.q) + '"></label>' +
          '<div class="rfil"><label class="rf' + (ST.used ? ' on' : '') + '"><span class="sr">Used by</span><select id="th-used" aria-label="Used by"><option value="">Used by: any screen</option>' +
            Object.keys(uc).sort().map(function(u){ return '<option value="' + R.esc(u) + '"' + (ST.used === u ? ' selected' : '') + '>' + R.esc(u) + ' (' + uc[u] + ')</option>'; }).join('') + '</select></label>' +
            (ST.used || ST.q || ST.k !== 'all' ? '<button class="rclear" type="button" data-x="clear">Clear all</button>' : '') + '</div></div>' +
        '<div class="tblwrap" id="tblwrap">' + table(L) + '</div>' +
        '<div class="pager" id="th-pager"><span>' + L.length + ' setting' + (L.length === 1 ? '' : 's') + ' · a change applies on every screen at its next page load</span></div>' +
      '</div>';
    panel();
  }
  function table(L){
    if (!L.length) return '<div class="nores"><h3>No setting matches</h3><p>Try another word, or clear the filters.</p><button class="abtn" type="button" data-x="clear">Clear all filters</button></div>';
    var last = {}; (M.thrLog || []).forEach(function(l){ if (!last[l.key] || l.at > last[l.key].at) last[l.key] = l; });
    return '<table class="tbl reg-tbl th-tbl"><thead><tr><th>Setting</th><th class="r">Value</th><th class="r">Default</th><th>Used by</th><th>Status</th><th>Last changed</th></tr></thead><tbody>' +
      L.map(function(d){
        var s = status(d), v = val(d), a = AREA[d.area], l = last[d.k];
        return '<tr data-t="' + d.k + '"' + (d.k === ST.sel ? ' class="sel"' : '') + '>' +
          '<td><span class="lo"><i class="dot c-' + a[1] + '"></i><b>' + R.esc(d.label) + '</b></span><span class="sub">' + R.esc(d.what) + '</span></td>' +
          '<td class="r"><b class="mono' + (v !== d.def ? ' chgv' : '') + '">' + fmt(d, v) + '</b></td>' +
          '<td class="r mono mute">' + fmt(d, d.def) + '</td>' +
          '<td class="usedby">' + d.used.map(R.esc).join(', ') + '</td>' +
          '<td>' + R.sb(s[0], s[1]) + '</td>' +
          '<td>' + (l ? R.ago((NOW - l.at) / MIN) + '<span class="sub">' + R.esc(l.who) + '</span>' : '<span class="mute">never</span>') + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  var X = '<button class="xbtn" type="button" data-x="close" aria-label="Close" title="Close · Esc"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6L6 18M6 6l12 12"/></svg></button>';
  function row(k, v, sub){ return '<div class="ir"><span class="ik">' + k + '</span><span class="iv">' + v + (sub ? '<i>' + sub + '</i>' : '') + '</span></div>'; }
  function panel(){
    var box = $('th-det'), d = ST.sel && BY[ST.sel];
    $('threg').classList.toggle('with-insp', !!d); box.hidden = !d;
    if (!d){ box.innerHTML = ''; return; }
    var cur = val(d), v = DRAFT && DRAFT.k === d.k ? DRAFT.v : cur, dirty = v !== cur, s = status(d), sg = signed(d), a = AREA[d.area];
    var st = dirty ? 'busy' : s[1] === 'ok' ? 'ok' : 'busy';
    var hist = (M.thrLog || []).filter(function(l){ return l.key === d.k; }).sort(function(x, y){ return y.at - x.at; }).slice(0, 6);
    var pos = (v - d.min) / (d.max - d.min) * 100, dpos = (d.def - d.min) / (d.max - d.min) * 100;
    box.innerHTML = '<header class="ih v-' + st + '"><div><div class="iid">' + R.esc(d.label) + '</div><div class="isub">' + a[0] + ' · used by ' + d.used.length + ' screen' + (d.used.length > 1 ? 's' : '') + '</div></div>' + X + '</header>' +
      '<div class="ibody">' +
        '<div class="ichips"><span class="vtag cchip c-' + a[1] + '">' + a[0] + '</span>' + R.sb(s[0], s[1]) + '</div>' +
        '<p class="tdoes">' + R.esc(d.what) + '.</p>' +
        '<section class="isec tval"><h4>Value</h4>' +
          '<div class="tbig"><b class="mono">' + fmt(d, v) + '</b>' + (dirty ? '<span class="was">was ' + fmt(d, cur) + '</span>' : v === d.def ? '<span class="was">default</span>' : '<span class="was">default ' + fmt(d, d.def) + '</span>') + '</div>' +
          '<div class="trange"><input id="th-r" type="range" min="' + d.min + '" max="' + d.max + '" step="' + d.step + '" value="' + v + '" aria-label="' + R.esc(d.label) + '" style="--p:' + pos + '%"><i class="tdef" style="left:' + dpos + '%" title="Default ' + fmt(d, d.def) + '"></i></div>' +
          '<div class="tends"><span>' + fmt(d, d.min) + '</span><label class="tnum fld"><input id="th-n" type="number" min="' + d.min + '" max="' + d.max + '" step="' + d.step + '" value="' + v + '" aria-label="Exact value"><span>' + (d.unit === '₹' ? '₹' : d.unit) + '</span></label><span>' + fmt(d, d.max) + '</span></div>' +
          (impact(d, v) ? '<div class="iverdict ' + (dirty ? 'busy' : 'ok') + ' timp"><i class="vi">' + (dirty ? '→' : '=') + '</i><div><b>' + (dirty ? 'With ' + fmt(d, v) : 'Today') + '</b><span>' + impact(d, v) + '</span></div></div>' : '') +
        '</section>' +
        '<section class="isec"><h4>Sign-off</h4>' + (sg ? row('Signed off', R.esc(sg.by), R.ago((NOW - sg.at) / MIN) + ' · ' + R.esc(sg.why || '')) : row('Signed off', '<b class="p2">Not yet</b>', v === d.def ? 'still the proposed default' : 'changed since the default — needs sign-off')) +
          row('Used by', d.used.map(R.esc).join(', ')) + row('Safe range', fmt(d, d.min) + ' – ' + fmt(d, d.max)) + '</section>' +
        (hist.length ? '<section class="isec"><h4>History</h4><ol class="iev">' + hist.map(function(l){ return '<li><span class="t">' + R.ago((NOW - l.at) / MIN) + '</span><span class="x">' + R.esc(l.what) + ' · ' + R.esc(l.to) + ' · ' + R.esc(l.who) + '</span></li>'; }).join('') + '</ol></section>' : '') +
      '</div>' +
      '<div class="iacts">' + (dirty ? '<button class="abtn prim" type="button" data-a="save">Save ' + fmt(d, v) + '</button><div class="irow"><button class="abtn" type="button" data-a="discard">Discard</button></div>' :
        (sg ? '' : '<button class="abtn prim" type="button" data-a="sign">Sign off ' + fmt(d, cur) + '</button>') +
        '<div class="irow">' + (cur !== d.def ? '<button class="abtn" type="button" data-a="reset">Back to default (' + fmt(d, d.def) + ')</button>' : '') + '<a class="abtn" href="../audit-log.html?q=' + encodeURIComponent(d.label) + '">History in Audit Trail →</a></div>') + '</div>';
  }
  function clamp(d, v){ v = Math.round(+v / d.step) * d.step; return Math.max(d.min, Math.min(d.max, isNaN(v) ? d.def : v)); }
  function log(d, what, from, to, reason, note){ (M.thrLog = M.thrLog || []).push({ at:Date.now(), who:ME, key:d.k, label:d.label, what:what, from:from, to:to, reason:reason, note:note || '' }); M.saveSoon && M.saveSoon(); }
  function setVal(d, v, reason, note, what){
    var from = fmt(d, val(d)); M.thrVals[d.k] = v; if (v === d.def) delete M.thrVals[d.k];
    delete M.thrSigned[d.k];
    log(d, what || 'Value changed', from, fmt(d, v), reason, note);
    M.applyThr && M.applyThr(); window.PRI && PRI.applyThr && PRI.applyThr();
    DRAFT = null; UI.toast('Saved · ' + d.label, fmt(d, v) + ' · applies on every screen at its next load · needs sign-off'); render();
  }
  function action(x){
    var d = BY[ST.sel]; if (!d) return;
    if (x === 'discard'){ DRAFT = null; return panel(); }
    if (x === 'save'){ var v = DRAFT.v, far = Math.abs(v - d.def) / (d.max - d.min) > .3;
      return UI.reason({ title:'Change ' + d.label, sub:'Used by ' + R.esc(d.used.join(', ')) + (far ? ' · <b>far from the default</b>' : ''), danger:far, from:fmt(d, val(d)), to:'<b>' + fmt(d, v) + '</b>',
        reasons:['Agreed with operations', 'Too many false alerts', 'Missing real problems', 'Contract or SLA changed', 'Trial for one week'], confirm:'Save',
        onConfirm:function(r, n){ setVal(d, v, r, n); } }); }
    if (x === 'reset') return UI.reason({ title:'Put ' + d.label + ' back to its default', from:fmt(d, val(d)), to:'<b>' + fmt(d, d.def) + '</b>', reasons:['Trial finished', 'Change didn’t help', 'Correction'], confirm:'Back to default',
      onConfirm:function(r, n){ setVal(d, d.def, r, n, 'Back to default'); } });
    if (x === 'sign') return UI.reason({ title:'Sign off ' + d.label, sub:'Confirms ' + fmt(d, val(d)) + ' is the agreed value — your name goes on it', from:fmt(d, val(d)) + (val(d) === d.def ? ' · default' : ' · changed'), to:'<b>' + fmt(d, val(d)) + ' · signed off</b>',
      reasons:['Agreed with operations', 'Matches the contract', 'Tested on the floor', 'Approved by the station manager'], confirm:'Sign off',
      onConfirm:function(r, n){ M.thrSigned[d.k] = { by:ME, at:Date.now(), why:r, v:val(d) }; log(d, 'Signed off', fmt(d, val(d)), fmt(d, val(d)) + ' · signed off', r, n); UI.toast('Signed off', d.label + ' · ' + fmt(d, val(d))); render(); } });
  }
  function select(k){
    if (DRAFT && DRAFT.k !== k){ UI.toast('Unsaved change', 'Save or discard ' + BY[DRAFT.k].label + ' first'); return; }
    ST.sel = k;
    $('tblwrap').querySelectorAll('tr.sel').forEach(function(x){ x.classList.remove('sel'); });
    var r = k && $('tblwrap').querySelector('tr[data-t="' + k + '"]'); if (r){ r.classList.add('sel'); r.scrollIntoView({ block:'nearest' }); }
    panel();
  }
  function csv(){
    var q = function(v){ v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var H = ['Setting', 'Area', 'Value', 'Default', 'Unit', 'Status', 'Used by'];
    var body = list().map(function(d){ return [d.label, AREA[d.area][0], val(d), d.def, d.unit, status(d)[0], d.used.join(' / ')].map(q).join(','); });
    var blob = new Blob(['﻿' + H.join(',') + '\n' + body.join('\n')], { type:'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'thresholds-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500);
    UI.toast('Exported', body.length + ' settings · ' + a.download);
  }

  /* live update while dragging, without rebuilding the slider under the pointer */
  function preview(v){
    var d = BY[ST.sel]; v = clamp(d, v); DRAFT = v === val(d) ? null : { k:d.k, v:v };
    var r = $('th-r'), n = $('th-n'), focus = document.activeElement === r ? 'r' : document.activeElement === n ? 'n' : null;
    if (focus === 'r'){
      var box = $('th-det'), cur = val(d), dirty = v !== cur;
      r.style.setProperty('--p', ((v - d.min) / (d.max - d.min) * 100) + '%'); n.value = v;
      box.querySelector('.tbig').innerHTML = '<b class="mono">' + fmt(d, v) + '</b>' + (dirty ? '<span class="was">was ' + fmt(d, cur) + '</span>' : '<span class="was">' + (v === d.def ? 'default' : 'default ' + fmt(d, d.def)) + '</span>');
      var t = box.querySelector('.timp'); if (t){ t.className = 'iverdict ' + (dirty ? 'busy' : 'ok') + ' timp'; t.innerHTML = '<i class="vi">' + (dirty ? '→' : '=') + '</i><div><b>' + (dirty ? 'With ' + fmt(d, v) : 'Today') + '</b><span>' + impact(d, v) + '</span></div>'; }
      return;
    }
    panel(); if (focus === 'n'){ var m = $('th-n'); m.focus(); }
  }
  $('threg').addEventListener('input', function(e){
    if (e.target.id === 'th-r') return preview(e.target.value);
    if (e.target.id === 'th-q'){ ST.q = e.target.value; $('tblwrap').innerHTML = table(list());
      var pg = $('th-pager').firstChild, n = list().length; if (pg) pg.textContent = pg.textContent.replace(/^\d+ settings?/, n + ' setting' + (n === 1 ? '' : 's'));
      clearTimeout(ST.qt); ST.qt = setTimeout(function(){ var f = $('th-q'), pos = f.selectionStart; render(); var g = $('th-q'); g.focus(); g.setSelectionRange(pos, pos); }, 450); }   /* then the counts */
  });
  $('threg').addEventListener('change', function(e){
    if (e.target.id === 'th-r'){ var kb = document.activeElement === e.target; panel(); if (kb) $('th-r').focus(); return; }   /* drag or key step finished: refresh the buttons, keep focus for the next arrow key */
    if (e.target.id === 'th-n') return preview(e.target.value);
    if (e.target.id === 'th-used'){ ST.used = e.target.value; render(); }
  });
  $('threg').addEventListener('click', function(e){
    var k = e.target.closest('button[data-k]'); if (k){ ST.k = k.dataset.k; return render(); }
    var tr = e.target.closest('tr[data-t]'); if (tr) return select(tr.dataset.t);
    var a = e.target.closest('[data-a]'); if (a) return action(a.dataset.a);
    var x = e.target.closest('[data-x]'); if (!x) return;
    if (x.dataset.x === 'csv') return csv();
    if (x.dataset.x === 'close'){ if (DRAFT) return UI.toast('Unsaved change', 'Save or discard it first'); return select(null); }
    if (x.dataset.x === 'clear'){ ST.k = 'all'; ST.used = ''; ST.q = ''; render(); }
  });
  document.addEventListener('keydown', function(e){
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey || $('modal')) return;
    if (e.key === 'Escape' && ST.sel){ if (DRAFT) return UI.toast('Unsaved change', 'Save or discard it first'); return select(null); }
    if (e.key !== 'j' && e.key !== 'k' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    var L = list(), i = L.findIndex(function(d){ return d.k === ST.sel; }), dd = e.key === 'j' || e.key === 'ArrowDown' ? 1 : -1;
    var n = i < 0 ? L[0] : L[Math.max(0, Math.min(L.length - 1, i + dd))]; if (n){ e.preventDefault(); select(n.k); }
  });
  window.addEventListener('beforeunload', function(e){ if (DRAFT){ e.preventDefault(); e.returnValue = ''; } });

  /* deep links: ?id=dwell · ?tab=pending|alerts|kpi… · ?used= · ?q= */
  if (P.get('tab')) ST.k = P.get('tab');
  if (P.get('used') && D.some(function(d){ return d.used.indexOf(P.get('used')) >= 0; })) ST.used = P.get('used');
  if (P.get('q')) ST.q = P.get('q');
  if (P.get('id') && BY[P.get('id')]) ST.sel = P.get('id');
  render();
})();
