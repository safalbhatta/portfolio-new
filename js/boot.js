// Loads content from the API (when configured) and then starts the site.
// Visitors see the last-known content instantly; changes made in the admin appear on the next load.
(function () {
  'use strict';
  var API = (window.PORTFOLIO_API || '').replace(/\/$/, '');
  var CACHE = 'portfolio_remote_cache';
  function start() {
    var s = document.createElement('script');
    s.src = 'js/main.js?v=3';
    document.body.appendChild(s);
  }
  if (!API) return start();

  var cached = null;
  try { cached = JSON.parse(localStorage.getItem(CACHE)); } catch (e) { /* ignore */ }

  function remote(ms) {
    var ctl = new AbortController();
    var t = setTimeout(function () { ctl.abort(); }, ms);
    return fetch(API + '/api/content', { signal: ctl.signal, cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { clearTimeout(t); return j && j.content; })
      .catch(function () { return null; });
  }

  if (cached) {
    window.PORTFOLIO_CONTENT = cached;
    start();
    remote(20000).then(function (c) {
      if (!c || JSON.stringify(c) === JSON.stringify(cached)) return;
      try { localStorage.setItem(CACHE, JSON.stringify(c)); } catch (e) { return; }
      location.reload();
    });
  } else {
    remote(6000).then(function (c) {
      if (c) {
        window.PORTFOLIO_CONTENT = c;
        try { localStorage.setItem(CACHE, JSON.stringify(c)); } catch (e) { /* ignore */ }
      }
      start();
    });
  }
})();
