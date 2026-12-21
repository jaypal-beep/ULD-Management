/* ECharts presets, matching the reference (SVG renderer, theme from CSS vars).
   Every chart is registered with a builder so it can be rebuilt on skin change. */
(function(){
  var HAS = typeof echarts !== 'undefined';
  /* sharp tooltip text: ECharts moves its tooltip with translate3d + will-change, which puts the card on its own GPU
     layer — the text is then drawn as a scaled bitmap and reads soft at 125 % / 150 % display scaling or with the text
     size changed. Told the browser has no transforms, it places the card with left / top and draws the text normally */
  if (HAS && echarts.env){ echarts.env.transform3dSupported = false; echarts.env.transformSupported = false; }
  var REG = [];
  function cssv(n){ return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }

  /* version 2.2 (Design.md §8.3): recessive solid hairline grid, no axis lines, and one
     tooltip card for every chart — appended to the page so a card edge never clips it */
  function base(){
    return {
      textStyle:{ fontFamily:'Manrope, sans-serif', color:cssv('--ink-2') },
      animationDuration:500, animationDurationUpdate:300, animationEasingUpdate:'cubicOut',
      stateAnimation:{ duration:160, easing:'cubicOut' },
      tooltip:{ appendToBody:true, className:'ctip-box', backgroundColor:cssv('--panel'), borderColor:cssv('--edge'), borderWidth:1,
        /* no slide between positions: a moving tooltip is drawn as a GPU layer and could settle on a part pixel (soft text) */
        padding:0, showDelay:0, hideDelay:60, transitionDuration:0,
        extraCssText:'border-radius:14px;box-shadow:' + cssv('--sh-2') + ';overflow:hidden',
        textStyle:{ color:cssv('--ink'), fontSize:12.5, fontFamily:'Manrope, sans-serif' } }
    };
  }
  function axis(){
    return {
      axisLine:{ show:false },
      axisTick:{ show:false },
      axisLabel:{ color:cssv('--ink-3'), fontSize:11.5, fontFamily:'Manrope, sans-serif', margin:10 },
      splitLine:{ lineStyle:{ color:cssv('--rule'), width:1 } }
    };
  }
  /* the column / row under the pointer: a soft brand band, so the reader sees what the tooltip is about */
  function band(){ return { type:'shadow', shadowStyle:{ color:cssv('--track'), opacity:.75 }, z:0 }; }
  /* hovered mark stays, its neighbours step back */
  function lift(){ return { emphasis:{ focus:'self', blurScope:'coordinateSystem' }, blur:{ itemStyle:{ opacity:.28 }, label:{ opacity:.45 } } }; }
  function legend(){ return { top:0, right:10, icon:'circle', itemWidth:8, itemHeight:8, itemGap:16, textStyle:{ color:cssv('--ink-2'), fontSize:12 } }; }

  /* 29 Oct 2026, the Dashboard chart look for every module: the theme colour as a gradient (bars) or a gradient line over a
     soft fill fading to the baseline (area lines), white-filled points, a dashed grid and labels in the category face */
  function pri(){
    var p = String(cssv('--btn-pri')).trim(), m = /^#([0-9a-f]{6})$/i.exec(p);
    return { c:p, g1:cssv('--pri-g1') || p, g2:cssv('--pri-g2') || p, rgb:m ? [0, 2, 4].map(function(k){ return parseInt(m[1].substr(k, 2), 16); }).join(',') : '37,99,235',
      night:document.documentElement.getAttribute('data-view') !== 'day' };
  }
  function dash(){ return { lineStyle:{ color:cssv('--edge'), type:'dashed' } }; }
  function lbl(o){ return Object.assign({ color:cssv('--ink-2'), fontSize:12, fontWeight:600, fontFamily:'Manrope, sans-serif' }, o || {}); }
  /* bar fill: the theme gradient (along the bar), or a flat colour when the bar has a meaning of its own */
  function grad(horiz, col){
    if (col || !HAS) return col || pri().c;
    var P = pri(); return new echarts.graphic.LinearGradient(0, 0, horiz ? 1 : 0, horiz ? 0 : 1, [{ offset:0, color:horiz ? P.g2 : P.g1 }, { offset:1, color:horiz ? P.g1 : P.g2 }]);
  }
  /* an area-line series in the theme colour (or col); o.dots shows every point (few points), else only the hovered one */
  function area(o){
    o = o || {}; var P = pri(), c = o.col || P.c, m = /^#([0-9a-f]{6})$/i.exec(String(c).trim());
    var rgb = o.col ? (m ? [0, 2, 4].map(function(k){ return parseInt(m[1].substr(k, 2), 16); }).join(',') : P.rgb) : P.rgb;
    var line = !o.col && HAS ? new echarts.graphic.LinearGradient(0, 0, 1, 0, [{ offset:0, color:P.g1 }, { offset:1, color:P.g2 }]) : c;
    return { type:'line', smooth:.25, smoothMonotone:'x', z:3, symbol:'circle', symbolSize:o.dots ? 10 : 9, showSymbol:!!o.dots, showAllSymbol:!!o.dots,
      lineStyle:{ width:2.5, cap:'round', join:'round', color:line },
      itemStyle:{ color:cssv('--panel'), borderColor:c, borderWidth:2 },
      emphasis:{ scale:1.3, itemStyle:{ color:c, borderColor:cssv('--panel'), borderWidth:2.5, shadowBlur:8, shadowColor:'rgba(' + rgb + ',.45)' } },
      areaStyle:o.fill === false ? undefined : { color:HAS ? new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset:0, color:'rgba(' + rgb + ',' + (P.night ? .38 : .26) + ')' }, { offset:1, color:'rgba(' + rgb + ',.02)' }]) : 'transparent' } };
  }
  /* the crosshair for a line chart: a dashed hairline in the theme colour */
  function cross(){ return { type:'line', lineStyle:{ color:'rgba(' + pri().rgb + ',.35)', width:1, type:'dashed' } }; }

  /* tooltip card: title + total, an optional subline and meter, one row per series
     (colour key · name · value · share), an optional warning, and what a click does.
     Every string is escaped here — names come from data. */
  function esc(v){ return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function tip(o){
    var sub = o.sub ? '<div class="ct-s">' + String(o.sub).split('<br>').map(esc).join('<br>') + '</div>' : '';   /* a sub may hold line breaks */
    var meter = o.meter ? '<div class="ct-m"><span class="ct-mb"><i class="' + (o.meter.cls || '') + '" style="width:' + Math.max(0, Math.min(100, o.meter.pct)) + '%"></i></span><span>' + esc(o.meter.t) + '</span></div>' : '';
    var rows = o.rows && o.rows.length ? '<div class="ct-rs">' + (o.rowsTitle ? '<div class="ct-rt">' + esc(o.rowsTitle) + '</div>' : '') + o.rows.map(function(r){
      return '<div class="ct-r' + (r.on ? ' on' : '') + (String(r.v) === '0' ? ' z' : '') + '"><i style="background:' + r.c + '"></i><span>' + esc(r.n) + '</span><b>' + esc(r.v) + '</b>' +
        (r.s != null ? '<em>' + esc(r.s) + '</em>' : '') + '</div>';
    }).join('') + '</div>' : '';
    var h;
    /* 29 Oct 2026, dashboard layout (o.total): title · "Total ULD  n" · the breakdown (number, then %) · then the extras
       (occupancy, flight / zone detail, warnings) — the count is read first, the context after */
    if (o.total != null) h = '<div class="ctip ct-tot"><div class="ct-h"><b>' + esc(o.t) + '</b></div>' +
      '<div class="ct-t"><span>' + esc(o.totalLabel || 'Total ULD') + '</span><b>' + esc(o.total) + '</b></div>' +
      (o.totalSub ? '<div class="ct-ts">' + esc(o.totalSub) + '</div>' : '') + rows + meter + sub;
    else h = '<div class="ctip"><div class="ct-h"><b>' + esc(o.t) + '</b>' + (o.v != null ? '<span>' + esc(o.v) + '</span>' : '') + '</div>' + sub + meter + rows;
    (o.notes || []).forEach(function(n){ h += '<div class="ct-n' + (n.warn ? ' warn' : '') + '">' + esc(n.t) + '</div>'; });
    if (o.foot) h += '<div class="ct-f">' + esc(o.foot) + '</div>';
    return h + '</div>';
  }
  /* which series the pointer is on, for an axis tooltip to mark its row */
  function hovered(el){ var c = HAS && el && echarts.getInstanceByDom(el); return c && c.__hov != null ? c.__hov : -1; }

  /* el + build() → registered instance; returns the echarts instance */
  /* o.rows: a bar chart on a category axis — the whole row / column under the pointer
     is highlighted (with lift() the rest steps back), not only the exact bar you are on */
  /* tooltip beside the pointer (right, or left when it would leave the window), never off screen */
  function place(el){
    return function(pt, ps, dom, rect, size){
      var r = el.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight, w = size.contentSize[0], h = size.contentSize[1];
      var x = r.left + pt[0] + 18; if (x + w > W - 12) x = r.left + pt[0] - w - 18;
      var y = Math.max(12, Math.min(H - h - 12, r.top + pt[1] - h / 2));
      /* whole SCREEN pixels: a part-pixel position renders the tooltip's text blurred. ECharts rounds to whole CSS pixels,
         but with display scaling (125 %) or the text-size zoom a CSS pixel is not a screen pixel — so snap to the smallest
         CSS step that is whole in both (125 % → every 4 px, 150 % → 2 px, 100 % / 200 % → 1 px) */
      var k = (window.devicePixelRatio || 1) * (window.UI && UI.zoom ? UI.zoom() : 1), s = 1;
      while (s < 8 && Math.abs(s * k - Math.round(s * k)) > .01) s++;
      var px = function(v){ return Math.round(v / s) * s; };
      return [px(Math.max(12, x)) - r.left, px(y) - r.top];
    };
  }
  function mk(el, build0, onClick, o){
    if (!HAS || !el) return null;
    var build = function(){ var op = build0(); if (op.tooltip && !op.tooltip.position) op.tooltip.position = place(el); return op; };
    var c = echarts.init(el, null, { renderer:'svg' });
    c.setOption(build());
    if (o && o.rows){
      var cur = -1;
      var off = function(){ if (cur >= 0){ c.dispatchAction({ type:'downplay' }); cur = -1; } };
      c.on('updateAxisPointer', function(e){
        var ax = e.axesInfo && e.axesInfo[0], i = ax && typeof ax.value === 'number' ? ax.value : -1;
        if (i === cur) return; off(); if (i < 0) return;
        /* after the axis pointer's own highlight (that one never blurs), so the rest of the chart steps back */
        cur = i; setTimeout(function(){ if (cur === i && !c.isDisposed()) c.dispatchAction({ type:'highlight', seriesIndex:c.getOption().series.map(function(s, k){ return k; }), dataIndex:i }); }, 0);
      });
      c.on('globalout', off);
    }
    c.on('mouseover', function(p){ c.__hov = p.componentType === 'series' ? p.seriesIndex : null; });
    c.on('mouseout', function(){ c.__hov = null; });
    if (onClick) c.on('click', onClick);
    REG.push({ el:el, c:c, build:build, onClick:onClick });
    return c;
  }
  function rebuildAll(){
    REG.forEach(function(h){ h.c.clear(); h.c.setOption(h.build(), true); });
  }
  function disposeIn(root){
    REG = REG.filter(function(h){
      if (root.contains(h.el)){ try { h.c.dispose(); } catch (e){} return false; }
      return true;
    });
  }
  window.addEventListener('resize', function(){ REG.forEach(function(h){ h.c.resize(); }); });

  /* KPI gauge — 210° → −30°, 9 px rounded progress, mono 17/700 value */
  function gauge(el, k){
    return mk(el, function(){
      var col = cssv(k.c);
      return {
        animationDuration:600,
        series:[{
          type:'gauge', startAngle:210, endAngle:-30, min:0, max:100, radius:'96%', center:['50%','68%'],
          progress:{ show:true, width:9, roundCap:true, itemStyle:{ color:col } },
          axisLine:{ lineStyle:{ width:9, color:[[1, cssv('--track') || cssv('--gauge-track')]] } },
          pointer:{ show:false }, axisTick:{ show:false }, splitLine:{ show:false },
          axisLabel:{ show:false }, anchor:{ show:false }, title:{ show:false },
          detail:{ valueAnimation:true, offsetCenter:[0, '-4%'], fontSize:17, fontWeight:700,
            fontFamily:'Manrope, sans-serif', color:col, formatter:function(){ return k.v; } },
          data:[{ value:Math.max(0, Math.min(100, k.pct)) }]
        }]
      };
    });
  }

  window.Charts = { HAS:HAS, cssv:cssv, base:base, axis:axis, band:band, lift:lift, tip:tip, hovered:hovered, legend:legend, mk:mk, gauge:gauge,
    pri:pri, dash:dash, lbl:lbl, grad:grad, area:area, cross:cross,
    rebuildAll:rebuildAll, disposeIn:disposeIn };
})();
