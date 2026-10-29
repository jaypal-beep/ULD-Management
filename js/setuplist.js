/* Setup lists — one engine for the Administration master-data screens
   (ULD Types, Owners & Operators, Locations & Zones, Cameras & Coverage,
   Alert Rules, Checklists, Integrations, Retention), so they all look and
   behave like the ULD Registry: header + tabs with counts + search + dropdown
   filters with counts + table, and the record docked on the right on click.
   The same panel holds the add / edit form. Every save shows old → new and
   asks for a reason; changes go to MOCK.setupLog (Audit Trail) and the edited
   list is kept for the session (MOCK.setupKeep). (window.SETUP)

   SETUP.make(cfg):
     title, noun ('type'), reg / det (element ids), hint(rows) → html
     rows() → records (each has .id) · order(a, b)
     tabs: [[key, label, test(r), cls]] · filters: [{ id, label, get(r) → value | [values], name(v) }]
     search(r) → text · placeholder
     cols: [{ h, cell(r) → html, cls }]
     view: { title(r), sub(r), tone(r) 'ok'|'warn'|'busy'|'no', chips(r), verdict(r) → [bold, text],
             sections(r) → [[heading, [[label, value, sub]] | html]], links(r) → html }
     fields: [{ k, label, type 'text'|'number'|'select'|'chips', opts() → [[v, label]], unit, req, hint, fixed (can't change after create), min, max }]
     blank() → values for a new record · values(r) → values for editing
     apply(r | null, values) → the saved record (create when r is null) · keep: MOCK key(s) to keep
     check(values, r) → { field:'message' } · show(k, values) → false hides a field
     actions(r) → [{ k, label, prim, danger, reason:{ title, from, to, reasons, confirm, go(r, reason) } , href, form }]
       form: a second form for a part of the record (a zone's sub-zone…), shown in the same panel —
       { title(r), sub, fields, values(r), show(k, v), check(v, r), apply(r, v) → what was done, isNew, confirm, reasons }
     csv: [[heading, fn(r)]] · addLabel · readOnly · addAsk: [reasons] (adding asks for a reason too) */
