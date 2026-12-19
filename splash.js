/*!
 * Plant Asset Hub - animated splash screen ("Energy Wave")
 *
 * One self-contained file: vector logo, animation, tap spin boost and the
 * show / wait-until-ready / fade-out lifecycle. No dependencies.
 *
 * HOW IT STARTS
 *   Put this script as the FIRST thing inside <body> (see index.html).
 *   The splash covers the screen immediately (position: fixed, z-index 9999).
 *
 * WHEN IT HIDES  (both must be true)
 *     Promise.all([ minimum time (2000 ms), app is ready ])
 *   - By default "app is ready" = the page has fully loaded (window "load").
 *   - To tie it to your own data/SDK loading instead:
 *
 *       <script>window.APP_SPLASH_CONFIG = { autoReady: false };</script>   // before splash.js
 *       ...
 *       AppSplash.ready();                 // call when your app is ready
 *       // or:  AppSplash.isAppReady = true;
 *       // or keep auto mode and add extra things to wait for:
 *       AppSplash.holdUntil(fetch(url));   // any promise
 *
 *   AppSplash.onHidden(function () { ... });   // runs after it is removed
 *
 * OTHER SETTINGS (all optional, via window.APP_SPLASH_CONFIG before this file)
 *   minDuration  800    minimum time on screen in ms
 *   maxWait      15000  safety net: hide anyway after this long (0 = never)
 *   logoScale    0.8
 *   oncePerSession true  show once per app launch / tab session (not on every
 *                        page change). Reload, or add ?splash to the URL,
 *                        to see it again. (?splash=0 switches it off.)
 */
