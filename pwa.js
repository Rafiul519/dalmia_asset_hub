/* Plant Asset Hub - PWA helper
 * 1) registers the service worker
 * 2) shows a small "Install app" button when the browser allows installing
 */
(function () {
  "use strict";

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js").catch(function () { /* ignore */ });
    });
  }

  var DISMISS_KEY = "plantAssetInstallDismissed";
  var DISMISS_DAYS = 7;
  var deferredPrompt = null;
  var box = null;

  function isInstalled() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
           window.navigator.standalone === true;
  }

  function recentlyDismissed() {
    try {
      var t = parseInt(localStorage.getItem(DISMISS_KEY), 10);
      return t && (Date.now() - t) < DISMISS_DAYS * 86400000;
    } catch (e) { return false; }
  }

  function removeBox() {
    if (box && box.parentNode) { box.parentNode.removeChild(box); }
    box = null;
  }

  function showButton() {
    if (box || isInstalled() || recentlyDismissed()) { return; }

    var css = document.createElement("style");
    css.textContent =
      ".pwa-install{position:fixed;right:14px;bottom:18px;z-index:110;display:flex;" +
      "align-items:center;gap:4px;padding:4px;border-radius:999px;background:#0b1724;" +
      "box-shadow:0 8px 24px rgba(11,23,36,.28);font-family:inherit}" +
      ".pwa-install button{font:inherit;border:0;cursor:pointer;color:#fff}" +
      ".pwa-install .pwa-go{padding:9px 16px;border-radius:999px;background:#16745a;" +
      "font-size:13px;font-weight:700}" +
      ".pwa-install .pwa-go:hover{background:#0f5b46}" +
      ".pwa-install .pwa-x{width:30px;height:30px;border-radius:50%;background:transparent;" +
      "font-size:16px;line-height:1;opacity:.75}" +
      ".pwa-install .pwa-x:hover{opacity:1}";
    document.head.appendChild(css);

    box = document.createElement("div");
    box.className = "pwa-install";
    box.innerHTML =
      '<button type="button" class="pwa-go">Install app</button>' +
      '<button type="button" class="pwa-x" aria-label="Dismiss">\u00d7</button>';
    document.body.appendChild(box);

    box.querySelector(".pwa-go").addEventListener("click", function () {
      if (!deferredPrompt) { return; }
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () {
        deferredPrompt = null;
        removeBox();
      });
    });

    box.querySelector(".pwa-x").addEventListener("click", function () {
      try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) { /* ignore */ }
      removeBox();
    });
  }

  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    deferredPrompt = event;
    if (document.body) { showButton(); }
    else { document.addEventListener("DOMContentLoaded", showButton); }
  });

  window.addEventListener("appinstalled", function () {
    deferredPrompt = null;
    removeBox();
  });
})();
