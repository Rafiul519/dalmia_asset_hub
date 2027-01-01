/* =========================================
   ADMIN: SAFETY TIPS
   Any admin can add or delete a tip. Every change is saved in History.
   ========================================= */

const API_BASE = "https://plant-asset-api.hrafiul729.workers.dev";
const TOKEN_KEY = "plant_asset_token";

const $ = (id) => document.getElementById(id);

const tipForm = $("tipForm");
const tipText = $("tipText");
const tipAuthor = $("tipAuthor");
const tipCounter = $("tipCounter");
const tipSubmit = $("tipSubmit");
const tipList = $("tipList");
const tipCount = $("tipCount");
const loadingState = $("loadingState");
const errorState = $("errorState");
const errorMessage = $("errorMessage");
const emptyState = $("emptyState");
const toast = $("toast");
const toastMessage = $("toastMessage");


function authHeaders(extra) {
    return {
        Authorization: `Bearer ${localStorage.getItem(TOKEN_KEY)}`,
        ...(extra || {})
    };
}

function showToast(message) {
    toastMessage.textContent = message;
    toast.hidden = false;
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => { toast.hidden = true; }, 3500);
}

function setView(view) {
    loadingState.hidden = view !== "loading";
    errorState.hidden = view !== "error";
    emptyState.hidden = view !== "empty";
    tipList.hidden = view !== "list";
}

function formatTime(value) {
    if (!value) { return ""; }
    const date = new Date(value.replace(" ", "T") + "Z");
    if (isNaN(date)) { return value; }
    return date.toLocaleString("en-IN", {
        day: "2-digit", month: "short", year: "numeric"
    });
}


/* *text* -> bold, new lines kept. Built with DOM nodes (no innerHTML = safe). */
function fillFormattedText(el, text) {
    el.textContent = "";
    const parts = String(text).split(/\*([^*\n]+)\*/);
    parts.forEach((part, i) => {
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


function render(tips) {

    tipList.innerHTML = "";

    tipCount.textContent =
        `${tips.length} ${tips.length === 1 ? "tip" : "tips"}`;

    tips.forEach((tip) => {

        const li = document.createElement("li");
        li.className = "history-item";

        const main = document.createElement("div");
        main.className = "history-main";

        const summary = document.createElement("div");
        summary.className = "history-summary";
        fillFormattedText(summary, tip.tip_text);

        const meta = document.createElement("div");
        meta.className = "history-meta";
        meta.textContent =
            `~ ${tip.author_name} · ${formatTime(tip.created_at)} · ♥ ${tip.like_count || 0}`;

        main.append(summary, meta);

        const side = document.createElement("div");
        side.className = "history-side";

        const del = document.createElement("button");
        del.type = "button";
        del.className = "delete-tip-button";
        del.textContent = "Delete";
        del.dataset.id = tip.id;
        del.dataset.text = tip.tip_text;

        side.append(del);
        li.append(main, side);
        tipList.append(li);

    });

}


async function loadTips() {

    setView("loading");

    try {

        const response = await fetch(`${API_BASE}/api/admin/safety-tips`, {
            headers: authHeaders(),
            credentials: "include"
        });

        if (response.status === 401) {
            localStorage.removeItem(TOKEN_KEY);
            window.location.href = "./admin-login.html";
            return;
        }

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.error || "Could not load tips.");
        }

        if (data.tips.length === 0) {
            tipCount.textContent = "0 tips";
            setView("empty");
            return;
        }

        render(data.tips);
        setView("list");

    } catch (error) {

        errorMessage.textContent = error.message || "Something went wrong.";
        setView("error");

    }

}


/* ---------- events ---------- */

tipText.addEventListener("input", () => {
    tipCounter.textContent = `${tipText.value.length} / 1500`;
});

tipForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const text = tipText.value.trim();
    const author = tipAuthor.value.trim();

    if (text.length < 5 || !author) {
        showToast("Please write the tip and your name.");
        return;
    }

    tipSubmit.disabled = true;
    tipSubmit.textContent = "Adding...";

    try {

        const response = await fetch(`${API_BASE}/api/admin/safety-tips`, {
            method: "POST",
            headers: authHeaders({ "Content-Type": "application/json" }),
            credentials: "include",
            body: JSON.stringify({ tip_text: text, author_name: author })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok || !data.success) {
            throw new Error(data.error || "Could not add the tip.");
        }

        tipText.value = "";
        tipCounter.textContent = "0 / 1500";
        showToast("Safety tip added.");
        await loadTips();

    } catch (error) {

        showToast(error.message);

    } finally {

        tipSubmit.disabled = false;
        tipSubmit.textContent = "+ Add Tip";

    }

});

tipList.addEventListener("click", async (event) => {

    const button = event.target.closest(".delete-tip-button");

    if (!button) { return; }

    if (!window.confirm(`Delete this tip?\n\n${button.dataset.text}`)) {
        return;
    }

    button.disabled = true;

    try {

        const response = await fetch(
            `${API_BASE}/api/admin/safety-tips/${button.dataset.id}`,
            {
                method: "DELETE",
                headers: authHeaders(),
                credentials: "include"
            }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok || !data.success) {
            throw new Error(data.error || "Could not delete the tip.");
        }

        showToast("Safety tip deleted.");
        await loadTips();

    } catch (error) {

        showToast(error.message);
        button.disabled = false;

    }

});

$("refreshButton").addEventListener("click", loadTips);
$("retryButton").addEventListener("click", loadTips);
$("backButton").addEventListener("click", () => { window.location.href = "./admin.html"; });
$("logoutButton").addEventListener("click", () => {
    localStorage.removeItem(TOKEN_KEY);
    window.location.href = "./admin-login.html";
});


/* ---------- start ---------- */

async function start() {

    if (!localStorage.getItem(TOKEN_KEY)) {
        window.location.href = "./admin-login.html";
        return;
    }

    // pre-fill the name with the logged-in admin's name (can be changed)
    try {
        const response = await fetch(`${API_BASE}/api/auth/me`, {
            headers: authHeaders(),
            credentials: "include"
        });
        const data = await response.json();

        if (data && data.admin && !tipAuthor.value) {
            tipAuthor.value = data.admin.username;
        }
    } catch (e) { /* the admin can type the name */ }

    loadTips();

}

start();