(function () {
  "use strict";

  var USER = window.APP_SPLASH_CONFIG || {};
  var CFG = {
    minDuration: 800,       // ms the splash is always shown
    maxWait: 15000,         // ms, safety net so a failed load can never trap the user
    logoScale: 0.8,
    speed: 1,               // 1 = normal speed
    cycle: 3.0,             // seconds for one full wave round at speed 1
    baseSpin: 28,           // deg / second, clockwise
    pulseShare: 0.35,       // blade is "on" during the first 35% of its phase
    pulseScale: 0.14,       // 1.0 -> 1.14
    pulsePush: 36,          // logo units pushed outward at the peak
    boostKick: 560,         // deg / second added by a tap
    boostMax: 1680,
    boostDamping: 0.06,     // velocity *= Math.pow(0.06, dt)
    fadeMs: 350,
    exitScale: 1.08,
    autoReady: true,
    oncePerSession: true,
    sessionKey: "plantAssetSplashShown"
  };
  var key;
  for (key in USER) {
    if (Object.prototype.hasOwnProperty.call(USER, key)) { CFG[key] = USER[key]; }
  }

  /* ---------- logo data: traced from the brand logo (3 blades) ---------- */
  var DATA = {"rmax":630.7,"blades":[{"name":"amber","outer":"M485.4 -396.8C475.4 -383.5 458.9 -378 443.8 -372.5C416.9 -362.8 389.4 -354.6 362.2 -345.8C347.9 -341.1 321.4 -332.7 316.1 -317.2C312 -305.4 314.6 -291.5 316.7 -279.6C320.2 -259.6 324.3 -239.7 327.7 -219.6C338.1 -159.1 345.9 -100.5 344.1 -38.8C343.4 -18.7 340.7 1 339 21C338.4 29.1 337.8 40.3 332 46.7C330.8 48.1 329.4 48.5 328 49.5C317.1 48.6 311 41.1 304.1 33.1C291.9 19 281 3.8 268.7 -10.2C238.6 -44.6 208.2 -78.8 174.7 -109.9C165.7 -118.3 156.5 -126.6 147.4 -134.9C143.2 -138.7 138.7 -143.8 133.7 -146.6C127.4 -150.2 110.3 -152.9 102.7 -153.9C71.9 -157.9 38.2 -154.9 14.5 -132.5C-7.6 -111.5 -18.4 -83.5 -25.8 -54.6C-28.3 -45 -32.2 -16.7 -37.2 -10.3C-38.1 -9.1 -39.3 -8.8 -40.3 -7.9C-42 -8.3 -43.4 -8.1 -45.1 -9C-50.5 -12 -57.1 -21.9 -60.6 -27.2C-72.6 -45.8 -82.5 -65.1 -90.2 -85.9C-105.2 -126.4 -117.8 -191.9 -104.8 -234C-93.4 -271.1 -61.3 -310.5 -30.5 -333.5C39.9 -386 121.8 -405.2 207.3 -416C229.8 -418.8 252.4 -420.1 275.1 -421.1C283.3 -421.5 291.9 -422.7 300.1 -422.2C306.3 -421.8 312.7 -420.5 318.9 -419.6C332.5 -417.8 346 -415.9 359.5 -414C401.5 -408.3 443.5 -402.5 485.4 -396.8Z","inner":"M-40.5 -7.8C-42.2 -8.3 -43.6 -8.1 -45.2 -9.1C-54.7 -14.7 -71.1 -43.5 -76.4 -54C-97.5 -95.8 -110.9 -146.6 -109.9 -193.6C-109.7 -206.3 -108.6 -233.3 -100.3 -243C-84.9 -260.8 -62.7 -257.6 -42.2 -253.6C-39.3 -253.1 -36.7 -251.2 -33.8 -250.8C-29.8 -250.1 -26.3 -248.4 -22.6 -246.9C-17.8 -245 -12.6 -243.3 -7.7 -241.5C-2.5 -239.7 2.4 -236.4 7.4 -233.9C34.5 -220.4 59.7 -204.2 83.9 -186.3C94.1 -178.8 103.9 -171.2 113.8 -163.4C119.2 -159.1 125.1 -155.4 129.2 -149.9C128.6 -149.9 128.5 -148.8 127.9 -148.7C125.4 -148.3 119 -150.9 116.3 -151.5C107.6 -153.6 98.5 -154.9 89.6 -155.4C48.8 -157.3 18.6 -144.9 -4.1 -110C-16.5 -90.9 -23.1 -67.7 -27.9 -45.7C-29.7 -37.5 -32.6 -16 -37.3 -10.1C-38.2 -9 -39.5 -8.7 -40.5 -7.8Z","flat":"#f39500","grad":{"x1":40.3,"y1":-364.9,"x2":372.0,"y2":-132.0,"stops":[[0.0,"#fdd000"],[0.192,"#fac200"],[0.326,"#f9b800"],[0.441,"#f7ae00"],[0.542,"#f6a800"],[0.642,"#f5a200"],[0.764,"#f49a00"],[1.0,"#f28f00"]]},"cx":158.0,"cy":-234.1,"ux":0.5592,"uy":-0.829},{"name":"silver","outer":"M109.6 613.8C108.8 612.7 107.7 612.1 107 610.9C101 600.5 103.8 581.8 105.7 570.5C111 538 120.3 506.1 125 473.5C127.4 457.3 132.6 436.9 118.3 424.5C108.8 416.2 95.9 412.5 84.4 408C64.6 400.2 44.1 393.9 24 387.1C-31.5 368.3 -85 343.8 -135.8 314.6C-154.1 304 -173.2 291.5 -189.6 278.2C-195.7 273.3 -205.1 267.8 -206.9 259.4C-207.1 258.4 -206.7 257.4 -206.9 256.4C-206.4 255.6 -206.2 254.5 -205.7 253.7C-201.2 247 -190.3 245.7 -183.2 244C-177 242.5 -170.7 242.1 -164.5 240.9C-150.4 238.3 -136.1 236.4 -122 234.2C-109.2 232.1 -96.6 228.9 -83.8 226.4C-52.8 220.5 -22.2 212.2 8.2 203.5C21 199.8 33.5 195.4 46.2 191.5C50.7 190.1 56.4 189 60.4 186.5C67.3 182 75.7 171.4 81.1 164.9C102.5 139.2 115.2 109.1 107.7 75.5C101.2 46.4 80.2 22.5 58.9 2.7C51.5 -4.2 29.2 -21 26.2 -29.3C25.8 -30.3 26.2 -31.3 26 -32.3C26.7 -32.9 26.9 -34 27.7 -34.7C32.1 -38.4 39.6 -38 45 -39.1C61 -42.3 78.7 -41.2 94.9 -39.9C146.5 -35.9 217.4 -14.6 255.2 22.3C262.4 29.4 270.2 41.9 275.7 50.6C307.3 100 313.3 160.1 308 217.2C299.2 313.6 251.5 414.9 202 497.1C186.5 522.8 169.1 547.1 151.7 571.6C148.3 576.5 144.1 580.8 140.5 585.6C135.4 592.4 121.1 610.9 113.6 613.6C112.3 614.1 110.9 613.6 109.6 613.8Z","inner":"M64.9 183.7C65.1 183.4 64.5 183.1 64.6 182.7C64.7 182.2 76.8 170 78.3 168.2C86.2 159.3 93.4 149.3 98.8 138.7C119.1 99.4 110.1 60.6 82.6 27.5C72.2 15 60.4 3.4 48 -7.1C41.5 -12.7 29.6 -21.1 26.3 -29C25.9 -30 26.2 -31 26 -31.9C26.6 -32.6 26.7 -33.7 27.5 -34.5C31.6 -38.3 39.5 -38.1 44.7 -39C59 -41.7 77.1 -41.9 91.6 -40.3C99.9 -39.4 108.2 -38.7 116.4 -37.5C153.5 -32.3 191.2 -19.6 223.6 -0.8C237.2 7.1 256.4 18.7 262.6 33.7C263.8 36.4 264.1 39.4 264.8 42.2C265.3 44.4 264.7 46.1 264.1 48.1C263.6 49.7 264.2 51.4 263.6 53C258.2 66.3 253.6 75.1 243.2 85.5C236.4 92.3 229.5 99 222.3 105.4C218.5 108.8 213.7 111.9 209.4 114.5C208.2 115.2 207.5 116.5 206.3 117.1C200.6 120.4 195.2 124.3 189.7 127.9C175.8 136.8 160.8 144.1 146.1 151.7C139 155.3 131.7 158.6 124.4 161.5C121.3 162.7 118.5 164.8 115.5 166C107.6 169.2 99.6 172.5 91.5 175.5C87.4 177 69.4 184.9 66.5 184.7C50.8 183.7 80.4 185.1 64.9 183.7Z","flat":"#959c98","grad":{"x1":298.0,"y1":213.3,"x2":-69.3,"y2":385.6,"stops":[[0.0,"#e6e9e8"],[0.189,"#d6dad9"],[0.323,"#cacfcd"],[0.437,"#c0c5c3"],[0.539,"#b7bdba"],[0.638,"#b0b6b3"],[0.762,"#a7aeaa"],[1.0,"#9aa19d"]]},"cx":126.3,"cy":249.8,"ux":0.4509,"uy":0.8926},{"name":"green","outer":"M-592.2 -215.2C-591.3 -215.4 -590.5 -216.2 -589.5 -216.5C-578.8 -218.7 -556.2 -200.3 -548.3 -193.6C-523.1 -172.3 -499.2 -149.4 -474.1 -128.1C-460.9 -116.9 -448.8 -106.3 -430.7 -111.8C-419.5 -115.1 -409.6 -124.2 -400.8 -131.4C-385.2 -144 -369.9 -156.8 -354.5 -169.6C-307.9 -208.1 -259.3 -243.6 -205.8 -272C-187.1 -281.9 -167.7 -291.5 -147.8 -298.7C-137.6 -302.4 -129.7 -306.7 -119.2 -302.2C-118.6 -301 -117.6 -300.1 -117.2 -298.8C-114.9 -290.8 -119.1 -280.9 -121.8 -273.5C-128.4 -255.4 -136.5 -237.9 -143 -219.7C-150.7 -197.7 -159 -175.9 -165.9 -153.7C-171.8 -134.6 -176.6 -115.2 -182.4 -96.1C-186.1 -84 -188.4 -71.5 -191.3 -59.2C-192.8 -53 -195.2 -46 -195.3 -39.7C-195.4 -32 -190.1 -18.2 -187.3 -10.9C-175.7 19 -158.3 44.2 -127.2 56C-100.6 66.1 -64.5 62.4 -37.7 54C-28.3 51 0.3 40.8 8.3 41.1C10.4 41.2 11.1 42.3 12.8 43C13 44 13.7 44.6 13.9 45.7C14.6 52.6 10 60.5 7.1 66.4C-0.1 81.5 -8.8 95.6 -18.9 109C-49.7 149.7 -102.9 197.4 -153.4 209.9C-156.7 210.7 -160.1 210.6 -163.3 211.1C-173.9 212.7 -184.5 213.4 -195.2 213.2C-257.7 212.2 -316.5 183.3 -364 144.1C-436.5 84.3 -490.6 7.1 -536.3 -74.3C-554.2 -106.1 -570.4 -139.4 -583.3 -173.5C-586.1 -181 -596.3 -206.9 -593.6 -213.8C-593.3 -214.4 -592.4 -214.5 -592.2 -215.2Z","inner":"M-195.6 -33.2C-195.3 -32.6 -194.4 -32.6 -194.1 -32C-192.2 -29.2 -190.2 -18.8 -188.8 -14.9C-185.6 -5.8 -182 3.4 -177 11.6C-152.9 52 -120.2 65.4 -74.1 61.2C-53.9 59.3 -34 53.3 -14.9 47C-8.5 44.9 3.7 39.5 10.2 41.4C11.3 41.7 11.8 42.6 12.7 43C13.3 45.1 14.1 46.3 13.8 48.7C12.4 61.5 -3.9 87.4 -11.3 98.5C-38.2 138.2 -75.6 172.3 -117.6 195.4C-130.9 202.7 -149.1 211.3 -164.6 211.2C-166.9 211.2 -169.9 209.9 -172.2 209.2C-174.8 208.3 -176.8 206.7 -178.9 205C-189.4 196.4 -196.4 185.5 -200.2 172.3C-200.5 171.1 -201.4 170 -201.9 168.8C-203.5 164.3 -204.5 157.5 -205.9 152.5C-206.3 151.2 -205.9 149.8 -206.2 148.5C-206.6 145.7 -207.7 142.7 -208 139.9C-208.3 138.2 -207.9 136.5 -208.1 134.9C-208.2 133.8 -208.8 133.1 -209 132.1C-209.4 130.1 -208.9 128 -209.1 126.1C-209.2 124.7 -210 123.6 -210.1 122.3C-210.3 117.3 -209.8 112.2 -210.1 107.2C-210.2 105.9 -211 104.8 -211.1 103.4C-211.6 95.3 -211.5 86.6 -211.1 78.4C-211 77 -210.2 75.9 -210.1 74.6C-209.7 69.3 -210.9 63.8 -210 58.6C-209.9 57.5 -209.2 56.8 -209.1 55.7C-208.8 52.4 -209.4 49 -209.1 45.7C-208.9 44.7 -208.3 44 -208.1 42.9C-207.8 40.6 -208.3 38.2 -208.1 35.9C-208 34.8 -207.3 34.1 -207.2 33.1C-206.8 31.1 -207.2 29.1 -207.1 27.1C-207 26 -206.4 25.3 -206.2 24.3C-205.7 22.3 -206.4 20.2 -206 18.3C-204.9 13.7 -204.7 9.3 -204 4.6C-203.6 1.8 -202.6 -1.1 -202.1 -4C-201.1 -10.4 -200.4 -21.4 -198.3 -27.3C-197.8 -28.5 -198.4 -30 -197.9 -31.2C-197.4 -32.2 -196.1 -32.4 -195.6 -33.2Z","flat":"#005c32","grad":{"x1":-301.1,"y1":-251.3,"x2":-342.0,"y2":148.7,"stops":[[0.0,"#09883c"],[0.238,"#1e913a"],[0.361,"#2d9639"],[0.462,"#3a9c37"],[0.563,"#47a136"],[0.677,"#56a834"],[0.811,"#6ab032"],[1.0,"#82ba31"]]},"cx":-284.3,"cy":-15.7,"ux":-0.9984,"uy":-0.0558}]};

  var COLORS = { amber: "#F59E0B", silver: "#94A3B8", green: "#22C55E" };

  /* ---------- public API (exists even if the splash is skipped) ---------- */
  var state = "idle";            // idle | showing | hiding | done
  var appReady = false;
  var holds = [];
  var hiddenCallbacks = [];
  var resolveReady;
  var readySignal = new Promise(function (resolve) { resolveReady = resolve; });

  function markReady() {
    if (!appReady) { appReady = true; resolveReady(); }
  }

  var api = window.AppSplash = {
    visible: false,
    config: CFG,
    ready: markReady,
    onAppReady: markReady,
    holdUntil: function (promiseLike) {
      holds.push(Promise.resolve(promiseLike).then(noop, noop));
    },
    onHidden: function (callback) {
      if (state === "done" || state === "skipped") { try { callback(); } catch (e) { /* ignore */ } }
      else { hiddenCallbacks.push(callback); }
    }
  };
  Object.defineProperty(api, "isAppReady", {
    get: function () { return appReady; },
    set: function (value) { if (value) { markReady(); } }
  });

  function noop() {}

  /* ---------- should we show it now? ---------- */
  function shouldShow() {
    try {
      if (/[?&]splash=(0|false|off)(&|$)/.test(location.search)) { return false; }
      if (/[?&]splash(=|&|$)/.test(location.search)) { return true; }
      if (!CFG.oncePerSession) { return true; }
      var nav = window.performance && performance.getEntriesByType &&
                performance.getEntriesByType("navigation")[0];
      if (nav && nav.type === "reload") { return true; }
      return !sessionStorage.getItem(CFG.sessionKey);
    } catch (e) {
      return true;
    }
  }

  var boot = document.getElementById("app-splash-boot");

  if (!shouldShow() || !document.body) {
    state = "skipped";
    appReady = true;
    if (boot && boot.parentNode) { boot.parentNode.removeChild(boot); }
    return;
  }

  try { sessionStorage.setItem(CFG.sessionKey, "1"); } catch (e) { /* ignore */ }

  /* ---------- build DOM ---------- */
  var css =
    "#app-splash{position:fixed;top:0;right:0;bottom:0;left:0;z-index:9999;" +
    "background:#000;display:flex;align-items:center;justify-content:center;" +
    "overflow:hidden;opacity:1;transition:opacity var(--as-fade) ease;" +
    "touch-action:manipulation;-webkit-tap-highlight-color:transparent;" +
    "-webkit-user-select:none;user-select:none;cursor:pointer}" +
    "#app-splash.as-out{opacity:0;pointer-events:none}" +
    "#app-splash .as-stage{position:relative;width:var(--as-size);height:var(--as-size);" +
    "transition:transform var(--as-fade) cubic-bezier(.2,.7,.2,1)}" +
    "#app-splash.as-out .as-stage{transform:scale(var(--as-exit))}" +
    "#app-splash .as-glow{position:absolute;left:50%;top:50%;width:200%;height:200%;" +
    "transform:translate(-50%,-50%);pointer-events:none;" +
    "background:radial-gradient(circle at center,rgba(245,158,11,.11) 0%," +
    "rgba(34,197,94,.06) 30%,rgba(2,6,23,0) 62%)}" +
    "#app-splash .as-svg{position:absolute;left:0;top:0;width:100%;height:100%;" +
    "overflow:visible;display:block}";

  var styleEl = document.createElement("style");
  styleEl.setAttribute("data-app-splash", "");
  styleEl.appendChild(document.createTextNode(css));
  (document.head || document.documentElement).appendChild(styleEl);

  var HALF = 780;   // svg half-size in logo units (logo radius is ~631)

  function buildSvg() {
    var i, b, g, s = "";
    s += '<svg class="as-svg" xmlns="http://www.w3.org/2000/svg" viewBox="' +
         (-HALF) + " " + (-HALF) + " " + (HALF * 2) + " " + (HALF * 2) +
         '" aria-hidden="true" focusable="false"><defs>';
    for (i = 0; i < DATA.blades.length; i++) {
      g = DATA.blades[i].grad;
      s += '<linearGradient id="as-g' + i + '" gradientUnits="userSpaceOnUse" x1="' + g.x1 +
           '" y1="' + g.y1 + '" x2="' + g.x2 + '" y2="' + g.y2 + '">';
      for (var j = 0; j < g.stops.length; j++) {
        s += '<stop offset="' + g.stops[j][0] + '" stop-color="' + g.stops[j][1] + '"/>';
      }
      s += "</linearGradient>";
    }
    s += '<filter id="as-shadow" filterUnits="userSpaceOnUse" x="' + (-HALF) + '" y="' + (-HALF) +
         '" width="' + (HALF * 2) + '" height="' + (HALF * 2) + '" color-interpolation-filters="sRGB">' +
         '<feDropShadow dx="0" dy="24" stdDeviation="22" flood-color="#000" flood-opacity="0.75"/>' +
         "</filter></defs>";

    /* ripple rings (behind the logo) */
    s += '<g fill="none">';
    for (i = 0; i < DATA.blades.length; i++) {
      s += '<circle class="as-ring" r="420" stroke="' + COLORS[DATA.blades[i].name] +
           '" stroke-width="3" opacity="0"/>';
    }
    s += "</g>";

    /* logo: shadow stays fixed, only the inner group rotates */
    s += '<g filter="url(#as-shadow)"><g class="as-rot">';
    for (i = 0; i < DATA.blades.length; i++) {
      b = DATA.blades[i];
      s += '<g class="as-blade"><path d="' + b.outer + '" fill="url(#as-g' + i + ')"/>' +
           '<path d="' + b.inner + '" fill="' + b.flat + '"/></g>';
    }
    s += "</g></g></svg>";
    return s;
  }

  var root = boot || document.createElement("div");
  root.removeAttribute("style");
  root.id = "app-splash";
  root.setAttribute("role", "status");
  root.setAttribute("aria-label", "Loading");
  root.style.setProperty("--as-size", "calc(min(100vmin, 600px) * " + CFG.logoScale + ")");
  root.style.setProperty("--as-fade", CFG.fadeMs + "ms");
  root.style.setProperty("--as-exit", String(CFG.exitScale));
  root.innerHTML = '<div class="as-stage"><div class="as-glow"></div>' + buildSvg() + "</div>";
  if (!root.parentNode) { document.body.insertBefore(root, document.body.firstChild); }

  api.visible = true;
  state = "showing";

  var rotEl = root.querySelector(".as-rot");
  var bladeEls = root.querySelectorAll(".as-blade");
  var ringEls = root.querySelectorAll(".as-ring");

  /* ---------- animation (requestAnimationFrame, ~60 fps) ---------- */
  var blades = DATA.blades;
  var N = blades.length;
  var period = CFG.cycle / CFG.speed;     // seconds per full wave round
  var spin = CFG.baseSpin * CFG.speed;    // deg / second
  var angle = 0;                          // current rotation, deg
  var boost = 0;                          // extra deg / second from taps
  var clock = 0;                          // seconds of animation
  var last = 0;
  var raf = 0;

  var RING_R0 = 420, RING_R1 = 990;

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!last) { last = now; }
    var dt = (now - last) / 1000;
    last = now;
    if (dt > 0.05) { dt = 0.05; }         // tab was in background: do not jump
    if (dt <= 0) { return; }

    clock += dt;

    boost *= Math.pow(CFG.boostDamping, dt);
    if (boost < 0.05) { boost = 0; }
    angle = (angle + (spin + boost * CFG.speed) * dt) % 360;
    rotEl.setAttribute("transform", "rotate(" + angle.toFixed(3) + ")");

    for (var k = 0; k < N; k++) {
      var b = blades[k];
      var pulse = 0, ringOpacity = 0, ringR = RING_R0, ringW = 3;

      if (clock >= k * period / N) {      // blade k joins the wave one third-cycle after the previous
        var ph = clock / period - k / N;
        ph -= Math.floor(ph);             // 0..1 phase of this blade

        if (ph < CFG.pulseShare) {
          var x = ph / CFG.pulseShare;
          pulse = 0.5 * (1 - Math.cos(2 * Math.PI * x));   // ease up, peak, ease back to rest
        }

        var q = ph / 0.8;                 // ripple lives for 80% of the phase
        if (q < 1) {
          var out = 1 - Math.pow(1 - q, 3);
          var fadeIn = q < 0.08 ? q / 0.08 : 1;
          ringR = RING_R0 + (RING_R1 - RING_R0) * out;
          ringOpacity = 0.6 * Math.pow(1 - q, 1.4) * fadeIn;
          ringW = 9 - 6 * q;
        }
      }

      var s = 1 + CFG.pulseScale * pulse;
      var push = CFG.pulsePush * pulse;
      var tx = b.ux * push + b.cx * (1 - s);
      var ty = b.uy * push + b.cy * (1 - s);
      bladeEls[k].setAttribute("transform",
        "matrix(" + s.toFixed(4) + ",0,0," + s.toFixed(4) + "," + tx.toFixed(2) + "," + ty.toFixed(2) + ")");

      var ring = ringEls[k];
      ring.setAttribute("r", ringR.toFixed(1));
      ring.setAttribute("opacity", ringOpacity.toFixed(3));
      ring.setAttribute("stroke-width", ringW.toFixed(2));
    }
  }

  /* ---------- tap / click: clockwise spin boost ---------- */
  function kick() {
    boost = Math.min(boost + CFG.boostKick, CFG.boostMax);
  }
  root.addEventListener("pointerdown", kick, { passive: true });

  raf = requestAnimationFrame(frame);

  /* ---------- lifecycle: min time + app ready ---------- */
  if (CFG.autoReady) {
    if (document.readyState === "complete") { markReady(); }
    else { window.addEventListener("load", markReady, { once: true }); }
  }

  function settleHolds() {
    var count = holds.length;
    return Promise.all(holds).then(function () {
      return holds.length === count ? undefined : settleHolds();
    });
  }

  function minDelay(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  var appReadyPromise = readySignal.then(settleHolds);

  Promise.all([minDelay(CFG.minDuration), appReadyPromise]).then(hide);

  if (CFG.maxWait > 0) {
    setTimeout(hide, Math.max(CFG.maxWait, CFG.minDuration));
  }

  function hide() {
    if (state !== "showing") { return; }
    state = "hiding";
    root.style.pointerEvents = "none";
    root.classList.add("as-out");           // 350 ms fade + subtle scale-up
    setTimeout(unmount, CFG.fadeMs + 80);
  }

  /* ---------- clean unmount: zero CPU / memory afterwards ---------- */
  function unmount() {
    if (state === "done") { return; }
    state = "done";
    cancelAnimationFrame(raf);
    root.removeEventListener("pointerdown", kick);
    if (root.parentNode) { root.parentNode.removeChild(root); }
    if (styleEl.parentNode) { styleEl.parentNode.removeChild(styleEl); }
    rotEl = bladeEls = ringEls = null;
    api.visible = false;

    var list = hiddenCallbacks;
    hiddenCallbacks = [];
    for (var i = 0; i < list.length; i++) {
      try { list[i](); } catch (e) { /* ignore */ }
    }
    try { window.dispatchEvent(new Event("appsplash:hidden")); } catch (e) { /* ignore */ }
  }
})();