(function(){
  var ME = 'Master Admin', MIN = 60000;
  var X = '<button class="xbtn" type="button" data-x="close" aria-label="Close" title="Close · Esc"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6L6 18M6 6l12 12"/></svg></button>';
  var SRCH = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>';
  function row(k, v, sub){ return '<div class="ir"><span class="ik">' + k + '</span><span class="iv">' + v + (sub ? '<i>' + sub + '</i>' : '') + '</span></div>'; }

  function make(C){
    var M = window.MOCK, $ = function(id){ return document.getElementById(id); };
    var P = new URLSearchParams(location.search);
    var ST = { k:'all', f:{}, q:'', sel:null, mode:'view', page:0 }, F = null, PAGE_N = 50;
    var reg = $(C.reg), det = $(C.det);
    var noun = C.noun || 'item';

    function all(){ return C.rows(); }
    function byId(id){ return all().filter(function(r){ return String(r.id) === String(id); })[0]; }
    function tabOf(k){ return (C.tabs || []).filter(function(t){ return t[0] === k; })[0]; }
    function inTab(r, k){ var t = tabOf(k); return !t || !t[2] || t[2](r); }
    function vals(f, r){ var v = f.get(r); return v == null ? [] : [].concat(v); }
    /* search ignores case and spaces ("ake 12345" finds AKE12345EK); several words match in any order */
    function hit(r, q){ var s = String(C.search(r) || '').toLowerCase();
      return s.indexOf(q) >= 0 || s.replace(/\s+/g, '').indexOf(q.replace(/\s+/g, '')) >= 0 || q.split(/\s+/).every(function(w){ return s.indexOf(w) >= 0; }); }
    function pool(skip, noTab){
      var q = ST.q.trim().toLowerCase();
      return all().filter(function(r){
        if (!noTab && !inTab(r, ST.k)) return false;
        for (var i = 0; i < (C.filters || []).length; i++){ var f = C.filters[i]; if (f.id !== skip && ST.f[f.id] && vals(f, r).indexOf(ST.f[f.id]) < 0) return false; }
        return !q || hit(r, q);
      });
    }
    function list(){ var L = pool(); return C.order ? L.sort(C.order) : L; }

    /* ── render ──────────────────────────────────────────────────── */
    function render(){
      if (C.tabs && !tabOf(ST.k)) ST.k = 'all';
      var L = list(), A = all(), B = pool(null, true);   /* tab counts follow the search and dropdowns, like the ULD Registry */
      if (ST.sel && ST.mode === 'view' && !L.some(function(r){ return String(r.id) === String(ST.sel); })) ST.sel = null;
      var tab = function(t){ var on = ST.k === t[0], n = B.filter(function(r){ return !t[2] || t[2](r); }).length;
        return '<button type="button" role="tab" class="rtab' + (on ? ' on' : '') + (t[3] && n ? ' ' + t[3] : '') + '" data-k="' + t[0] + '" aria-selected="' + on + '">' + t[1] + '<span class="n">' + n + '</span></button>'; };
      var sel = function(f){
        var c = {}; pool(f.id).forEach(function(r){ vals(f, r).forEach(function(v){ c[v] = (c[v] || 0) + 1; }); });
        var opts = Object.keys(c); if (ST.f[f.id] && opts.indexOf(ST.f[f.id]) < 0) opts.push(ST.f[f.id]);
        opts.sort(function(a, b){ return String(f.name ? f.name(a) : a).localeCompare(String(f.name ? f.name(b) : b)); });
        return '<label class="rf' + (ST.f[f.id] ? ' on' : '') + '"><span class="sr">' + f.label + '</span><select data-flt="' + f.id + '" aria-label="' + f.label + '"><option value="">' + f.label + ': all</option>' +
          opts.map(function(v){ return '<option value="' + R.esc(v) + '"' + (ST.f[f.id] === v ? ' selected' : '') + '>' + R.esc(f.name ? f.name(v) : v) + ' (' + (c[v] || 0) + ')</option>'; }).join('') + '</select></label>'; };
      var busy = Object.keys(ST.f).some(function(k){ return ST.f[k]; }) || ST.q || ST.k !== 'all';
      $(C.ov || 'ov').innerHTML = '<header><h2 id="h-ov">' + C.title + '</h2><span class="hint">' + C.hint(A) + '</span><span class="sp"></span>' +
          (C.csv ? '<button type="button" class="abtn" data-x="csv">Export CSV</button>' : '') + (C.fields && !C.readOnly && !C.noAdd ? '<button type="button" class="abtn prim" data-x="new">' + (C.addLabel || '+ Add ' + noun) + '</button>' : '') + (C.headExtra ? C.headExtra() : '') + '</header>' +
        '<div class="pbody reg-body">' +
          (C.tabs ? '<div class="rtabs" role="tablist">' + C.tabs.map(tab).join('') + '</div>' : '') +
          '<div class="rbar"><label class="bigsearch">' + SRCH + '<input data-q="1" type="search" placeholder="' + R.esc(C.placeholder || 'Search') + '" autocomplete="off" aria-label="Search" value="' + R.esc(ST.q) + '"></label>' +
            '<div class="rfil">' + (C.filters || []).map(sel).join('') + (busy ? '<button class="rclear" type="button" data-x="clear">Clear all</button>' : '') + '</div></div>' +
          '<div class="tblwrap" data-tw="1">' + table(L) + '</div>' +
          '<div class="pager" data-pg-host="1">' + pager(L.length) + '</div>' +
        '</div>';
      panel();
    }
    function table(L){
      if (!L.length) return '<div class="nores"><h3>Nothing matches</h3><p>Try another word, or clear the filters.</p><button class="abtn" type="button" data-x="clear">Clear all filters</button></div>';
      var pages = Math.max(1, Math.ceil(L.length / PAGE_N)); if (ST.page >= pages) ST.page = pages - 1;
      return '<table class="tbl reg-tbl su-tbl ' + (C.tblCls || '') + '"><thead><tr>' + C.cols.map(function(c){ return '<th' + (c.cls ? ' class="' + c.cls + '"' : '') + '>' + c.h + '</th>'; }).join('') + '</tr></thead><tbody>' +
        L.slice(ST.page * PAGE_N, ST.page * PAGE_N + PAGE_N).map(function(r){
          return '<tr data-id="' + R.esc(r.id) + '"' + (String(r.id) === String(ST.sel) ? ' class="sel"' : '') + (C.dim && C.dim(r) ? ' data-off="1"' : '') + '>' + C.cols.map(function(c){ return '<td' + (c.cls ? ' class="' + c.cls + '"' : '') + '>' + c.cell(r) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table>';
    }
    function pager(n){
      var lab = n + ' ' + (n === 1 ? noun : (C.nouns || noun + 's'));
      if (n <= PAGE_N) return '<span>' + lab + (C.foot ? ' · ' + C.foot : '') + '</span>';
      var pages = Math.ceil(n / PAGE_N), a = ST.page * PAGE_N + 1, b = Math.min(n, a + PAGE_N - 1);
      return '<span>' + a + '–' + b + ' of ' + lab + '</span><span class="sp"></span><button class="qnav" type="button" data-pg="-1"' + (ST.page ? '' : ' disabled') + '>‹</button><span class="mono">' + (ST.page + 1) + ' / ' + pages + '</span><button class="qnav" type="button" data-pg="1"' + (ST.page < pages - 1 ? '' : ' disabled') + '>›</button>';
    }
    function tw(){ return reg.querySelector('[data-tw]'); }

    /* ── the docked record ───────────────────────────────────────── */
    function panel(){
      var r = ST.sel != null && byId(ST.sel), open = ST.mode === 'new' || !!r;
      reg.classList.toggle('with-insp', open); det.hidden = !open;
      if (!open){ det.innerHTML = ''; return; }
      if (ST.mode !== 'view') return form(ST.mode === 'edit' ? r : null);
      var V = C.view, tone = V.tone ? V.tone(r) : 'ok', vd = V.verdict ? V.verdict(r) : null, acts = C.actions ? C.actions(r) : [];
      if (C.fields && !C.readOnly && !acts.some(function(a){ return a.k === 'edit'; })) acts.unshift({ k:'edit', label:'Edit', prim:!acts.some(function(a){ return a.prim; }) });
      acts = acts.filter(function(a){ return !a.hidden; });   /* hidden actions are buttons placed inside a section instead */
      var prim = acts.filter(function(a){ return a.prim; })[0], rest = acts.filter(function(a){ return a !== prim; });
      var btn = function(a){ return a.href ? '<a class="abtn' + (a.prim ? ' prim' : '') + '" href="' + a.href + '">' + a.label + '</a>' : '<button class="abtn' + (a.prim ? ' prim' : '') + (a.danger ? ' danger' : '') + '" type="button" data-a="' + a.k + '">' + a.label + '</button>'; };
      det.innerHTML = '<header class="ih v-' + tone + '"><div>' + '<div class="iid">' + V.title(r) + '</div><div class="isub">' + (V.sub ? V.sub(r) : '') + '</div></div>' + X + '</header>' +
        '<div class="ibody">' +
          (V.chips ? '<div class="ichips">' + V.chips(r) + '</div>' : '') +
          (vd ? '<div class="iverdict ' + tone + '"><i class="vi">' + (tone === 'no' || tone === 'warn' ? '!' : tone === 'busy' ? '…' : '✓') + '</i><div><b>' + vd[0] + '</b><span>' + (vd[1] || '') + '</span></div></div>' : '') +
          (V.sections ? V.sections(r) : []).map(function(s){
            return '<section class="isec"><h4>' + s[0] + '</h4>' + (typeof s[1] === 'string' ? s[1] : s[1].filter(Boolean).map(function(x){ return row(x[0], x[1], x[2]); }).join('')) + '</section>'; }).join('') +
          histHtml(r) +
        '</div>' +
        (acts.length ? '<div class="iacts">' + (prim ? btn(prim) : '') + (rest.length ? '<div class="irow">' + rest.map(btn).join('') + '</div>' : '') + '</div>' : '');
    }
    function histHtml(r){
      var H = (M.setupLog || []).filter(function(l){ return l.list === C.key && String(l.id) === String(r.id); }).sort(function(a, b){ return b.at - a.at; }).slice(0, 6);
      return H.length ? '<section class="isec"><h4>Change history</h4><ol class="iev">' + H.map(function(l){ return '<li><span class="t">' + R.ago((Date.now() - l.at) / MIN) + '</span><span class="x">' + R.esc(l.what) + ' · ' + R.esc(l.who) + '</span></li>'; }).join('') + '</ol></section>' : '';
    }

    /* ── add / edit form ─────────────────────────────────────────── */
    function form(r){
      var D = F.d || C, part = D !== C;
      var errs = F.tried ? check() : {}, err = function(k){ return errs[k] ? '<span class="ferr">' + errs[k] + '</span>' : ''; };
      det.innerHTML = '<header class="ih v-busy"><div><div class="iid">' + (part ? D.title(r) : r ? 'Edit ' + C.view.title(r) : (C.addTitle || 'New ' + noun)) + '</div><div class="isub">' + (part ? D.sub || 'Every change asks for a reason' : r ? 'Every change asks for a reason' : (C.addSub || 'Fill in the details, then save')) + '</div></div>' + X + '</header>' +
        '<div class="ibody ufrm"><section class="isec">' + D.fields.filter(function(f){ return !D.show || D.show(f.k, F.v) !== false; }).map(function(f){
          var v = F.v[f.k], lock = (part ? !D.isNew : r) && f.fixed;
          var lab = '<span class="lbl">' + f.label + (f.unit ? ' · ' + f.unit : '') + (lock ? ' <i>can’t change</i>' : '') + '</span>';
          if (f.type === 'select') return '<label class="fld">' + lab + '<select data-fk="' + f.k + '"' + (lock ? ' disabled' : '') + '>' + (f.req ? '<option value="">Choose…</option>' : '') +
            f.opts(F.v).map(function(o){ return '<option value="' + R.esc(o[0]) + '"' + (String(v) === String(o[0]) ? ' selected' : '') + '>' + R.esc(o[1]) + '</option>'; }).join('') + '</select>' + (f.hint ? '<p class="fhint">' + f.hint + '</p>' : '') + err(f.k) + '</label>';
          if (f.type === 'chips') return '<div class="fld">' + lab + '<div class="tchks">' + f.opts(F.v).map(function(o){ var on = (v || []).indexOf(o[0]) >= 0;
              return '<label class="tchk' + (on ? ' on' : '') + '"><input type="checkbox" data-fc="' + f.k + '" value="' + R.esc(o[0]) + '"' + (on ? ' checked' : '') + '><span>' + R.esc(o[1]) + '</span></label>'; }).join('') + '</div>' + (f.hint ? '<p class="fhint">' + f.hint + '</p>' : '') + err(f.k) + '</div>';
          return '<label class="fld">' + lab + '<input data-fk="' + f.k + '" type="' + (f.type === 'number' ? 'number' : 'text') + '"' + (f.min != null ? ' min="' + f.min + '"' : '') + (f.max != null ? ' max="' + f.max + '"' : '') +
            ' autocomplete="off" value="' + R.esc(v == null ? '' : v) + '"' + (f.ph ? ' placeholder="' + R.esc(f.ph) + '"' : '') + (lock ? ' disabled' : '') + '>' + (f.hint ? '<p class="fhint">' + f.hint + '</p>' : '') + err(f.k) + '</label>';
        }).join('') + '</section></div>' +
        '<div class="iacts"><span class="fwhy">' + (F.tried && Object.keys(errs).length ? errs[Object.keys(errs)[0]] : '') + '</span><div class="irow"><button class="abtn" type="button" data-a="fcancel">Cancel</button><button class="abtn prim" type="button" data-a="fsave">' + (part ? D.confirm || 'Save changes' : r ? 'Save changes' : (C.addConfirm || 'Add ' + noun)) + '</button></div></div>';
    }
    function check(){
      var e = {}, r = ST.mode === 'edit' ? byId(ST.sel) : null, D = F.d || C;
      D.fields.forEach(function(f){
        if (D.show && D.show(f.k, F.v) === false) return;
        var v = F.v[f.k];
        if (f.req && (v == null || v === '' || (f.type === 'chips' && !v.length))) e[f.k] = (f.type === 'select' || f.type === 'chips' ? 'Choose ' : 'Enter ') + f.label.toLowerCase();
        else if (f.type === 'number' && v !== '' && v != null && (isNaN(+v) || (f.min != null && +v < f.min) || (f.max != null && +v > f.max))) e[f.k] = f.label + ' must be ' + (f.min != null ? f.min : '…') + '–' + (f.max != null ? f.max : '…');
      });
      if (D.check) Object.assign(e, D.check(F.v, r) || {});
      return e;
    }
    function startForm(r, d){
      d = d || C;
      F = { v:JSON.parse(JSON.stringify(d !== C ? d.values(r) : r ? C.values(r) : C.blank())), tried:false, d:d };
      ST.mode = r ? 'edit' : 'new'; if (!r) ST.sel = null;
      panel(); var f = det.querySelector('input:not([disabled]),select:not([disabled])'); if (f) f.focus();
    }
    function show(v, f){ if (v == null || v === '') return '—'; if (f && f.type === 'chips') return (v || []).map(function(x){ var o = f.opts(F.v).filter(function(o){ return o[0] === x; })[0]; return o ? o[1] : x; }).join(', ') || '—';
      if (f && f.type === 'select'){ var o = f.opts(F.v).filter(function(o){ return String(o[0]) === String(v); })[0]; return o ? o[1] : v; } if (f && f.unit === '₹') return '₹' + Number(v).toLocaleString('en-IN'); return String(v) + (f && f.unit && f.unit.length < 4 ? ' ' + f.unit : ''); }
    function save(){
      F.tried = true; var e = check(); if (Object.keys(e).length) return form(ST.mode === 'edit' ? byId(ST.sel) : null);
      var D = F.d || C;
      D.fields.forEach(function(f){ if (f.type === 'number' && F.v[f.k] !== '' && F.v[f.k] != null) F.v[f.k] = +F.v[f.k]; });
      if (D !== C) return savePart(D);
      if (ST.mode === 'new'){
        var add = function(reason, note){
          var n = C.apply(null, F.v); log(n, 'Added', '—', C.view.title(n).replace(/<[^>]+>/g, ''), reason || C.addReason || 'New ' + noun, note || '');
          keep(); UI.toast('Added', C.view.title(n).replace(/<[^>]+>/g, '')); ST.mode = 'view'; ST.sel = n.id; F = null; ST.k = 'all'; ST.f = {}; ST.q = ''; ST.page = 0; render();   /* clear filters so the new record is in view */
        };
        if (!C.addAsk) return add();
        /* addAsk: [reasons] — adding asks for a reason too */
        var shown = C.fields.filter(function(f){ return (!C.show || C.show(f.k, F.v) !== false) && F.v[f.k] !== '' && F.v[f.k] != null; });
        return UI.reason({ title:C.addTitle || 'Add ' + noun, from:'—', to:shown.map(function(f){ return R.esc(f.label + ': ' + show(F.v[f.k], f)); }).join('<br>'), reasons:C.addAsk, confirm:C.addConfirm || 'Add ' + noun, onConfirm:add });
      }
      var r = byId(ST.sel), was = C.values(r);
      var ch = C.fields.filter(function(f){ return (!C.show || C.show(f.k, F.v) !== false) && JSON.stringify(was[f.k]) !== JSON.stringify(F.v[f.k]); });
      if (!ch.length){ ST.mode = 'view'; F = null; UI.toast('Nothing changed', C.view.title(r)); return panel(); }
      UI.reason({ title:'Change ' + C.view.title(r), sub:ch.map(function(f){ return f.label; }).join(' · '),
        from:ch.map(function(f){ return R.esc(f.label + ': ' + show(was[f.k], f)); }).join('<br>'), to:ch.map(function(f){ return R.esc(f.label + ': ' + show(F.v[f.k], f)); }).join('<br>'),
        reasons:C.reasons || ['Correction', 'Changed by the owner or supplier', 'New information', 'Agreed with operations'], confirm:'Save changes',
        onConfirm:function(reason, note){
          var from = ch.map(function(f){ return f.label + ': ' + show(was[f.k], f); }).join('; '), to = ch.map(function(f){ return f.label + ': ' + show(F.v[f.k], f); }).join('; ');
          C.apply(r, F.v); log(r, 'Changed · ' + ch.map(function(f){ return f.label.toLowerCase(); }).join(', '), from, to, reason, note);
          keep(); UI.toast('Saved', C.view.title(r)); ST.mode = 'view'; F = null; render();
        } });
    }
    /* a part of the record (a sub-zone of a zone…): same reason dialog, logged on the record */
    function savePart(D){
      var r = byId(ST.sel), was = D.isNew ? {} : D.values(r), on = function(f){ return !D.show || D.show(f.k, F.v) !== false; };
      var ch = D.fields.filter(function(f){ return on(f) && (D.isNew ? F.v[f.k] !== '' && F.v[f.k] != null && !(f.type === 'chips' && !F.v[f.k].length) : JSON.stringify(was[f.k]) !== JSON.stringify(F.v[f.k])); });
      if (!ch.length){ ST.mode = 'view'; F = null; UI.toast('Nothing changed', C.view.title(r).replace(/<[^>]+>/g, '')); return panel(); }
      var from = D.isNew ? '—' : ch.map(function(f){ return f.label + ': ' + show(was[f.k], f); }).join('; '), to = ch.map(function(f){ return f.label + ': ' + show(F.v[f.k], f); }).join('; ');
      UI.reason({ title:D.title(r), sub:ch.map(function(f){ return f.label; }).join(' · '), from:R.esc(from).replace(/; /g, '<br>'), to:R.esc(to).replace(/; /g, '<br>'),
        reasons:D.reasons || C.reasons || ['Correction', 'New information'], confirm:D.confirm || 'Save changes',
        onConfirm:function(reason, note){ var what = D.apply(r, F.v); log(r, what, from, to, reason, note); keep(); UI.toast('Saved', what); ST.mode = 'view'; F = null; render(); } });
    }
    function keep(){ [].concat(C.keep || []).forEach(function(k){ M.setupKeep && M.setupKeep(k); }); }
    function log(r, what, from, to, reason, note){
      (M.setupLog = M.setupLog || []).push({ at:Date.now(), who:ME, list:C.key, title:C.title, id:r.id, name:C.view.title(r).replace(/<[^>]+>/g, ''), what:what, from:from, to:to, reason:reason, note:note || '', href:C.href ? C.href(r) : null });
      M.saveSoon && M.saveSoon();
    }
    function action(k){
      var r = byId(ST.sel), a = (C.actions ? C.actions(r) : []).filter(function(x){ return x.k === k; })[0];
      if (k === 'edit') return startForm(r);
      if (!a) return;
      if (a.run) return a.run(r, api);
      if (a.form) return startForm(r, a.form);
      if (a.reason){ var o = a.reason;
        UI.reason({ title:o.title, sub:o.sub, danger:a.danger, from:R.esc(o.from), to:'<b>' + R.esc(o.to) + '</b>', reasons:o.reasons, confirm:o.confirm || a.label,
          onConfirm:function(reason, note){ o.go(r, reason, note); log(r, o.what || a.label, o.from, o.to, reason, note); keep(); UI.toast(o.toast || a.label, C.view.title(r).replace(/<[^>]+>/g, '')); render(); } });
      }
    }
    function select(id){
      if (ST.mode !== 'view' && F){ ST.mode = 'view'; F = null; }
      ST.sel = id;
      tw().querySelectorAll('tr.sel').forEach(function(x){ x.classList.remove('sel'); });
      var t = id != null && tw().querySelector('tr[data-id="' + String(id).replace(/"/g, '\\"') + '"]'); if (t){ t.classList.add('sel'); t.scrollIntoView({ block:'nearest' }); }
      panel();
    }
    function csv(){
      var L = list(), q = function(v){ v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      var body = L.map(function(r){ return C.csv.map(function(c){ return q(c[1](r)); }).join(','); });
      var blob = new Blob(['﻿' + C.csv.map(function(c){ return c[0]; }).join(',') + '\n' + body.join('\n')], { type:'text/csv;charset=utf-8' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = C.key + '-' + new Date().toISOString().slice(0, 10) + '.csv';
      document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500);
      UI.toast('Exported', L.length + ' ' + (C.nouns || noun + 's') + ' · ' + a.download);
    }

    reg.addEventListener('click', function(e){
      var k = e.target.closest('button[data-k]'); if (k){ ST.k = k.dataset.k; ST.page = 0; return render(); }
      var pg = e.target.closest('[data-pg]'); if (pg && !pg.disabled){ ST.page += +pg.dataset.pg; tw().innerHTML = table(list()); reg.querySelector('[data-pg-host]').innerHTML = pager(list().length); return; }
      var t = e.target.closest('tr[data-id]'); if (t && !e.target.closest('a')) return select(t.dataset.id);
      var a = e.target.closest('[data-a]');
      if (a){ if (a.dataset.a === 'fsave') return save(); if (a.dataset.a === 'fcancel'){ ST.mode = 'view'; F = null; return ST.sel ? panel() : render(); } return action(a.dataset.a); }
      var x = e.target.closest('[data-x]'); if (!x) return;
      if (x.dataset.x === 'csv') return csv();
      if (x.dataset.x === 'new') return startForm(null);
      if (x.dataset.x === 'close'){ ST.mode = 'view'; F = null; return select(null); }
      if (x.dataset.x === 'clear'){ ST.k = 'all'; ST.f = {}; ST.q = ''; ST.page = 0; return render(); }
    });
    reg.addEventListener('change', function(e){
      var fl = e.target.dataset.flt; if (fl){ ST.f[fl] = e.target.value; ST.page = 0; return render(); }
      if (!F) return;
      var r = ST.mode === 'edit' ? byId(ST.sel) : null;
      if (e.target.dataset.fk){
        F.v[e.target.dataset.fk] = e.target.value;
        if (e.target.tagName === 'INPUT') return;   /* typed fields are kept on input; re-rendering here would swallow the click on Save */
        if (C.onField) C.onField(e.target.dataset.fk, F.v); return form(r);
      }
      if (e.target.dataset.fc){ var k = e.target.dataset.fc, v = e.target.value, cur = F.v[k] || []; F.v[k] = e.target.checked ? cur.concat(v) : cur.filter(function(x){ return x !== v; }); return form(r); }
    });
    reg.addEventListener('input', function(e){
      if (F && e.target.dataset.fk && e.target.tagName === 'INPUT'){ F.v[e.target.dataset.fk] = e.target.value; return; }
      if (!e.target.dataset.q) return;
      ST.q = e.target.value; ST.page = 0; tw().innerHTML = table(list()); reg.querySelector('[data-pg-host]').innerHTML = pager(list().length);
      clearTimeout(ST.qt); ST.qt = setTimeout(function(){ var f = reg.querySelector('[data-q]'), pos = f.selectionStart; render(); var g = reg.querySelector('[data-q]'); g.focus(); g.setSelectionRange(pos, pos); }, 450);
    });
    document.addEventListener('keydown', function(e){
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey || $('modal')) return;
      if (e.key === 'Escape' && (ST.sel != null || ST.mode !== 'view')){ ST.mode = 'view'; F = null; return select(null); }
      if (ST.mode !== 'view' || (e.key !== 'j' && e.key !== 'k' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
      var L = list(), i = L.findIndex(function(r){ return String(r.id) === String(ST.sel); }), d = e.key === 'j' || e.key === 'ArrowDown' ? 1 : -1;
      var n = i < 0 ? L[0] : L[Math.max(0, Math.min(L.length - 1, i + d))]; if (n){ e.preventDefault(); select(n.id); }
    });

    var api = { render:render, select:select, log:log, keep:keep, state:ST, startForm:startForm };
    /* deep links: ?id= · ?tab= · ?q= · ?new=1 · any filter id */
    if (tabOf(P.get('tab'))) ST.k = P.get('tab');
    if (P.get('q')) ST.q = P.get('q');
    (C.filters || []).forEach(function(f){ if (P.get(f.id)) ST.f[f.id] = P.get(f.id); });
    if (P.get('id') && byId(P.get('id'))){ ST.sel = P.get('id');
      /* a linked record outside the default tab (retired, switched off…) opens on a tab that shows it */
      var lr = byId(ST.sel); if (!list().some(function(r){ return String(r.id) === String(lr.id); })){ ST.f = {}; ST.q = ''; if (!inTab(lr, ST.k)) ST.k = ((C.tabs || []).filter(function(t){ return !t[2] || t[2](lr); })[0] || ['all'])[0]; } }
    render();
    if (P.get('new') && C.fields && !C.noAdd) startForm(null);
    return api;
  }
  window.SETUP = { make:make, row:row };
})();
