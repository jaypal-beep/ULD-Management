/* UI primitives: popover, drill-down sheet, toast, segmented control (window.UI). */
(function(){
  var UI = {};
  var $ = function(id){ return document.getElementById(id); };

  /* ── popover under a button ─────────────────────────────────────── */
  var pop = null, popFor = null;
  UI.pop = function(anchor, html, onClick){
    UI.closePop();
    pop = document.createElement('div'); pop.className = 'pop'; pop.innerHTML = html;
    document.body.appendChild(pop); popFor = anchor;
    /* positions come back in screen pixels; with a font size set (page zoom) the popover is placed in page pixels */
    var z = UI.zoom(), r = anchor.getBoundingClientRect(), w = pop.offsetWidth;
    pop.style.top = (r.bottom / z + 6) + 'px';
    pop.style.left = Math.max(8, Math.min(window.innerWidth / z - w - 8, r.right / z - w)) + 'px';
    anchor.setAttribute('aria-expanded', 'true');
    pop.addEventListener('click', function(e){
      var b = e.target.closest('button'); if (b && onClick) onClick(b);
    });
    return pop;
  };
  UI.zoom = function(){ return parseFloat(document.documentElement.style.zoom) || 1; };
  UI.closePop = function(){
    if (pop){ pop.remove(); pop = null; }
    if (popFor){ popFor.setAttribute('aria-expanded', 'false'); popFor = null; }
  };
  UI.isPopFor = function(el){ return pop && popFor === el; };
  document.addEventListener('mousedown', function(e){
    if (pop && !pop.contains(e.target) && popFor && !popFor.contains(e.target)) UI.closePop();
  });

  /* ── in-page history: a module's list ⇄ one item ──────────────────
     Opening an item from its list adds a history entry, so the browser Back
     button (Alt+←, mouse back) returns to the list instead of leaving the
     module. Next / previous replaces the entry. A deep link from another page
     (the URL already points at the item) does not add one, so Back from there
     goes to the list first, then to the page you came from.
       UI.hist(url, one)  — record the view; one = an item is open
       UI.histBack()      — in back(): true when it stepped back through history
       UI.onPop(fn)       — fn(params) redraws the view for the URL after Back / Forward */
  UI.hist = function(url, one){
    var st = history.state || {}, same = false;
    try { same = new URL(url, location.href).href === location.href; } catch (e){}
    try {
      if (one && !st.one && !same) history.pushState({ one:1, pushed:1 }, '', url);
      else history.replaceState(one ? { one:1, pushed:st.pushed || 0 } : null, '', url);
    } catch (e){}
    UI.itemCrumb(one);
  };
  /* breadcrumb follows the view: Home › Module (list) · Home › Module › item (one item).
     The module name then goes back to the list, like the page's own ← button. */
  UI.itemCrumb = function(one){
    if (!window.SHELL || !SHELL.crumb || !window.PAGE || !PAGE.crumb) return;
    var mod = PAGE.crumb[PAGE.crumb.length - 1];
    if (!one) return SHELL.crumb(PAGE.crumb);
    var Q = new URLSearchParams(location.search), k = Q.keys().next().value, v = k ? Q.get(k) : '';
    if (k === 'new') v = 'New'; else if (k === 'r') v = '';
    v = String(v || '').split(':').pop();
    if (/^[A-Z]{3}\d{4,5}[A-Z0-9]{2}$/.test(v) && window.R && R.uldId) v = R.uldId(v);
    SHELL.crumb(PAGE.crumb.slice(0, -1).concat([{ t:mod, k:'list' }, v || mod]).filter(function(x, i, A){ return !(i === A.length - 1 && x === mod); }), function(){
      var b = [].slice.call(document.querySelectorAll('.iback')).filter(function(x){ return x.offsetParent; })[0]; if (b) b.click();
    });
  };
  UI.histBack = function(){ var st = history.state || {}; if (st.one && st.pushed){ history.back(); return true; } return false; };
  UI.onPop = function(fn){ window.addEventListener('popstate', function(){ UI.closePop(); fn(new URLSearchParams(location.search)); }); };

  /* overview tiles hide their sub-line ("5 overdue", "next due in 11 min"); hovering shows it */
  document.addEventListener('mouseover', function(e){
    var t = e.target.closest && e.target.closest('.itile'), s = t && t.querySelector('.ts');
    if (s && !t.title) t.title = t.querySelector('.tl').textContent + ' · ' + s.textContent;
  });

  /* ── drill-down sheet ───────────────────────────────────────────── */
  function ensureDrill(){
    if ($('drill')) return;
    var sc = document.createElement('div'); sc.className = 'scrim'; sc.id = 'scrim';
    var d = document.createElement('aside'); d.className = 'drill'; d.id = 'drill';
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = '<header><div style="flex:1;min-width:0"><h2 id="drill-t"></h2><div class="sub" id="drill-s"></div></div>' +
      '<button class="abtn prim dact" id="drill-a" type="button" hidden></button>' +
      '<button class="xbtn" id="drill-x" type="button" aria-label="Close" title="Close · Esc">' +
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></header>' +
      '<div class="tabs" id="drill-tabs" role="tablist"></div><div class="dbody" id="drill-body"></div>';
    document.body.appendChild(sc); document.body.appendChild(d);
    void d.offsetWidth;   /* settle the closed position first, so the very first open slides in too */
    sc.addEventListener('click', UI.closeDrill);
    $('drill-x').addEventListener('click', UI.closeDrill);
  }
  /* opts: {title, action:{label, run()}, tabs:[{k,label,render()}], body:html} — the header holds only the
     title, an optional primary action beside the close button, and close (no sub-line; {sub} kept for old callers) */
  UI.drill = function(opts){
    ensureDrill();
    $('drill-t').textContent = opts.title || '';
    $('drill-s').innerHTML = opts.sub || '';
    var act = $('drill-a');
    act.hidden = !opts.action; act.textContent = opts.action ? opts.action.label : '';
    act.onclick = opts.action ? function(){ opts.action.run(); } : null;
    var tabs = $('drill-tabs'), body = $('drill-body');
    if (opts.tabs && opts.tabs.length){
      tabs.hidden = false;
      tabs.innerHTML = opts.tabs.map(function(t, i){
        return '<button class="tab" role="tab" type="button" data-i="' + i + '" aria-selected="' + (i === 0) + '">' + t.label + '</button>';
      }).join('');
      var show = function(i){
        Array.prototype.forEach.call(tabs.children, function(b, j){ b.setAttribute('aria-selected', String(j === i)); });
        body.innerHTML = opts.tabs[i].render(); body.scrollTop = 0;
        if (opts.onRender) opts.onRender(body);
      };
      tabs.onclick = function(e){ var b = e.target.closest('.tab'); if (b) show(+b.dataset.i); };
      show(0);
    } else {
      tabs.hidden = true; body.innerHTML = opts.body || '';
      if (opts.onRender) opts.onRender(body);
    }
    $('scrim').classList.add('on'); $('drill').classList.add('on');
    $('drill-x').focus();
  };
  UI.closeDrill = function(){
    if (!$('drill')) return;
    $('scrim').classList.remove('on'); $('drill').classList.remove('on');
  };

  /* ── toast ──────────────────────────────────────────────────────── */
  UI.toast = function(title, text){
    var host = document.querySelector('.toasts');
    if (!host){ host = document.createElement('div'); host.className = 'toasts'; document.body.appendChild(host); }
    var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
    t.innerHTML = '<b>' + R.esc(title) + '</b>' + (text ? R.esc(text) : '');
    host.appendChild(t);
    setTimeout(function(){ t.remove(); }, 4000);
  };

  /* ── segmented control ──────────────────────────────────────────── */
  /* items: [{k,label,n,cls}] → buttons with aria-pressed; onChange(k) */
  UI.seg = function(host, items, current, onChange, btnCls){
    host.innerHTML = items.map(function(it){
      return '<button type="button" class="' + (btnCls || 'zbtn') + (it.cls ? ' ' + it.cls : '') + '" data-k="' + it.k + '" aria-pressed="' + (it.k === current) + '">' +
        it.label + (it.n != null ? ' <span class="n">' + it.n + '</span>' : '') + '</button>';
    }).join('');
    host.onclick = function(e){
      var b = e.target.closest('[data-k]'); if (!b) return;
      Array.prototype.forEach.call(host.querySelectorAll('[data-k]'), function(o){ o.setAttribute('aria-pressed', String(o === b)); });
      onChange(b.dataset.k);
    };
  };

  /* ── reason dialog (BR-006, FR-047, FR-057) ─────────────────────────
     Every override, adjustment, waiver or rejection asks for a reason and
     shows old → new. opts: { title, sub, from, to, reasons:[...], confirm,
     danger, onConfirm(reason, note) } */
  UI.reason = function(opts){
    UI.closeReason();
    var sc = document.createElement('div'); sc.className = 'mscrim'; sc.id = 'mscrim';
    var m = document.createElement('div'); m.className = 'modal rdlg' + (opts.danger ? ' danger' : ''); m.id = 'modal';
    m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'modal-t');
    var RS = opts.reasons || [];
    m.innerHTML = '<header><span class="rd-ic" aria-hidden="true">' + (opts.danger ? '!' : '✓') + '</span>' +
        '<div style="flex:1;min-width:0"><h2 id="modal-t">' + R.esc(opts.title) + '</h2>' + (opts.sub ? '<div class="sub">' + opts.sub + '</div>' : '') + '</div>' +
        '<button class="xbtn" type="button" data-m="x" aria-label="Cancel" title="Cancel · Esc"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></header>' +
      '<div class="mbody">' +
        (opts.from != null ? '<div class="rd-chg"><span class="lbl">What changes</span><div class="rd-ft"><span class="rd-now"><i>Now</i>' + opts.from + '</span><span class="rd-ar">→</span><span class="rd-aft"><i>After</i>' + opts.to + '</span></div></div>' : '') +
        (opts.field ? '<label class="fld"><span class="lbl">' + R.esc(opts.field.label) + ' <i>required</i></span><select id="m-f"><option value="">Choose…</option>' +
          opts.field.options.map(function(o){ return '<option value="' + R.esc(o[0]) + '"' + (o[0] === opts.field.value ? ' selected' : '') + '>' + R.esc(o[1]) + '</option>'; }).join('') + '</select></label>' : '') +
        '<div class="fld"><span class="lbl">Reason <i>required</i></span><div class="rd-rs" role="radiogroup" aria-label="Reason">' +
          RS.map(function(r, i){ return '<label class="rd-r"><input type="radio" name="m-rr" value="' + R.esc(r) + '"><span>' + R.esc(r) + '</span></label>'; }).join('') + '</div>' +
          /* kept for scripts and screen readers: mirrors the radio choice */
          '<select id="m-r" class="rd-hid" tabindex="-1" aria-hidden="true"><option value=""></option>' + RS.map(function(r){ return '<option>' + R.esc(r) + '</option>'; }).join('') + '</select></div>' +
        '<label class="fld"><span class="lbl">Note <i>required</i><em class="rd-cnt" id="m-cnt">0 / 3 characters minimum</em></span><textarea id="m-n" rows="3" placeholder="What did you check, and why is this right?"></textarea></label>' +
      '</div>' +
      '<footer><span class="rd-audit">' + '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>' +
          'Recorded in the audit trail with your name and time — can’t be edited later.</span>' +
        '<span class="rd-why" id="m-why"></span>' +
        '<span class="rd-btns"><button class="abtn" type="button" data-m="x">Cancel</button>' +
        '<button class="abtn ' + (opts.danger ? 'danger solid' : 'prim') + '" type="button" data-m="ok" disabled title="Ctrl + Enter">' + R.esc(opts.confirm || 'Confirm') + '</button></span></footer>';
    document.body.appendChild(sc); document.body.appendChild(m);
    var r = m.querySelector('#m-r'), n = m.querySelector('#m-n'), f = m.querySelector('#m-f'), ok = m.querySelector('[data-m="ok"]'), why = m.querySelector('#m-why'), cnt = m.querySelector('#m-cnt');
    var check = function(){
      var len = n.value.trim().length;
      cnt.textContent = len >= 3 ? '✓' : len + ' / 3 characters minimum'; cnt.classList.toggle('ok', len >= 3);
      var miss = f && !f.value ? 'Choose ' + opts.field.label.toLowerCase() : !r.value ? 'Choose a reason' : len < 3 ? 'Add a short note' : '';
      ok.disabled = !!miss; why.textContent = miss;
    };
    m.querySelectorAll('input[name="m-rr"]').forEach(function(x){ x.addEventListener('change', function(){ r.value = x.value; check(); }); });
    r.addEventListener('change', function(){ var x = m.querySelector('input[name="m-rr"][value="' + r.value.replace(/"/g, '\\"') + '"]'); if (x) x.checked = true; check(); });
    n.addEventListener('input', check); if (f) f.addEventListener('change', check);
    m.addEventListener('keydown', function(e){ if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !ok.disabled){ e.preventDefault(); ok.click(); } });
    m.addEventListener('click', function(e){
      var b = e.target.closest('[data-m]'); if (!b) return;
      if (b.dataset.m === 'x') return UI.closeReason();
      if (b.disabled) return;
      var rv = r.value, nv = n.value.trim(), fv = f ? f.value : null; UI.closeReason();
      if (opts.onConfirm) opts.onConfirm(rv, nv, fv);
    });
    sc.addEventListener('click', UI.closeReason);
    check();
    if (f) f.focus(); else { var first = m.querySelector('input[name="m-rr"]'); if (first) first.focus(); }
  };
  UI.closeReason = function(){
    var m = $('modal'), s = $('mscrim');
    /* ids go at once (a new dialog can open straight away); the old one fades out, then leaves */
    [m, s].forEach(function(x){ if (!x) return; x.removeAttribute('id'); x.classList.add('out'); setTimeout(function(){ x.remove(); }, 190); });
  };

  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape'){ if ($('modal')) return UI.closeReason(); UI.closePop(); UI.closeDrill(); }
  });

  /* ── dropdown list (28 Oct 2026): the open state of every single-choice <select>, drawn by us ─────────
     The native select stays the source of truth — value, change events and form posts are untouched; only
     its popup is replaced by a designed list (rounded panel, 36px rows, tick on the chosen one, keyboard:
     ↑ ↓ Home End, Enter / Space, Esc, Tab, type-ahead). Touch keeps the platform picker. */
  var CS = null;
  function csClose(refocus){
    if (!CS) return;
    var c = CS; CS = null;
    c.pop.classList.add('out'); setTimeout(function(){ c.pop.remove(); }, 120);
    c.sel.classList.remove('cs-open'); c.sel.removeAttribute('aria-expanded');
    if (refocus) c.sel.focus({ preventScroll:true });
  }
  function csPick(i){
    if (!CS) return;
    var sel = CS.sel, o = CS.opts[i]; if (!o || o.disabled) return;
    csClose(true);
    if (sel.selectedIndex !== o.index){
      sel.selectedIndex = o.index;
      sel.dispatchEvent(new Event('input', { bubbles:true }));
      sel.dispatchEvent(new Event('change', { bubbles:true }));
    }
  }
  function csActive(i){
    if (!CS) return;
    var items = CS.pop.querySelectorAll('.cs-o');
    CS.act = Math.max(0, Math.min(items.length - 1, i));
    items.forEach(function(b, k){ b.classList.toggle('act', k === CS.act); });
    var b = items[CS.act]; if (b) b.scrollIntoView({ block:'nearest' });
  }
  function csOpen(sel){
    csClose(false); UI.closePop && UI.closePop();
    var opts = [].filter.call(sel.options, function(o){ return !o.hidden && o.style.display !== 'none'; });
    if (!opts.length) return;
    var pop = document.createElement('div'); pop.className = 'cs-pop'; pop.setAttribute('role', 'listbox');
    if (sel.getAttribute('aria-label')) pop.setAttribute('aria-label', sel.getAttribute('aria-label'));
    var html = '', lastGroup = null;
    opts.forEach(function(o, i){
      var g = o.parentNode.tagName === 'OPTGROUP' ? o.parentNode : null;
      if (g && g !== lastGroup){ html += '<div class="cs-g">' + R.esc(g.label) + '</div>'; }
      lastGroup = g;
      var on = o.index === sel.selectedIndex;
      html += '<button type="button" class="cs-o' + (on ? ' on' : '') + (o.dataset.sub ? ' sub' : '') + '" role="option" aria-selected="' + on + '" data-i="' + i + '"' + (o.disabled ? ' disabled aria-disabled="true"' : '') + '>' +
        '<span>' + R.esc(o.dataset.all || o.text) + '</span>' + (on ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>' : '') + '</button>';
    });
    pop.innerHTML = html;
    document.body.appendChild(pop);
    /* under the field (or above when there is no room), at least as wide as the field, inside the window */
    var z = UI.zoom ? UI.zoom() : 1, r = sel.getBoundingClientRect(), W = window.innerWidth / z, H = window.innerHeight / z;
    var top = r.bottom / z + 6, left = r.left / z, w = Math.max(r.width / z, pop.offsetWidth);
    pop.style.minWidth = (r.width / z) + 'px';
    var below = H - top - 12, above = r.top / z - 18, ph = pop.offsetHeight;
    if (ph > below && above > below){ pop.classList.add('up'); pop.style.maxHeight = Math.min(340, above) + 'px'; top = r.top / z - 6 - Math.min(ph, Math.min(340, above)); }
    else pop.style.maxHeight = Math.min(340, Math.max(160, below)) + 'px';
    pop.style.top = Math.round(top) + 'px';
    pop.style.left = Math.round(Math.max(8, Math.min(W - w - 8, left))) + 'px';
    CS = { sel:sel, pop:pop, opts:opts, act:0 };
    sel.classList.add('cs-open'); sel.setAttribute('aria-expanded', 'true');
    var cur = opts.findIndex(function(o){ return o.index === sel.selectedIndex; });
    csActive(cur < 0 ? 0 : cur);
    pop.addEventListener('mousedown', function(e){ e.preventDefault(); });          /* keep focus on the select */
    pop.addEventListener('click', function(e){ var b = e.target.closest('.cs-o'); if (b && !b.disabled) csPick(+b.dataset.i); });
    pop.addEventListener('mousemove', function(e){ var b = e.target.closest('.cs-o'); if (b && !b.disabled && +b.dataset.i !== CS.act){ CS.act = +b.dataset.i; pop.querySelectorAll('.cs-o').forEach(function(x, k){ x.classList.toggle('act', k === CS.act); }); } });
  }
  var csOk = function(el){ return el && el.tagName === 'SELECT' && !el.multiple && !(el.size > 1) && !el.disabled && !el.closest('.no-cs'); };
  var csTouch = false;
  document.addEventListener('pointerdown', function(e){ csTouch = e.pointerType === 'touch'; }, true);
  document.addEventListener('mousedown', function(e){
    var sel = e.target.closest && e.target.closest('select');
    if (CS && !e.target.closest('.cs-pop') && sel !== CS.sel) csClose(false);
    if (!csOk(sel) || csTouch || e.button !== 0) return;
    e.preventDefault();
    if (CS && CS.sel === sel){ csClose(true); return; }
    sel.focus({ preventScroll:true }); csOpen(sel);
  }, true);
  document.addEventListener('keydown', function(e){
    if (CS){
      var k = e.key, n = CS.opts.length;
      if (k === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); return csClose(true); }
      if (k === 'Tab'){ return csClose(false); }
      if (k === 'ArrowDown'){ e.preventDefault(); var i = CS.act; do { i++; } while (i < n && CS.opts[i].disabled); return csActive(i < n ? i : CS.act); }
      if (k === 'ArrowUp'){ e.preventDefault(); var j = CS.act; do { j--; } while (j >= 0 && CS.opts[j].disabled); return csActive(j >= 0 ? j : CS.act); }
      if (k === 'Home'){ e.preventDefault(); return csActive(0); }
      if (k === 'End'){ e.preventDefault(); return csActive(n - 1); }
      if (k === 'Enter' || k === ' '){ e.preventDefault(); return csPick(CS.act); }
      if (k.length === 1 && /\S/.test(k)){
        var from = CS.act + 1, hit = -1;
        for (var t = 0; t < n; t++){ var q = (from + t) % n; if (!CS.opts[q].disabled && CS.opts[q].text.trim().toLowerCase().indexOf(k.toLowerCase()) === 0){ hit = q; break; } }
        if (hit >= 0){ e.preventDefault(); csActive(hit); }
      }
      return;
    }
    var el = document.activeElement;
    if (csOk(el) && (e.key === ' ' || e.key === 'Enter' || (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')))){ e.preventDefault(); csOpen(el); }
  }, true);
  window.addEventListener('resize', function(){ csClose(false); });
  document.addEventListener('scroll', function(e){ if (CS && !(e.target.closest && e.target.closest('.cs-pop'))) csClose(false); }, true);
  document.addEventListener('focusin', function(e){ if (CS && e.target !== CS.sel && !e.target.closest('.cs-pop')) csClose(false); });

  window.UI = UI;
})();
