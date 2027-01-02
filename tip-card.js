/* =========================================
   SAFETY TIP CARD (home page)
   - Shows one tip. The next 3 are already on the phone, so "Next" never waits.
   - Like: every tip has its own count. The choice resets on Next / reopen.
     Double-tap on the text also likes (never unlikes).
   - Swipe left = next tip, swipe right = previous tip. Up/down scroll stays normal.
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
    let seen = [];                 // tips already looked at (for "previous")
    let startTip = null;           // the server's current tip: shown first on reopen
    let total = 0;
    let view = null;               // { tip, liked, sent } for the tip on show
    let touched = false;           // user already used Like / Next
    let busy = false;
    let filling = false;
    let likeTimer = null;
    let endAnimation = null;
    let press = null;              // finger / mouse on the text
    let lastTap = null;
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
        store(TIPS_KEY, { tips: queue.slice(0, BUFFER), total, start: startTip });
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
        content.parentElement.classList.toggle(
            "has-more",
            content.scrollHeight - content.scrollTop - content.clientHeight > 6
        );
    }

    function reducedMotion() {
        return Boolean(
            window.matchMedia &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches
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

    /*
     * Shows a tip. "dir" decides how it comes in:
     *   "up"    old slides up, new comes from below (Next button)
     *   "left"  swipe to the left (next)
     *   "right" swipe to the right (previous)
     *   null    no animation
     * Old and new move at the same time, so there is never a blank gap.
     */
    function show(tip, dir, dragX) {

        if (endAnimation) {
            endAnimation();
        }

        const text = $("safetyTipText");
        const from = dragX || 0;

        if (!dir || reducedMotion() || section.hidden || !text.animate) {
            text.style.transform = "";
            paint(tip);
            section.hidden = false;
            markMore();
            return;
        }

        busy = true;

        const oldHeight = content.offsetHeight;

        const ghost = text.cloneNode(true);
        ghost.removeAttribute("id");
        ghost.classList.add("ghost");
        ghost.style.transform = "";
        ghost.style.top = `${-content.scrollTop}px`;     // stays where it was

        text.style.transform = "";
        content.classList.add("animating");
        paint(tip);
        content.parentElement.classList.remove("has-more");
        content.appendChild(ghost);

        const newHeight = content.offsetHeight;
        const options = {
            duration: 300,
            easing: "cubic-bezier(.22,.61,.36,1)",
            fill: "both"
        };

        let outEnd;
        let inStart;
        let outStart = `translate3d(${from}px,0,0) scale(1)`;

        if (dir === "up") {
            outEnd = "translate3d(0,-64px,0) scale(.985)";
            inStart = "translate3d(0,64px,0)";
        } else {
            const side = dir === "left" ? -100 : 100;
            outEnd = `translate3d(${side}%,0,0) scale(.985)`;
            inStart = `translate3d(calc(${-side}% + ${from}px),0,0)`;
        }

        const animations = [
            ghost.animate(
                [
                    { transform: outStart, opacity: 1 },
                    { transform: outEnd, opacity: 0 }
                ],
                options
            ),
            text.animate(
                [
                    { transform: inStart, opacity: 0 },
                    { transform: "translate3d(0,0,0)", opacity: 1 }
                ],
                options
            ),
            content.animate(
                [
                    { height: `${oldHeight}px` },
                    { height: `${newHeight}px` }
                ],
                { duration: options.duration, easing: options.easing }
            )
        ];

        let timer = null;

        const done = () => {
            clearTimeout(timer);
            ghost.remove();
            animations.forEach((animation) => animation.cancel());
            content.classList.remove("animating");
            endAnimation = null;
            busy = false;
            markMore();
        };

        endAnimation = done;
        animations[1].onfinish = done;
        timer = setTimeout(done, 500);   // in case the tab is in the background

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

        if (startTip && startTip !== view.tip && startTip.id === view.tip.id) {
            startTip.likes = view.tip.likes;
        }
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
            startTip = null;
            section.hidden = true;
            save();
            return;
        }

        total = data.total_tips || tips.length;
        startTip = tips[0];

        if (!touched) {
            seen = [];
        }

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
            show(queue[0], shown ? "up" : null);

        }

        save();
        fill();

    }


    /* ---------- like ---------- */

    function queueLike() {
        clearTimeout(likeTimer);
        likeTimer = setTimeout(flushLike, 2000);
    }

    // big heart that pops where the text was double-tapped
    function burst(x, y) {

        const host = content.parentElement;

        if (reducedMotion() || !host.animate) {
            return;
        }

        const box = host.getBoundingClientRect();
        const heart = document.createElement("span");

        heart.className = "safety-burst";
        heart.setAttribute("aria-hidden", "true");
        heart.style.left = `${x - box.left}px`;
        heart.style.top = `${y - box.top}px`;
        heart.appendChild(likeButton.querySelector("svg").cloneNode(true));
        host.appendChild(heart);

        const animation = heart.animate(
            [
                { transform: "translate3d(0,0,0) scale(.3)", opacity: 0 },
                { transform: "translate3d(0,0,0) scale(1.15)", opacity: 0.95, offset: 0.3 },
                { transform: "translate3d(0,0,0) scale(1)", opacity: 0.9, offset: 0.6 },
                { transform: "translate3d(0,-30px,0) scale(.9)", opacity: 0 }
            ],
            { duration: 650, easing: "ease-out", fill: "forwards" }
        );

        const remove = () => heart.remove();

        animation.onfinish = remove;
        setTimeout(remove, 900);

    }

    // double-tap only likes, it never removes a like
    function doubleTap(x, y) {

        if (!view || !view.tip.id) {
            return;
        }

        touched = true;

        if (!view.liked) {
            view.liked = true;
            paintLike();
            queueLike();
        }

        burst(x, y);

    }

    likeButton.addEventListener("click", () => {

        if (!view) { return; }

        touched = true;
        view.liked = !view.liked;
        paintLike();
        queueLike();

    });


    /* ---------- next / previous ---------- */

    // returns false when there is nothing to move to
    function goNext(dir, dragX) {

        if (busy || !view || total <= 1) { return false; }

        // offline and the buffer is used up: go round the tips already seen
        if (queue.length < 2) {

            queue = queue.concat(
                seen.filter((s) => !queue.some((q) => q.id === s.id))
            );
            seen = [];

            if (queue.length < 2) {
                fill();
                return false;
            }

        }

        touched = true;
        flushLike();

        const old = queue.shift();

        seen = seen.concat(old).slice(-20);

        if (total <= queue.length + 1) {
            queue.push(old);          // every tip is already here
        }

        show(queue[0], dir, dragX);
        save();
        fill();

        if (allow("next", 10)) {
            pendingNext += 1;

            if (pendingNext >= 10) {
                flushNext();
            }
        }

        return true;

    }

    function goPrevious(dragX) {

        if (busy || !view || total <= 1) { return false; }

        const allHere = total <= queue.length;

        // with many tips, only tips already looked at can be shown again
        if (!allHere && !seen.length) { return false; }

        touched = true;
        flushLike();

        if (allHere) {
            queue.unshift(queue.pop());
            seen.pop();
        } else {
            const previous = seen.pop();

            queue = [previous]
                .concat(queue.filter((q) => q.id !== previous.id))
                .slice(0, BUFFER);
        }

        show(queue[0], "right", dragX);
        save();
        fill();

        return true;

    }

    nextButton.addEventListener("click", () => {

        const arrow = nextButton.querySelector("svg");

        if (arrow.animate && !reducedMotion()) {
            arrow.animate(
                [
                    { transform: "translateX(0)" },
                    { transform: "translateX(4px)" },
                    { transform: "translateX(0)" }
                ],
                { duration: 260, easing: "ease-out" }
            );
        }

        goNext("up");

    });


    /* ---------- finger gestures on the text ---------- */

    function springBack() {

        const text = $("safetyTipText");
        const now = text.style.transform;

        text.style.transform = "";

        if (now && text.animate && !reducedMotion()) {
            text.animate(
                [{ transform: now }, { transform: "translate3d(0,0,0)" }],
                { duration: 200, easing: "ease-out" }
            );
        }

    }

    content.addEventListener("pointerdown", (event) => {

        if (!event.isPrimary || event.button > 0) { return; }

        press = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            time: Date.now(),
            moved: 0,
            swiping: false,
            vertical: false
        };

    });

    content.addEventListener("pointermove", (event) => {

        if (!press || event.pointerId !== press.id) { return; }

        // mouse button was released outside the card
        if (event.pointerType === "mouse" && !(event.buttons & 1)) {
            if (press.swiping) { springBack(); }
            press = null;
            return;
        }

        const dx = event.clientX - press.x;
        const dy = event.clientY - press.y;

        press.moved = Math.max(press.moved, Math.hypot(dx, dy));

        if (!press.swiping) {

            if (press.vertical || busy) { return; }

            if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.3) {
                press.swiping = true;

                try {
                    content.setPointerCapture(press.id);
                } catch (e) { /* ignore */ }

            } else {

                if (Math.abs(dy) > 14 && Math.abs(dy) >= Math.abs(dx)) {
                    press.vertical = true;      // this one is a scroll
                }

                return;

            }

        }

        // the text follows the finger a little
        $("safetyTipText").style.transform = `translate3d(${dx * 0.28}px,0,0)`;

    });

    content.addEventListener("pointerup", (event) => {

        if (!press || event.pointerId !== press.id) { return; }

        const done = press;
        press = null;

        if (done.swiping) {

            const dx = event.clientX - done.x;
            let moved = false;

            if (Math.abs(dx) >= 50) {
                moved = dx < 0
                    ? goNext("left", dx * 0.28)
                    : goPrevious(dx * 0.28);
            }

            if (!moved) { springBack(); }

            lastTap = null;
            return;

        }

        // a tap: short and almost still
        const now = Date.now();

        if (done.moved >= 10 || now - done.time >= 300) {
            lastTap = null;
            return;
        }

        if (
            lastTap &&
            now - lastTap.time < 300 &&
            Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < 40
        ) {
            lastTap = null;
            doubleTap(event.clientX, event.clientY);
        } else {
            lastTap = { time: now, x: event.clientX, y: event.clientY };
        }

    });

    // the browser took the gesture for scrolling
    content.addEventListener("pointercancel", () => {

        if (press && press.swiping) { springBack(); }

        press = null;
        lastTap = null;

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

        // start with the server's current tip, so nothing swaps after opening
        startTip = saved.start && saved.start.text ? saved.start : null;

        if (startTip) {
            queue = [startTip]
                .concat(queue.filter((tip) => tip.id !== startTip.id))
                .slice(0, BUFFER);
        }

        if (queue.length) {
            show(queue[0], null);
        }
    }

    window.TipCard = { update, openQuery };

})();
