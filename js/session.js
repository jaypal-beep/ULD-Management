/* Mock session — the prototype is always signed in as the Master Admin.
   "View as role" is a preview only; it never changes what is stored. */
(function(){
  /* storage can be blocked (sandboxed previews, strict privacy modes) — never let that break a page */
  window.store = {
    get:function(k){ try { return localStorage.getItem(k); } catch (e){ return null; } },
    set:function(k, v){ try { localStorage.setItem(k, v); } catch (e){} },
    del:function(k){ try { localStorage.removeItem(k); } catch (e){} }
  };
  var KEY = 'uld.viewAs';
  window.SESSION = {
    user:'Master Admin', initials:'MA', role:'master-admin', scope:'All airports · all owners',
    viewAs: store.get(KEY) || null,
    setViewAs:function(r){
      this.viewAs = r || null;
      if (r) store.set(KEY, r); else store.del(KEY);
    }
  };
})();
