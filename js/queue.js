/* Work queue strip — shared by every page that carries one.
   Markup ids: filters, qtabs, qcnt, qscroll, qwrap, qprev, qnext, (b-queue).
   Item: { t:tab key, p:'p1'…'p4', edge:'r-p1'…, id, cd, cdc, q2, q3, key? }
   Priority is the FRD §13 scale: P1 Critical · P2 High · P3 Medium · P4 Low. */
(function(){
  var $ = function(id){ return document.getElementById(id); };
  var ORDER = { p1:0, p2:1, p3:2, p4:3 };
  var PRIS = ['p1', 'p2', 'p3', 'p4'];

  window.Queue = function(opts){
    var ST = { prio:'all', tab:'all', sel:null }, list = [];
    function key(i){ return i.key || (i.t + ':' + i.id); }

    /* keep: re-render in place (selection changed elsewhere) without
       throwing the strip back to its first card */
    function render(keep){
      var s = $('qscroll'), left = s.scrollLeft;
      var all = opts.items();
      var byTab = all.filter(function(i){ return ST.tab === 'all' || i.t === ST.tab; });
      var n = function(p){ return byTab.filter(function(i){ return i.p === p; }).length; };
      UI.seg($('filters'), [{ k:'all', label:'All', n:byTab.length }].concat(PRIS.map(function(p){
        return { k:p, label:'<span class="pd ' + p + '"></span>' + R.PRI[p].label, n:n(p), cls:p };
      })), ST.prio, function(k){ ST.prio = k; render(); if (opts.onChange) opts.onChange(ST); }, 'fbtn');
      Array.prototype.forEach.call($('filters').querySelectorAll('[data-k]'), function(b){
        if (b.dataset.k !== 'all') b.title = R.PRI[b.dataset.k].label + ' (FRD §13 severity)';
      });
      UI.seg($('qtabs'), [{ k:'all', label:'All' }].concat(opts.tabs.map(function(t){
        return { k:t.k, label:t.label, n:all.filter(function(i){ return i.t === t.k; }).length };
      })), ST.tab, function(k){ ST.tab = k; render(); if (opts.onChange) opts.onChange(ST); });

      /* priority first, then whatever is closest to breaching its SLA */
      list = byTab.filter(function(i){ return ST.prio === 'all' || i.p === ST.prio; })
        .sort(function(a, b){ return ORDER[a.p] - ORDER[b.p] || (a.breachIn != null && b.breachIn != null ? a.breachIn - b.breachIn : 0); });
      $('qcnt').textContent = list.length + ' items · by priority, then time to breach';
      s.innerHTML = list.length ? list.map(function(i, x){
        return '<button class="qc ' + i.edge + (ST.sel === key(i) ? ' sel' : '') + '" type="button" data-x="' + x + '" aria-pressed="' + (ST.sel === key(i)) + '"><span class="edge"></span>' +
          '<span class="q1"><span class="id">' + i.id + '</span><span class="cd ' + (i.cdc || '') + '">' + i.cd + '</span></span>' +
          '<span class="q2">' + i.q2 + '</span><span class="q3"><span class="pri ' + i.p + '"' + (i.why ? ' title="' + R.esc(i.why) + '"' : '') + '>' + R.PRI[i.p].label + '</span>' + i.q3 + '</span></button>';
      }).join('') : '<div class="empty">Nothing in this queue.</div>';
      s.scrollLeft = keep ? left : 0;
      edges();
    }
    function edges(){
      var s = $('qscroll'), w = $('qwrap');
      var atS = s.scrollLeft <= 2, atE = s.scrollLeft + s.clientWidth >= s.scrollWidth - 2;
      w.classList.toggle('at-start', atS); w.classList.toggle('at-end', atE);
      $('qprev').disabled = atS; $('qnext').disabled = atE;
    }

    $('qscroll').addEventListener('scroll', edges);
    $('qprev').onclick = function(){ $('qscroll').scrollLeft -= $('qscroll').clientWidth * .8; };
    $('qnext').onclick = function(){ $('qscroll').scrollLeft += $('qscroll').clientWidth * .8; };
    window.addEventListener('resize', edges);
    $('qscroll').addEventListener('click', function(e){
      var b = e.target.closest('.qc'); if (!b) return;
      var it = list[+b.dataset.x];
      ST.sel = key(it);
      Array.prototype.forEach.call($('qscroll').querySelectorAll('.qc'), function(c){
        var on = c === b; c.classList.toggle('sel', on); c.setAttribute('aria-pressed', String(on));
      });
      if (opts.onOpen) opts.onOpen(it, b);
    });
    if (opts.onHover){
      $('qscroll').addEventListener('mouseover', function(e){
        var b = e.target.closest('.qc'); opts.onHover(b ? list[+b.dataset.x] : null);
      });
      $('qscroll').addEventListener('mouseleave', function(){ opts.onHover(null); });
    }

    /* show / hide from the top-bar "Queue" pill, or Q */
    var tog = $('b-queue');
    if (tog){
      tog.addEventListener('click', function(){
        var on = this.getAttribute('aria-pressed') !== 'true';
        this.setAttribute('aria-pressed', String(on));
        $('app').classList.toggle('noqueue', !on);
        if (opts.onToggle) opts.onToggle(on);
      });
      document.addEventListener('keydown', function(e){
        if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'q' || e.key === 'Q') tog.click();
      });
    }

    render();
    return {
      state:ST, render:render,
      /* clear the selected card (e.g. the map went back to the whole airport) */
      clearSel:function(){ ST.sel = null; render(true); },
      /* the map's lens drives the tab (and the tab drives the lens) */
      setTab:function(k){ ST.tab = k; render(); }
    };
  };
})();
