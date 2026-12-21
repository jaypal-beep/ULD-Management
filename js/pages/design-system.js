/* Design system page (3 Nov 2026). Builds the parts that must stay true to the app: colour values read from the tokens at
   run time, the header and side menu copied from the live shell, the live KPI row and charts, the HTML under each example
   (taken from the example itself), and the full token list from css/tokens.css. */
(function(){
  var $ = function(id){ return document.getElementById(id); };
  var M = window.MOCK || {};
  var root = document.documentElement;
  var raw = function(n){ return getComputedStyle(root).getPropertyValue(n).trim(); };
  var esc = function(s){ return R.esc(String(s)); };

  /* a token's colour as hex: custom properties come back unresolved ("var(--x)"), so a probe resolves them */
  var probe = document.createElement('i'); probe.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden'; document.body.appendChild(probe);
  function hex(v){
    probe.style.backgroundColor = ''; probe.style.backgroundColor = v.indexOf('--') === 0 ? 'var(' + v + ')' : v;
    var c = getComputedStyle(probe).backgroundColor, m = c.match(/[\d.]+/g);
    if (!probe.style.backgroundColor || !m) return null;
    var h = '#' + m.slice(0, 3).map(function(x){ return ('0' + Math.round(+x).toString(16)).slice(-2); }).join('').toUpperCase();
    return m.length > 3 && +m[3] < 1 ? h + ' · ' + Math.round(+m[3] * 100) + '%' : h;
  }
  function lum(h){ var c = [1, 3, 5].map(function(i){ var v = parseInt(h.substr(i, 2), 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
  var inkOn = function(h){ return h && lum(h.slice(0, 7)) > .35 ? '#101328' : '#FFFFFF'; };

  function copy(text, what){
    var done = function(){ if (window.UI && UI.toast) UI.toast('Copied', what || text); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function(){ fallback(); });
    else fallback();
    function fallback(){ var t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e){} t.remove(); }
  }

  /* ── colour swatches ─────────────────────────────────────────── */
  [].forEach.call(document.querySelectorAll('[data-sw]'), function(box){
    box.innerHTML = box.dataset.sw.split('|').map(function(p){
      var k = p.split(':')[0], d = p.slice(k.length + 1), h = hex(k) || raw(k);
      return '<button type="button" class="ds-sw" data-copy="var(' + k + ')"><span class="c" style="background:var(' + k + ')"></span>' +
        '<span class="t"><b>' + esc(d) + '</b><code>' + k + '</code><span>' + esc(h || '') + '</span></span></button>';
    }).join('');
  });

  /* ── the nine status families ──────────────────────────────────── */
  var FAM = [
    ['forest', 'Forest green', 'Serviceable, available, done'], ['teal', 'Teal blue', 'In use, assigned, in progress'],
    ['ocean', 'Ocean blue', 'In transit, in flight, info'], ['violet', 'Violet', 'Under maintenance'],
    ['amber', 'Amber brown', 'Damage pending inspection, Medium'], ['orange', 'Burnt orange', 'Missing, wrong location, High'],
    ['crimson', 'Crimson red', 'Unserviceable, quarantine, under repair, Critical'], ['slate', 'Slate grey', 'Unverified, no detection, neutral'],
    ['charcoal', 'Charcoal grey', 'Retired, written off']
  ];
  var ROLES = ['bg', 'bgs', 'bd', 'tx', 'solid', 'on', 'chart'];
  $('ds-fams').innerHTML = FAM.map(function(f){
    return '<div class="ds-fam"><div class="nm">' + f[1] + '<span>sc-' + f[0] + '</span></div>' + ROLES.map(function(r){
      var k = '--sc-' + f[0] + '-' + r, h = hex(k) || '';
      return '<div style="background:var(' + k + ');color:' + inkOn(h) + '" title="' + k + ' · click to copy" data-copy="var(' + k + ')"><em>' + r + '</em>' + h + '</div>';
    }).join('') + '</div>';
  }).join('');
  /* which ULD statuses use each family — read from the live maps, so this table follows any change */
  var use = {};
  var add = function(cls, label){ var f = String(cls || '').replace('sc-', ''); (use[f] = use[f] || []).indexOf(label) < 0 && use[f].push(label); };
  (M.statuses || []).forEach(function(s){ if (!s.off) add(s.cls, s.label); });
  [R.servCls, R.opsCls, R.maintCls, R.flagCls].forEach(function(map){ Object.keys(map || {}).forEach(function(k){ add(map[k], k === 'In-flight' ? 'In flight' : k); }); });
  var groups = (window.INV && INV.LIVE || []).map(function(b){ return [b.c, b.t]; });
  $('ds-fam-map').innerHTML = FAM.map(function(f){
    var g = groups.filter(function(x){ return raw(x[0]).indexOf('--sc-' + f[0] + '-') >= 0; }).map(function(x){ return x[1] + ' (dashboard group)'; });
    return '<tr><td><span class="sw" style="background:var(--sc-' + f[0] + '-chart)"></span><b>' + f[1] + '</b></td><td>' + f[2] + '</td><td>' +
      ((use[f[0]] || []).map(function(l){ return '<span class="sb sc-' + f[0] + '" style="margin:2px 4px 2px 0">' + esc(l) + '</span>'; }).join('') + (g.length ? '<div style="margin-top:4px;font-size:12px;color:var(--ink-3)">' + esc(g.join(' · ')) + '</div>' : '')) + '</td></tr>';
  }).join('');
  /* tones */
  var TONES = [['ok', 'Good, done'], ['p1', 'Critical'], ['p2', 'High, warning'], ['p3', 'Medium'], ['info', 'P4 / informational'], ['prog', 'In progress'], ['idle', 'Neutral, idle'], ['gap', 'Data gap'], ['risk', 'At risk']];
  $('ds-tones').innerHTML = TONES.map(function(t){
    var fam = (raw('--' + t[0]).match(/--sc-([a-z]+)/) || [])[1] || '—';
    return '<tr><td><code>.' + t[0] + '</code> · <code>--' + t[0] + '</code></td><td><span class="sw" style="background:var(--' + t[0] + ')"></span><span class="sw" style="background:var(--tint-' + t[0] + ')"></span><span class="sw" style="background:var(--ink-' + t[0] + ')"></span>' +
      '<span class="chip ' + t[0] + '">' + t[0] + '</span></td><td>' + fam + '</td><td>' + t[1] + '</td></tr>';
  }).join('');

  /* ── spacing ───────────────────────────────────────────────────── */
  $('ds-spaces').innerHTML = [[4, 'Tight: icon to text'], [8, 'Inside a control, between chips'], [12, 'Between controls, tile gap'], [16, 'Card gap, small padding'], [20, 'Card padding, card gap'], [24, 'Page padding'], [32, 'Section break'], [40, 'Large break']]
    .map(function(s){ return '<div class="ds-sp"><b>' + s[0] + 'px</b><span style="color:var(--ink-3)">' + s[1].split(',')[0] + '</span><span style="display:flex;align-items:center;gap:10px"><i style="width:' + s[0] * 4 + 'px"></i>' + s[1] + '</span></div>'; }).join('');

  /* ── icons ─────────────────────────────────────────────────────── */
  $('ds-icons').innerHTML = Object.keys(window.ICONS || {}).map(function(k){
    return '<button type="button" class="ds-ic" data-copy="icon(ICONS.' + k + ', 18)" title="icon(ICONS.' + k + ', 18)">' + icon(ICONS[k], 22) + '<span>' + k + '</span></button>';
  }).join('');
  $('ds-picos').innerHTML = ['pin', 'arrow', 'edit', 'warn', 'check', 'eye', 'minus', 'swap', 'wrench', 'clip', 'done', 'x', 'phone', 'tune', 'shield', 'ask', 'chev'].map(function(k){
    return '<button type="button" class="ds-ic" data-copy="R.pico(\'' + k + '\', 15)">' + R.pico(k, 20) + '<span>' + k + '</span></button>';
  }).join('');
  if ($('ds-adi') && ICONS.camera) $('ds-adi').innerHTML = icon(ICONS.camera, 17);

  /* ── header and side menu: copies of the live shell, not interactive. Taken once the shell has filled in its counts.
     The header keeps its ids (some header styles hang on them, e.g. #tz) — the real header comes first in the page, so
     the shell's lookups still find it; the menu's ids are dropped (the real menu comes after this page in the DOM). ── */
  function clone(sel, host, keepIds, fix){
    var src = document.querySelector(sel); if (!src || !host) return;
    var c = src.cloneNode(true);
    if (!keepIds){ c.removeAttribute('id'); [].forEach.call(c.querySelectorAll('[id]'), function(e){ e.removeAttribute('id'); }); }
    c.setAttribute('inert', ''); c.setAttribute('aria-hidden', 'true');
    if (fix) fix(c);
    host.innerHTML = ''; host.appendChild(c);
  }
  function shellCopies(){
    clone('.topbar', $('ds-topbar'), true, function(c){ c.style.height = 'var(--top-h,60px)'; });
    clone('.nav', $('ds-nav'), false, function(c){
      c.classList.add('open');
      c.style.cssText = 'position:static;transform:none;visibility:visible;width:248px;height:auto;max-height:none;box-shadow:none;transition:none';
    });
  }
  /* the header copy follows the real one (clock, counts), redrawn at most once a second */
  setTimeout(shellCopies, 400);
  var realTop = document.querySelector('.topbar'), pend = 0;
  if (realTop && window.MutationObserver) new MutationObserver(function(){
    if (pend) return; pend = setTimeout(function(){ pend = 0; clone('.topbar', $('ds-topbar'), true, function(c){ c.style.height = 'var(--top-h,60px)'; }); }, 1000);
  }).observe(realTop, { subtree:true, childList:true, characterData:true, attributes:true });

  /* ── status badges: every value in Administration › Statuses, as the app draws it ── */
  var dims = {}; (M.STATUS_DIMS || []).forEach(function(d){ dims[d[0]] = d[1]; });
  var byDim = {}; (M.statuses || []).forEach(function(s){ if (!s.off) (byDim[s.dim] = byDim[s.dim] || []).push(s); });
  $('ds-badges').innerHTML = Object.keys(byDim).map(function(d){
    return '<div class="ds-state" style="min-width:200px"><span>' + esc(dims[d] || d) + '</span><div class="ds-row" style="gap:6px">' +
      byDim[d].map(function(s){ return R.sb(s.label, s.cls); }).join('') + '</div></div>';
  }).join('');

  /* ── live inventory KPIs (the dashboard component, with its hover breakdown) ── */
  if (window.INV && INV.render && M.ulds) INV.render($('ds-kpis'), M.ulds, { scope:'All airports' });

  /* ── a chart tooltip, drawn in place ───────────────────────────── */
  if (window.Charts && Charts.tip){
    var tipHtml = Charts.tip({ t:'T2 Staging', total:'39', rowsTitle:'By status',
      meter:{ pct:75, cls:'ok', t:'39 of 52 positions used · 75%' },
      rows:[{ c:'var(--st-repair)', n:'Under repair', v:'0', s:'0%' }, { c:'var(--st-asg)', n:'Assigned', v:'6', s:'15%' },
            { c:'var(--st-unasg)', n:'Unassigned', v:'32', s:'82%', on:true }, { c:'var(--st-missing)', n:'Missing', v:'1', s:'3%' }],
      notes:[{ t:'◐ Part of this place is on manual capture (camera out)', warn:true }], foot:'Click a segment to open its ULDs' });
    $('ds-ctip').innerHTML = '<div class="kp-tip" style="position:static;width:300px">' + tipHtml + '</div>';
  }

  /* ── overlays: the real ones ───────────────────────────────────── */
  $('ds-pop').addEventListener('click', function(e){
    UI.pop(e.currentTarget, '<div class="ph">Sort by</div><button type="button" class="on">Priority <span class="n">24</span></button><button type="button">Time to breach</button><button type="button">Newest first</button><div class="psep"></div><button type="button">Export CSV</button>', function(){ UI.closePop(); });
  });
  $('ds-drill').addEventListener('click', function(){
    UI.drill({ title:'AKE 12345 EK', action:{ label:'Open in Registry', run:function(){ UI.closeDrill(); } },
      tabs:[{ label:'Overview', render:function(){ return '<div class="vr-strip vr-facts"><div><span>Zone</span><b>T1 BMA</b><em>Row B · B-04</em></div><div><span>Status</span><b>Assigned</b><em>EK 501</em></div></div><p class="note" style="margin-top:12px">Drawer body — any content. Title only, no sub-line; the main action sits in the header.</p>'; } },
            { label:'Timeline', render:function(){ return '<p class="note">Timeline tab.</p>'; } }] });
  });
  var reasonOpts = function(danger){ return { title:danger ? 'Write off ULD' : 'Correct location', sub:'AKE 12345 EK', from:'T1 BMA', to:danger ? 'Written off' : 'T2 STG',
    reasons:danger ? ['Beyond repair', 'Lost'] : ['Correction', 'New information'], danger:danger, confirm:danger ? 'Write off' : 'Confirm',
    onConfirm:function(){ UI.toast('Saved', danger ? 'AKE 12345 EK written off' : 'AKE 12345 EK moved to T2 STG'); } }; };
  $('ds-reason').addEventListener('click', function(){ UI.reason(reasonOpts(false)); });
  $('ds-reason-d').addEventListener('click', function(){ UI.reason(reasonOpts(true)); });
  $('ds-toast').addEventListener('click', function(){ UI.toast('Saved', 'AKE 12345 EK moved to T2 STG'); });
  /* skeleton: replay it on the sample (held 2.5 s so it can be looked at) */
  $('ds-sk-go').addEventListener('click', function(){ UI.skeleton($('ds-sk-t'), { ms:2500 }); });
  $('ds-sk-keep').addEventListener('click', function(){ UI.skeleton($('ds-sk-t'), { ms:2500, keep:true }); });

  /* ── charts ────────────────────────────────────────────────────── */
  function charts(){
    if (!window.Charts || !Charts.HAS) return;
    var cssv = Charts.cssv, Z = ['T1 BMA', 'T2 BMA', 'T2 Staging', 'Apron East', 'Workshop'];
    var G = [['Under repair', '--st-repair', [0, 0, 0, 0, 24]], ['Assigned', '--st-asg', [18, 26, 6, 36, 0]], ['Unassigned', '--st-unasg', [0, 0, 32, 32, 0]],
             ['In flight', '--st-flight', [0, 0, 0, 0, 0]], ['Missing', '--st-missing', [0, 0, 1, 0, 0]]];
    var tot = Z.map(function(z, i){ return G.reduce(function(t, g){ return t + g[2][i]; }, 0); });
    var lbl = { color:cssv('--ink-2'), fontSize:12, fontWeight:600, fontFamily:'Manrope, sans-serif' };
    Charts.mk($('ds-ch1'), function(){
      var b = Charts.base();
      return Object.assign(b, {
        tooltip:Object.assign({}, b.tooltip, { trigger:'axis', axisPointer:Charts.band(), formatter:function(ps){
          var i = ps[0].dataIndex, hv = Charts.hovered($('ds-ch1'));
          return Charts.tip({ t:Z[i], total:String(tot[i]), rowsTitle:'By status', rows:G.map(function(g, k){ return { c:cssv(g[1]), n:g[0], v:String(g[2][i]), s:tot[i] ? Math.round(g[2][i] / tot[i] * 100) + '%' : '0%', on:hv === k }; }), foot:'Click a segment to open its ULDs' }); } }),
        grid:{ left:36, right:10, top:22, bottom:28 },
        xAxis:Object.assign({ type:'category', data:Z }, Charts.axis(), { splitLine:{ show:false }, axisLabel:lbl }),
        yAxis:Object.assign({ type:'value', minInterval:1 }, Charts.axis()),
        series:G.map(function(g){ return Object.assign({ name:g[0], type:'bar', stack:'s', barWidth:'44%', itemStyle:{ color:cssv(g[1]), borderRadius:0, borderWidth:0 }, data:g[2] }, Charts.lift()); })
          .concat([{ name:'Total', type:'bar', stack:'s', silent:true, tooltip:{ show:false }, itemStyle:{ color:'transparent' }, barWidth:'44%',
            label:{ show:true, position:'top', color:cssv('--ink-2'), fontSize:12, fontWeight:700, fontFamily:'Manrope, sans-serif', formatter:function(p){ return tot[p.dataIndex]; } }, data:Z.map(function(){ return 0; }) }])
      });
    }, null, { rows:true });
    $('ds-lg1').innerHTML = G.map(function(g){ return '<span class="lg"><i style="background:var(' + g[1] + ')"></i>' + g[0] + '</span>'; }).join('');
    var A = [['< 6 h', 38, '--f-done'], ['6–24 h', 106, '--f-done'], ['1–2 d', 62, '--f-risk'], ['2–3 d', 15, '--f-warn'], ['3–7 d', 13, '--f-late'], ['> 7 d', 0, '--f-late']];
    Charts.mk($('ds-ch2'), function(){
      var b = Charts.base();
      return Object.assign(b, {
        tooltip:Object.assign({}, b.tooltip, { trigger:'axis', axisPointer:Charts.band(), formatter:function(ps){ var a = A[ps[0].dataIndex]; return Charts.tip({ t:'Idle for ' + a[0], total:String(a[1]) }); } }),
        grid:{ left:36, right:10, top:22, bottom:28 },
        xAxis:Object.assign({ type:'category', data:A.map(function(a){ return a[0]; }) }, Charts.axis(), { splitLine:{ show:false }, axisLabel:lbl }),
        yAxis:Object.assign({ type:'value', minInterval:1 }, Charts.axis()),
        series:[Object.assign({ type:'bar', barWidth:'44%', data:A.map(function(a){ return { value:a[1], itemStyle:{ color:cssv(a[2]), borderRadius:0 } }; }),
          label:{ show:true, position:'top', color:cssv('--ink-2'), fontSize:12, fontWeight:700, fontFamily:'Manrope, sans-serif' } }, Charts.lift())]
      });
    }, null, { rows:true });
    $('ds-lg2').innerHTML = [['--f-done', 'Under 24 h'], ['--f-risk', '1–2 days'], ['--f-warn', 'Over 48 h limit'], ['--f-late', 'Over 3 days']].map(function(x){ return '<span class="lg"><i style="background:var(' + x[0] + ')"></i>' + x[1] + '</span>'; }).join('');
  }
  charts();

  /* ── "HTML" under every example: its own markup, so it is always exactly what is shown ── */
  /* one element per line, indented; an element holding only text (or an svg icon) stays on one line */
  var VOID = /^<(input|br|img|hr|meta|link)\b/i;
  function pretty(html){
    var svgs = [], out = [], open = [], ind = function(n){ return new Array(n + 1).join('  '); };
    /* an inline svg icon is one piece of text here, so it never spreads over lines */
    html = html.replace(/<svg[\s\S]*?<\/svg>/g, function(s){ svgs.push(s.replace(/>\s+</g, '><')); return '\u0001' + (svgs.length - 1) + '\u0002'; });
    html.replace(/>\s+</g, '><').trim().split(/(?=<)/).forEach(function(t){
      t = t.trim(); if (!t) return;
      if (/^<\//.test(t)){
        var top = open.pop();
        if (top && top.simple) out[top.line] += t;          /* only text inside: close on the same line */
        else out.push(ind(open.length) + t);
        return;
      }
      if (t.charAt(0) !== '<'){ out.push(ind(open.length) + t); return; }
      if (open.length) open[open.length - 1].simple = false;
      out.push(ind(open.length) + t);
      if (!VOID.test(t) && !/\/>$/.test(t)) open.push({ line:out.length - 1, simple:true });
    });
    return out.join('\n').replace(/\u0001(\d+)\u0002/g, function(m, i){ return svgs[+i]; });
  }
  [].forEach.call(document.querySelectorAll('.ds-demo[data-code]'), function(d){
    var src = pretty(d.innerHTML.replace(/ (inert|aria-hidden="true" inert)=""/g, '').replace(/ id="ds-[^"]*"/g, ''));
    var det = document.createElement('details'); det.className = 'ds-src';
    det.innerHTML = '<summary>HTML</summary><div class="ds-code"><pre></pre><button class="cp" type="button">Copy</button></div>';
    det.querySelector('pre').textContent = src;
    d.parentNode.insertBefore(det, d.nextSibling);
  });

  /* ── all tokens, from css/tokens.css ───────────────────────────── */
  var names = [];
  [].forEach.call(document.styleSheets, function(ss){
    if (!/tokens\.css$/.test(ss.href || '')) return;
    var walk = function(rules){ [].forEach.call(rules, function(r){
      if (r.cssRules && !r.style) return walk(r.cssRules);
      if (!r.style || !/:root/.test(r.selectorText || '')) return;
      for (var i = 0; i < r.style.length; i++){ var p = r.style[i]; if (p.indexOf('--') === 0 && names.indexOf(p) < 0) names.push(p); }
    }); };
    try { walk(ss.cssRules); } catch (e){}
  });
  names.sort();
  var rows = names.map(function(n){
    var v = raw(n), h = /^(#|rgb|hsl|var\(--)/.test(v) && !/,\s*0 /.test(v) ? hex(n) : null;
    return { n:n, html:'<tr data-copy="var(' + n + ')" style="cursor:pointer"><td><code>' + n + '</code></td><td style="font:500 12px var(--f-mono);word-break:break-all">' + esc(v) + (h && h !== v.toUpperCase() ? ' <span style="color:var(--ink-3)">→ ' + h + '</span>' : '') + '</td><td>' + (h ? '<span class="sw" style="background:var(' + n + ')"></span>' : '') + '</td></tr>' };
  });
  function tk(){ var q = $('ds-tk-q').value.trim().toLowerCase(), L = rows.filter(function(r){ return !q || r.n.indexOf(q) >= 0; });
    $('ds-tk').innerHTML = L.map(function(r){ return r.html; }).join(''); $('ds-tk-n').textContent = L.length + ' of ' + rows.length + ' tokens'; }
  $('ds-tk-q').addEventListener('input', tk); tk();

  /* ── copy on click: swatches, icons, tokens, code blocks ───────── */
  document.addEventListener('click', function(e){
    var cp = e.target.closest('.ds-code .cp');
    if (cp){ copy(cp.parentNode.querySelector('pre').textContent, 'HTML copied'); cp.textContent = 'Copied'; cp.classList.add('ok'); setTimeout(function(){ cp.textContent = 'Copy'; cp.classList.remove('ok'); }, 1400); return; }
    var c = e.target.closest('[data-copy]'); if (c && $('ds-main').contains(c)) copy(c.dataset.copy);
  });
  /* examples are for looking: links and buttons inside them do nothing (the overlay buttons and copy controls aside) */
  [].forEach.call(document.querySelectorAll('.ds-demo a[href]'), function(a){ a.addEventListener('click', function(e){ e.preventDefault(); }); });

  /* ── contents + where you are ──────────────────────────────────── */
  var toc = $('ds-toc'), html = '<span class="tt">Contents</span>', last = '';
  [].forEach.call(document.querySelectorAll('.ds-sec'), function(s){
    if (s.dataset.g && s.dataset.g !== last){ html += '<div class="grp">' + esc(s.dataset.g) + '</div>'; last = s.dataset.g; }
    html += '<a href="#' + s.id + '" data-id="' + s.id + '">' + esc(s.dataset.t) + '</a>';
    [].forEach.call(s.querySelectorAll(':scope > .ds-sub[data-t]'), function(u){ html += '<a class="l2" href="#' + u.id + '" data-id="' + u.id + '">' + esc(u.dataset.t) + '</a>'; });
  });
  toc.innerHTML = html;
  var stage = $('stage');
  toc.addEventListener('click', function(e){
    var a = e.target.closest('a[data-id]'); if (!a) return; e.preventDefault();
    var t = $(a.dataset.id); if (t) t.scrollIntoView({ behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block:'start' });
    history.replaceState(null, '', '#' + a.dataset.id);
  });
  var marks = [].slice.call(document.querySelectorAll('.ds-sec, .ds-sec > .ds-sub[data-t]'));
  function spy(){
    var top = stage.getBoundingClientRect().top + 80, cur = marks[0];
    marks.forEach(function(m){ if (m.getBoundingClientRect().top <= top) cur = m; });
    [].forEach.call(toc.querySelectorAll('a'), function(a){ a.classList.toggle('on', a.dataset.id === cur.id); });
  }
  stage.addEventListener('scroll', spy, { passive:true }); spy();
  if (location.hash && $(location.hash.slice(1))) setTimeout(function(){ $(location.hash.slice(1)).scrollIntoView(); }, 50);
})();
