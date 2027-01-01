/* =========================================
   SAFETY TIP CARD (home page)
   - Shows one tip. The next 3 are already on the phone, so "Next" never waits.
   - Like: every tip has its own count. The choice resets on Next / reopen.
   - Counts app opens (max 3 per minute) and Next clicks (max 10 per minute).
   Loaded before app.js; app.js calls TipCard.update() with /api/home-info.
   ========================================= */

(function () {

    const $ = (id) => document.getElementById(id);

    const section = $("safetySection");
    const content = $("safetyContent");
    const author = $("safetyTipAuthor");
    const likeButton = $("safetyLike");
    const likeCount = $("safetyLikeCount");
    const shareButton = $("safetyShare");
    const nextButton = $("safetyNext");

    const TIPS_KEY = "plantAssetTips";
    const RATE_KEY = "plantAssetRate";
    const BUFFER = 4;              // the tip on show + next 3

    let queue = [];                // queue[0] is on show
    let seen = [];                 // dropped tips, only used when offline
    let total = 0;
    let view = null;               // { tip, liked, sent } for the tip on show
    let touched = false;           // user already used Like / Next
    let busy = false;
    let filling = false;
    let likeTimer = null;
    let endAnimation = null;
    let pendingNext = 0;


    function load(key, fallback) {
        try {
            return JSON.parse(localStorage.getItem(key)) || fallback;
        } catch (e) {
            return fallback;
        }
    }

    function store(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) { /* storage not available: ignore */ }
    }

    function save() {
        store(TIPS_KEY, { tips: queue.slice(0, BUFFER), total });
    }


    /* ---------- counting ---------- */

    // true while fewer than "max" actions happened in the last 60 seconds
    function allow(kind, max) {

        const now = Date.now();
        const all = load(RATE_KEY, {});
        const times = (Array.isArray(all[kind]) ? all[kind] : [])
            .filter((t) => t <= now && now - t < 60000);

        if (times.length >= max) {
            return false;
        }

        times.push(now);
        all[kind] = times;
        store(RATE_KEY, all);

        return true;

    }

    // plain-text POST: small, no pre-check request, survives closing the app
    function send(path, body) {
        try {
            fetch(`${API_BASE_URL}${path}`, {
                method: "POST",
                body: JSON.stringify(body),
                keepalive: true
            }).catch(() => {});
        } catch (e) { /* ignore */ }
    }

    function flushNext() {
        if (pendingNext > 0) {
            send("/api/track", { next: pendingNext });
            pendingNext = 0;
        }
    }

    // "&open=1" part for the home-info call (coming back from another page
    // of this app is not a new "open")
    function openQuery() {

        const entry =
            performance.getEntriesByType &&
            performance.getEntriesByType("navigation")[0];

        const type = entry ? entry.type : "navigate";

        const fromInside =
            document.referrer.startsWith(`${window.location.origin}/`);

        const isOpen =
            type === "reload" || (type !== "back_forward" && !fromInside);

        return isOpen && allow("open", 3) ? "?open=1" : "";

    }


    /* ---------- drawing ---------- */

    /* *text* -> bold, new lines kept. Built with DOM nodes (no innerHTML = safe). */
    function fillText(el, text) {
        el.textContent = "";
        String(text).split(/\*([^*\n]+)\*/).forEach((part, i) => {
            if (!part) { return; }
            if (i % 2 === 1) {
                const strong = document.createElement("strong");
                strong.textContent = part;
                el.appendChild(strong);
            } else {
                el.appendChild(document.createTextNode(part));
            }
        });
    }

    function markMore() {
        content.classList.toggle(
            "has-more",
            content.scrollHeight - content.scrollTop - content.clientHeight > 6
        );
    }

    function paintLike() {
        const tip = view.tip;
        const shown = Number(tip.likes || 0) - view.sent + (view.liked ? 1 : 0);

        likeCount.textContent = String(Math.max(0, shown));
        likeButton.classList.toggle("liked", view.liked);
        likeButton.setAttribute("aria-pressed", String(view.liked));
        likeButton.hidden = !tip.id;
    }

    function paint(tip) {

        const text = $("safetyTipText");

        fillText(text, tip.text);
        text.classList.toggle("center", tip.text.indexOf("\n") === -1);

        author.textContent = tip.author ? `~ ${tip.author}` : "";
        view = { tip, liked: false, sent: 0 };
        paintLike();

        nextButton.hidden = total <= 1;
        content.scrollTop = 0;

    }

    /* shows a tip; with "animate" the old one slides out while the new one slides in */
    function show(tip, animate) {

        if (endAnimation) {
            endAnimation();
        }

        const still =
            window.matchMedia &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        if (!animate || still || section.hidden) {
            paint(tip);
            section.hidden = false;
            markMore();
            return;
        }

        busy = true;

        const text = $("safetyTipText");
        const oldHeight = content.offsetHeight;

        const ghost = text.cloneNode(true);
        ghost.removeAttribute("id");
        ghost.classList.remove("in");
        ghost.classList.add("ghost");
        ghost.style.top = `${-content.scrollTop}px`;

        text.classList.remove("in");
        content.classList.add("animating");
        content.style.transition = "none";
        content.style.height = "auto";

        paint(tip);
        content.classList.remove("has-more");
        content.appendChild(ghost);

        const newHeight = content.offsetHeight;

        content.style.height = `${oldHeight}px`;
        void content.offsetHeight;
        content.style.transition = "";
        content.style.height = `${newHeight}px`;
        text.classList.add("in");

        const done = () => {
            clearTimeout(timer);
            ghost.remove();
            text.classList.remove("in");
            content.classList.remove("animating");
            content.style.height = "";
            endAnimation = null;
            busy = false;
            markMore();
        };

        const timer = setTimeout(done, 340);
        endAnimation = done;

    }


    /* ---------- buffer ---------- */

    async function fill() {

        const need = BUFFER - queue.length;

        if (filling || need <= 0 || queue.length >= total || !queue.length) {
            return;
        }

        filling = true;
        let added = 0;

        try {

            const after = queue[queue.length - 1].id;

            const response = await fetch(
                `${API_BASE_URL}/api/safety-tips/next?after=${after}&n=${Math.min(need, 3)}`,
                { cache: "no-store" }
            );

            const data = await response.json();

            if (data && data.success) {

                total = data.total_tips;

                data.tips.forEach((tip) => {
                    if (queue.length < BUFFER && !queue.some((q) => q.id === tip.id)) {
                        queue.push(tip);
                        added += 1;
                    }
                });

                seen = seen.filter((s) => !queue.some((q) => q.id === s.id));
                save();

            }

        } catch (e) { /* offline: try again on the next click */ }

        filling = false;

        if (added) {
            fill();
        }

    }


    /* ---------- like ---------- */

    function flushLike() {

        clearTimeout(likeTimer);

        if (!view || !view.tip.id) {
            return;
        }

        // only the final change goes to the server
        const delta = (view.liked ? 1 : 0) - view.sent;

        if (!delta) {
            return;
        }

        view.sent += delta;
        view.tip.likes = Math.max(0, Number(view.tip.likes || 0) + delta);
        save();
        send(`/api/safety-tips/${view.tip.id}/like`, { delta });

    }


    /* ---------- called with the home-info answer ---------- */

    function update(data) {

        const tips = (data.tips || (data.tip ? [data.tip] : []))
            .filter((tip) => tip && tip.text);

        if (!tips.length) {
            queue = [];
            seen = [];
            total = 0;
            view = null;
            section.hidden = true;
            save();
            return;
        }

        total = data.total_tips || tips.length;
        seen = [];

        const shown = view && view.tip;

        if (shown && (touched || (shown.id === tips[0].id && shown.text === tips[0].text))) {

            // keep what the user is looking at; only refresh its numbers
            const fresh = tips.find((tip) => tip.id === shown.id);

            if (fresh) {
                shown.likes = fresh.likes;
                shown.author = fresh.author;
            }

            const at = tips.findIndex((tip) => tip.id === shown.id);
            const rest = at < 0
                ? tips
                : tips.slice(at + 1).concat(tips.slice(0, at));

            queue = [shown].concat(rest).slice(0, BUFFER);
            author.textContent = shown.author ? `~ ${shown.author}` : "";
            nextButton.hidden = total <= 1;
            paintLike();

        } else {

            queue = tips.slice(0, BUFFER);
            show(queue[0], Boolean(shown));

        }

        save();
        fill();

    }


    /* ---------- events ---------- */

    likeButton.addEventListener("click", () => {

        if (!view) { return; }

        touched = true;
        view.liked = !view.liked;
        paintLike();

        clearTimeout(likeTimer);
        likeTimer = setTimeout(flushLike, 2000);

    });

    nextButton.addEventListener("click", () => {

        if (busy || !view) { return; }

        // offline and the buffer is used up: go round the tips already seen
        if (queue.length < 2) {
            queue = queue.concat(seen.splice(0));

            if (queue.length < 2) {
                fill();
                return;
            }
        }

        touched = true;
        flushLike();

        const old = queue.shift();

        if (total <= queue.length + 1) {
            queue.push(old);          // every tip is already here
        } else {
            seen = seen.concat(old).slice(-20);
        }

        show(queue[0], true);
        save();
        fill();

        if (allow("next", 10)) {
            pendingNext += 1;

            if (pendingNext >= 10) {
                flushNext();
            }
        }

    });

    let shareScript = null;

    function loadShareScript() {

        if (window.shareTipImage) {
            return Promise.resolve();
        }

        if (!shareScript) {
            shareScript = new Promise((resolve, reject) => {
                const script = document.createElement("script");
                script.src = "./share-image.js";
                script.onload = resolve;
                script.onerror = () => {
                    script.remove();
                    shareScript = null;
                    reject(new Error("Could not load the share tool."));
                };
                document.head.appendChild(script);
            });
        }

        return shareScript;

    }

    shareButton.addEventListener("click", async () => {

        if (!view || shareButton.disabled) { return; }

        const tip = view.tip;
        shareButton.disabled = true;

        try {
            await loadShareScript();
            await window.shareTipImage(tip);
        } catch (error) {
            console.error(error);
            window.alert("Could not share the tip. Please try again.");
        }

        shareButton.disabled = false;

    });

    content.addEventListener("scroll", markMore, { passive: true });
    window.addEventListener("resize", markMore, { passive: true });

    // app going to the background / closing: send what is waiting
    function flushAll() {
        flushLike();
        flushNext();
    }

    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") {
            flushAll();
        }
    });

    window.addEventListener("pagehide", flushAll);


    /* ---------- start: last saved tips show at once ---------- */

    const saved = load(TIPS_KEY, null);

    if (saved && Array.isArray(saved.tips) && saved.tips.length) {
        queue = saved.tips.filter((tip) => tip && tip.text);
        total = saved.total || queue.length;

        if (queue.length) {
            show(queue[0], false);
        }
    }

    window.TipCard = { update, openQuery };

})();
