/* Dashboard V2 — the customisable dashboard (29 Oct 2026).
   Same sections and data as the Dashboard (js/pages/dashboard.js draws them); this file only arranges them:
   Customise → move (drag, or ← ↑ ↓ → buttons), change width (Full · Wide · Half · Narrow), hide, add widgets
   from the catalogue (js/pages/dashboard-v2-widgets.js), Reset to default · Cancel · Save.
   The layout is rows on a 12-column grid: a row takes widgets until the next one does not fit, and the last
   widget in a row stretches to fill it, so a layout can never leave holes. Saved per user (browser storage). */
(function(){
  var $ = function(id){ return document.getElementById(id); };
  /* a widget marked off is not offered and not drawn (kept in the code to bring back) */
  var dash = $('dash'), W = (window.DASH_WIDGETS || []).filter(function(w){ return !w.off; }), WK = {}; W.forEach(function(w){ WK[w.k] = w; });
  var CORE = { kpi:'Live inventory', alerts:'Needs attention', loc:'ULD by zone', dwell:'Idle stock ageing', own:'Ownership & custody', rec:'Reconciliation', mnt:'Maintenance' };
  /* today's Dashboard is the default */
  var DEF = [{ id:'kpi', w:'full' }, { id:'loc', w:'wide' }, { id:'dwell', w:'narrow' }, { id:'alerts', w:'full' }, { id:'own', w:'narrow' }, { id:'rec', w:'narrow' }, { id:'mnt', w:'narrow' }];
  var SPAN = { full:12, wide:8, half:6, narrow:4 }, WN = [['full', 'Full'], ['wide', 'Wide · ⅔'], ['half', 'Half'], ['narrow', 'Narrow · ⅓']];
  var MAX = 16;
  var DESC = {
    kpi:'Fleet totals and status split', alerts:'Alerts, reviews and approvals to act on', loc:'Where the ULDs are, by place', dwell:'How long available ULDs have been idle',
    own:'Whose ULDs, and who holds them', rec:'Does the record match what was seen', mnt:'Repair flow, SLA and common damage',
    shift:'Moves, damage and alerts since the shift started', deps:'Next 6 flights and how many ULDs are loaded', vision:'Reads waiting for a person',
    cams:'Offline and degraded cameras, coverage', insp:'The inspector’s worklist', figure:'One figure with its trend line', status:'One big number for a status, area and owner',
    appr:'Requests waiting for a decision', xfer:'Open handovers and disputes', miss:'Missing units and where they were last seen'
  };
  /* a widget is offered only when the role can open the screen it leads to */
  var NEEDS = { appr:'approvals', xfer:'transfers', miss:'uld-list', shift:'alerts',deps:'flights', vision:'vision-review', cams:'cv-health', insp:'inspection', alerts:'alerts', rec:'reconciliation', mnt:'workshop' };
  var KEY = 'uld.dash2.' + ((window.SESSION && SESSION.user) || 'me').replace(/\s+/g, '-').toLowerCase();
  var clone = function(o){ return JSON.parse(JSON.stringify(o)); };
  var canOpen = function(k){
    if (!k) return true;
    var L = window.SESSION && SESSION.viewAs && window.menuFor ? menuFor(SESSION.viewAs) : null;
    return !L || L.indexOf(k) >= 0;
  };
  var canSee = function(id){ return canOpen(NEEDS[id] || NEEDS[(id.split('-')[0])]); };
  /* the choices a setting offers: only screens the role can open; a once-per-dashboard choice another widget already shows is taken */
  var choices = function(type, f, selfId){
    return f.options.filter(function(o){ return canOpen(o[2]); }).map(function(o){
      var taken = f.uniq && L.some(function(x){ return x.type === type && x.id !== selfId && x.cfg && x.cfg[f.k] === o[0]; });
      return { v:o[0], t:o[1], taken:taken };
    });
  };
  var free = function(w){ return !w.cfg || w.cfg.every(function(f){ return choices(w.k, f).some(function(o){ return !o.taken; }); }); };

  /* ── the layout ─────────────────────────────────────────────────── */
  var valid = function(it){ return it && SPAN[it.w] && (CORE[it.id] || (it.type && WK[it.type])); };
  var load = function(){
    var s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e){}
    return Array.isArray(s) && s.filter(valid).length ? s.filter(valid) : clone(DEF);
  };
  var L = load(), snap = null, editing = false, seq = 0;
  L.forEach(function(it){ var m = /-(\d+)$/.exec(it.id); if (m) seq = Math.max(seq, +m[1]); });

  var cols = function(){ var w = window.innerWidth; return w > 1300 ? 12 : w > 900 ? 2 : 1; };
  var spanOf = function(it, C){ return C === 12 ? SPAN[it.w] : C === 2 ? (it.w === 'full' || it.w === 'wide' ? 2 : 1) : 1; };
  /* rows: indexes of L, filled left to right */
  var rowsOf = function(C){
    var R2 = [], cur = [], acc = 0;
    L.forEach(function(it, i){ var s = spanOf(it, C); if (acc + s > C && cur.length){ R2.push(cur); cur = []; acc = 0; } cur.push(i); acc += s; });
    if (cur.length) R2.push(cur); return R2;
  };
  var titleOf = function(it){ var w = WK[it.type]; return CORE[it.id] || (w && w.title ? w.title(it.cfg || {}) : w ? w.t : it.id); };

  /* a new widget's card, in the Dashboard's panel style */
  function build(it){
    var w = WK[it.type], el = document.createElement('section');
    el.className = 'panel dw dw-' + it.type; el.dataset.wid = it.id; el.setAttribute('aria-labelledby', 'h-' + it.id);
    el.innerHTML = '<header class="ch"><div class="ch-t"><h2 id="h-' + it.id + '">' + R.esc(titleOf(it)) + '</h2></div></header><div class="pbody"></div>';
    try { w.render(el.querySelector('.pbody'), it.cfg || {}); } catch (e){ el.querySelector('.pbody').innerHTML = '<div class="dw-empty">This widget could not be drawn.</div>'; if (window.console) console.error(e); }
    return el;
  }
  function elOf(it){
    var el = dash.querySelector('[data-wid="' + it.id + '"]');
    if (!el && it.type) el = build(it);
    return el;
  }
  var rsT;
  function apply(){
    var keep = {}, C = cols();
    L.forEach(function(it){ var el = elOf(it); if (!el) return; keep[it.id] = 1; el.hidden = false; el.dataset.w = it.w; dash.appendChild(el); });
    [].slice.call(dash.querySelectorAll('[data-wid]')).forEach(function(el){
      if (keep[el.dataset.wid]) return;
      if (CORE[el.dataset.wid]) el.hidden = true; else { Charts.disposeIn(el); el.remove(); }
    });
    /* each row is filled exactly: the last widget in a row takes what is left */
    rowsOf(C).forEach(function(r){
      var used = 0;
      r.forEach(function(i, j){ var s = spanOf(L[i], C); if (j === r.length - 1) s = C - used; used += s;
        var el = dash.querySelector('[data-wid="' + L[i].id + '"]'); if (el){ el.style.gridArea = 'auto / auto / auto / span ' + s; el.dataset.fill = s > spanOf(L[i], C) ? '1' : ''; } });
    });
    if (editing) tools();
    /* charts take their new size (the ULD by zone chart also turns on its side when it gets narrow) */
    clearTimeout(rsT); rsT = setTimeout(function(){ window.dispatchEvent(new Event('resize')); }, 60);
  }
  var lastC = cols();
  window.addEventListener('resize', function(){ var C = cols(); if (C !== lastC){ lastC = C; apply(); } });

  /* ── edit mode ──────────────────────────────────────────────────── */
  var IC = {
    drag:'<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>',
    l:'<path d="M15 18l-6-6 6-6"/>', r:'<path d="M9 18l6-6-6-6"/>', u:'<path d="M18 15l-6-6-6 6"/>', d:'<path d="M6 9l6 6 6-6"/>',
    x:'<path d="M18 6L6 18M6 6l12 12"/>', cfg:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.65 1.65 0 004.6 15a1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009 4.6a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/>'
  };
  var ico = function(p){ return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  function tools(){
    var C = cols(), R2 = rowsOf(C), rowOf = {}; R2.forEach(function(r, ri){ r.forEach(function(i){ rowOf[i] = ri; }); });
    L.forEach(function(it, i){
      var el = dash.querySelector('[data-wid="' + it.id + '"]'); if (!el) return;
      var t = el.querySelector(':scope > .dv-tools');
      if (!t){ t = document.createElement('div'); t.className = 'dv-tools'; el.appendChild(t); }
      var nm = R.esc(titleOf(it)), w = WK[it.type];
      var b = function(k, label, off){ return '<button type="button" class="dv-tb" data-act="' + k + '" aria-label="' + label + ' · ' + nm + '" title="' + label + '"' + (off ? ' disabled' : '') + '>' + ico(IC[k]) + '</button>'; };
      t.innerHTML = '<span class="dv-h" title="Drag to move" aria-hidden="true">' + IC.drag + '</span><b class="dv-nm">' + nm + '</b><span class="sp"></span>' +
        b('l', 'Move left', i === 0) + b('u', 'Move up', rowOf[i] === 0) + b('d', 'Move down', rowOf[i] === R2.length - 1) + b('r', 'Move right', i === L.length - 1) +
        '<label class="dv-w"><span class="sr">Width</span><select data-act="w" aria-label="Width · ' + nm + '">' + WN.map(function(o){ return '<option value="' + o[0] + '"' + (o[0] === it.w ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
        /* alone in its row it stretches (no holes) — say so, the menu still shows the width it was given */
        (el.dataset.fill && C === 12 ? '<span class="dv-fill" title="Wider than chosen: nothing else fits beside it, so it fills the row">fills row</span>' : '') +
        (w && w.cfg ? b('cfg', 'Settings', false) : '') + b('x', 'Hide', false);
    });
  }
  function move(i, act){
    var C = cols(), R2 = rowsOf(C), ri = R2.findIndex(function(r){ return r.indexOf(i) >= 0; }), it = L[i], to = i;
    if (act === 'l' && i > 0) to = i - 1;
    else if (act === 'r' && i < L.length - 1) to = i + 1;
    else if (act === 'u' && ri > 0) to = R2[ri - 1][0];
    else if (act === 'd' && ri < R2.length - 1) to = R2[ri + 1][R2[ri + 1].length - 1];
    if (to === i) return;
    L.splice(i, 1); L.splice(to, 0, it); apply();
    /* keyboard: stay on the same button of the moved card */
    var nb = dash.querySelector('[data-wid="' + it.id + '"] .dv-tb[data-act="' + act + '"]');
    if (nb && !nb.disabled) nb.focus(); else { var any = dash.querySelector('[data-wid="' + it.id + '"] .dv-tb:not([disabled])'); if (any) any.focus(); }
  }
  dash.addEventListener('click', function(e){
    if (!editing) return;
    var b = e.target.closest('.dv-tb'); if (!b) return;
    var id = b.closest('[data-wid]').dataset.wid, i = L.findIndex(function(x){ return x.id === id; }); if (i < 0) return;
    var a = b.dataset.act;
    if (a === 'x'){ var t = titleOf(L[i]); L.splice(i, 1); apply(); UI.toast('Hidden', t + ' — add it back from + Add widget.'); return; }
    if (a === 'cfg') return config(L[i]);
    move(i, a);
  });
  dash.addEventListener('change', function(e){
    var s = e.target.closest('select[data-act="w"]'); if (!s || !editing) return;
    var id = s.closest('[data-wid]').dataset.wid, it = L.filter(function(x){ return x.id === id; })[0];
    if (it){ it.w = s.value; apply(); var n = dash.querySelector('[data-wid="' + id + '"] select[data-act="w"]'); if (n) n.focus(); }
  });

  /* drag by the ⠿ handle: the other cards make room as you move */
  var drag = null;
  dash.addEventListener('mousedown', function(e){ if (!editing) return; var h = e.target.closest('.dv-h'); if (h) h.closest('[data-wid]').draggable = true; });
  dash.addEventListener('dragstart', function(e){
    var el = e.target.closest && e.target.closest('[data-wid]'); if (!editing || !el || !el.draggable){ e.preventDefault(); return; }
    drag = el.dataset.wid; el.classList.add('dv-drag');
    try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', drag); } catch (x){}
  });
  dash.addEventListener('dragover', function(e){
    if (!drag) return; e.preventDefault();
    var el = e.target.closest('[data-wid]'); if (!el || el.dataset.wid === drag) return;
    var r = el.getBoundingClientRect(), after = cols() === 1 ? e.clientY > r.top + r.height / 2 : e.clientX > r.left + r.width / 2;
    var from = L.findIndex(function(x){ return x.id === drag; }), it = L[from];
    var rest = L.filter(function(x){ return x.id !== drag; }), at = rest.findIndex(function(x){ return x.id === el.dataset.wid; }) + (after ? 1 : 0);
    rest.splice(at, 0, it);
    if (rest.map(function(x){ return x.id; }).join() === L.map(function(x){ return x.id; }).join()) return;
    L = rest; apply();
  });
  var endDrag = function(){
    if (!drag) return;
    var el = dash.querySelector('[data-wid="' + drag + '"]'); if (el){ el.classList.remove('dv-drag'); el.draggable = false; }
    drag = null;
  };
  dash.addEventListener('drop', function(e){ if (drag){ e.preventDefault(); endDrag(); } });
  dash.addEventListener('dragend', endDrag);
  document.addEventListener('mouseup', function(){ if (!drag) dash.querySelectorAll('[draggable="true"]').forEach(function(x){ x.draggable = false; }); });

  function setEdit(on){
    editing = on;
    document.getElementById('app').classList.toggle('dv-editing', on);
    dash.classList.toggle('editing', on);
    $('dv-bar').hidden = !on; $('dv-cust').hidden = on;
    if (on){ snap = clone(L); tools(); $('dv-add').focus(); }
    else { dash.querySelectorAll('.dv-tools').forEach(function(t){ t.remove(); }); }
  }
  $('dv-cust').onclick = function(){ setEdit(true); };
  $('dv-cancel').onclick = function(){ L = snap; apply(); setEdit(false); $('dv-cust').focus(); };
  $('dv-save').onclick = function(){
    try { localStorage.setItem(KEY, JSON.stringify(L)); } catch (e){}
    setEdit(false); UI.toast('Dashboard saved', 'Your layout opens like this next time.'); $('dv-cust').focus();
  };
  $('dv-reset').onclick = function(){
    modal('Reset to the default layout?', '<p class="dv-p">The sections go back to where they are on the Dashboard, and added widgets are removed. Save to keep it.</p>',
      [['Cancel', ''], ['Reset', 'pri danger']], function(k){ if (k !== 'Reset') return; L = clone(DEF); apply(); });
  };
  $('dv-add').onclick = function(){ catalogue(); };

  /* ── popups ─────────────────────────────────────────────────────── */
  var lastFocus = null;
  function modal(title, body, btns, onBtn, wide){
    close(); lastFocus = document.activeElement;
    var sc = document.createElement('div'); sc.className = 'dv-scrim'; sc.id = 'dv-scrim';
    var m = document.createElement('div'); m.className = 'dv-modal' + (wide ? ' wide' : ''); m.id = 'dv-modal';
    m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'dv-mt');
    m.innerHTML = '<header><h2 id="dv-mt">' + R.esc(title) + '</h2><button class="xbtn" type="button" data-b="x" aria-label="Close" title="Close · Esc">' + ico(IC.x) + '</button></header>' +
      '<div class="dv-mb">' + body + '</div>' +
      (btns && btns.length ? '<footer>' + btns.map(function(b){ return '<button class="rbtn ' + b[1] + '" type="button" data-b="' + R.esc(b[0]) + '">' + R.esc(b[0]) + '</button>'; }).join('') + '</footer>' : '');
    document.body.appendChild(sc); document.body.appendChild(m);
    sc.onclick = close;
    m.addEventListener('click', function(e){ var b = e.target.closest('[data-b]'); if (!b) return; var k = b.dataset.b; if (k === 'x'){ close(); return; } close(); if (onBtn) onBtn(k); });
    m.addEventListener('keydown', function(e){
      if (e.key === 'Escape'){ e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;   /* keep the keyboard inside the popup */
      var F = [].slice.call(m.querySelectorAll('button:not([disabled]),select:not([disabled]),[tabindex="0"]')); if (!F.length) return;
      if (e.shiftKey && document.activeElement === F[0]){ e.preventDefault(); F[F.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === F[F.length - 1]){ e.preventDefault(); F[0].focus(); }
    });
    var f = m.querySelector('.dv-card:not([disabled]),select,footer button:last-child,button'); if (f) f.focus();
    return m;
  }
  function close(){ var m = $('dv-modal'), s = $('dv-scrim'); if (m) m.remove(); if (s) s.remove(); if (lastFocus && lastFocus.focus && document.body.contains(lastFocus)) lastFocus.focus(); lastFocus = null; }

  /* + Add widget: the hidden Dashboard sections first, then the new widgets */
  function catalogue(){
    var on = {}; L.forEach(function(x){ on[x.id] = 1; if (x.type) on[x.type] = 1; });
    var full = L.length >= MAX;
    var card = function(k, t, w, dis, why){
      return '<button type="button" class="dv-card" data-k="' + k + '"' + (dis ? ' disabled' : '') + '><b>' + R.esc(t) + '</b><span>' + R.esc(DESC[k] || '') + '</span>' +
        '<i>' + (why || (WN.filter(function(o){ return o[0] === w; })[0] || WN[3])[1].split(' ·')[0]) + '</i></button>';
    };
    var core = Object.keys(CORE).filter(function(k){ return !on[k] && canSee(k); });
    var wid = W.filter(function(w){ return canSee(w.k) && (!w.cfg || w.cfg.every(function(f){ return choices(w.k, f).length; })); });
    var body = (full ? '<p class="dv-p warn">The dashboard has ' + MAX + ' widgets — hide one to add another.</p>' : '') +
      (core.length ? '<h3 class="dv-h3">Dashboard sections</h3><div class="dv-cards">' + core.map(function(k){ var d = DEF.filter(function(x){ return x.id === k; })[0]; return card(k, CORE[k], d.w, full); }).join('') + '</div>' : '') +
      '<h3 class="dv-h3">New widgets</h3><div class="dv-cards">' + wid.map(function(w){
        var has = !w.multi && on[w.k], all = w.multi && !free(w);
        return card(w.k, w.t, w.w, full || has || all, has ? 'On the dashboard' : all ? 'All on the dashboard' : null); }).join('') + '</div>';
    var m = modal('Add widget', body, null, null, true);
    m.querySelector('.dv-mb').addEventListener('click', function(e){
      var c = e.target.closest('.dv-card'); if (!c || c.disabled) return;
      var k = c.dataset.k;
      if (CORE[k]){ var d = DEF.filter(function(x){ return x.id === k; })[0]; close(); add({ id:k, w:d.w }); return; }
      var w = WK[k];
      if (w.cfg) return config({ type:k, w:w.w, cfg:{} }, true);
      close(); add({ id:k + '-' + (++seq), type:k, w:w.w, cfg:{} });
    });
  }
  /* a new widget lands at the top; the page scrolls to it and it flashes once */
  function add(it){
    L.unshift(it); apply();
    var el = dash.querySelector('[data-wid="' + it.id + '"]');
    if (el){ el.scrollIntoView({ block:'center', behavior:'smooth' }); el.classList.add('dv-new'); setTimeout(function(){ el.classList.remove('dv-new'); }, 1600);
      var f = el.querySelector('.dv-tb:not([disabled])'); if (f) f.focus({ preventScroll:true }); }
    UI.toast('Added', titleOf(it) + ' is at the top — move it where you want, then Save.');
  }
  /* settings of a widget that has them (status tile: status + area; headline figure: which figure) */
  function config(it, isNew){
    var w = WK[it.type], c = it.cfg || {}, O = {};
    w.cfg.forEach(function(f){ O[f.k] = choices(it.type, f, it.id); });
    var body = w.cfg.map(function(f){
      return '<label class="dv-fld"><span>' + R.esc(f.label) + '</span><select data-f="' + f.k + '">' + O[f.k].map(function(o){
        return '<option value="' + R.esc(o.v) + '"' + (o.taken ? ' disabled' : '') + '>' + R.esc(o.t + (o.taken ? ' · on the dashboard' : '')) + '</option>'; }).join('') + '</select>' +
        (f.off ? '<em class="dv-note" data-note="' + f.k + '" hidden>' + R.esc(f.offNote || '') + '</em>' : '') + '</label>';
    }).join('');
    var m = modal(w.t, body, [['Cancel', ''], [isNew ? 'Add' : 'Apply', 'pri']], function(k){
      if (k === 'Cancel') return;
      var cfg = {}; w.cfg.forEach(function(f){ cfg[f.k] = vals[f.k]; });
      if (isNew){ add({ id:it.type + '-' + (++seq), type:it.type, w:it.w, cfg:cfg }); return; }
      it.cfg = cfg;
      var el = dash.querySelector('[data-wid="' + it.id + '"]'); if (el){ Charts.disposeIn(el); el.remove(); }
      apply();
    });
    /* start on the saved choice, else the first one still free */
    var vals = {}; w.cfg.forEach(function(f){ var L2 = O[f.k], cur = L2.filter(function(o){ return o.v === c[f.k] && !o.taken; })[0] || L2.filter(function(o){ return !o.taken; })[0] || L2[0]; vals[f.k] = cur.v; });
    /* a setting that does not apply to the current choice is greyed out, with why (status tile: In flight has no area) */
    var sync = function(){ w.cfg.forEach(function(f){ if (!f.off) return; var s = m.querySelector('select[data-f="' + f.k + '"]'), no = f.off(vals);
      if (no){ vals[f.k] = O[f.k][0].v; s.value = vals[f.k]; } s.disabled = no; m.querySelector('[data-note="' + f.k + '"]').hidden = !no; }); };
    m.querySelectorAll('select[data-f]').forEach(function(s){ s.value = vals[s.dataset.f]; s.addEventListener('change', function(){ vals[s.dataset.f] = s.value; sync(); }); });
    sync();
  }

  apply();
})();
