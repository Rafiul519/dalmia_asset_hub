/* =========================================
   ADMIN HISTORY
   - 10 rows per API call (the server keeps the latest 50)
   - Pages already opened are kept in memory, so going Previous/Next
     again does not call the API again. Refresh / Reverse clears them.
   ========================================= */

const API_BASE =
    "https://plant-asset-api.hrafiul729.workers.dev";

const TOKEN_KEY = "plant_asset_token";
const ROLE_KEY = "plant_asset_role";

const $ = (id) => document.getElementById(id);

const loadingState = $("loadingState");
const errorState = $("errorState");
const errorMessage = $("errorMessage");
const emptyState = $("emptyState");
const historyList = $("historyList");
const pager = $("pager");
const prevButton = $("prevButton");
const nextButton = $("nextButton");
const pageInfo = $("pageInfo");
const toast = $("toast");
const toastMessage = $("toastMessage");

let currentPage = 1;
let isSuperAdmin = false;
let isNormalAdmin = false;
const pageCache = new Map();


/* ---------- helpers ---------- */

function authHeaders() {
    return {
        Authorization:
            `Bearer ${localStorage.getItem(TOKEN_KEY)}`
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
    historyList.hidden = view !== "list";
    pager.hidden = view !== "list";
}

function formatTime(value) {
    if (!value) { return ""; }
    // database time is UTC "YYYY-MM-DD HH:MM:SS"
    const date = new Date(value.replace(" ", "T") + "Z");
    if (isNaN(date)) { return value; }
    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
    });
}

const ACTION_LABELS = {
    ADD_EQUIPMENT: ["Added", "act-add"],
    UPDATE_EQUIPMENT: ["Edited", ""],
    DELETE_EQUIPMENT: ["Deleted", "act-delete"],
    APPROVE_REQUEST: ["Approved", "act-approve"],
    REJECT_REQUEST: ["Rejected", "act-reject"],
    IMPORT_EQUIPMENT: ["Import", ""],
    CREATE_ADMIN: ["New admin", "act-add"],
    DELETE_ADMIN: ["Admin deleted", "act-delete"],
    ADD_TIP: ["Safety tip", "act-add"],
    DELETE_TIP: ["Tip deleted", "act-delete"],
    REVERSE: ["Reversed", "act-reverse"]
};


/* ---------- role ---------- */

async function loadRole() {

    let role = null;

    try { role = localStorage.getItem(ROLE_KEY); } catch (e) { /* ignore */ }

    if (!role) {
        try {
            const response = await fetch(`${API_BASE}/api/auth/me`, {
                headers: authHeaders(),
                credentials: "include"
            });
            const data = await response.json();
            role = data && data.admin ? data.admin.role : null;
            if (role) { localStorage.setItem(ROLE_KEY, role); }
        } catch (e) { /* ignore */ }
    }

    isSuperAdmin = role === "super_admin";
    isNormalAdmin = role === "admin";

}


/* ---------- rendering ---------- */

function render(data) {

    historyList.innerHTML = "";

    data.results.forEach((item) => {

        const [label, cls] =
            ACTION_LABELS[item.action] || [item.action, ""];

        const li = document.createElement("li");
        li.className = "history-item";

        const main = document.createElement("div");
        main.className = "history-main";

        const top = document.createElement("div");
        top.className = "history-top";

        const user = document.createElement("span");
        user.className = "history-user";
        user.textContent = item.admin_name;

        const badge = document.createElement("span");
        badge.className = "history-badge " + cls;
        badge.textContent = label;

        top.append(user, badge);

        if (item.reversed_at) {
            const done = document.createElement("span");
            done.className = "history-badge act-reverse";
            done.textContent = `Reversed by ${item.reversed_by || "admin"}`;
            top.append(done);
        }

        const summary = document.createElement("div");
        summary.className = "history-summary";
        summary.textContent = item.summary || "";

        const meta = document.createElement("div");
        meta.className = "history-meta";
        meta.textContent = formatTime(item.created_at);

        main.append(top, summary, meta);
        li.append(main);

        if (item.reversible) {
            const side = document.createElement("div");
            side.className = "history-side";

            const button = document.createElement("button");
            button.type = "button";
            button.className = "reverse-button";
            button.textContent = "↶ Reverse";
            button.dataset.id = item.id;
            button.dataset.summary = item.summary || "";

            side.append(button);
            li.append(side);
        }

        historyList.append(li);

    });

    pageInfo.textContent = `Page ${data.page}`;
    prevButton.disabled = data.page <= 1;
    nextButton.disabled = !data.has_more;

}


/* ---------- loading ---------- */

async function loadPage(page) {

    if (pageCache.has(page)) {
        currentPage = page;
        render(pageCache.get(page));
        setView("list");
        return;
    }

    setView("loading");

    try {

        const response = await fetch(
            `${API_BASE}/api/admin/history?page=${page}`,
            { headers: authHeaders(), credentials: "include" }
        );

        if (response.status === 401) {
            localStorage.removeItem(TOKEN_KEY);
            window.location.href = "./admin-login.html";
            return;
        }

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.error || "Could not load history.");
        }

        currentPage = data.page;

        if (data.results.length === 0 && data.page === 1) {
            pageInfo.textContent = "Page 1";
            setView("empty");
            return;
        }

        pageCache.set(data.page, data);
        render(data);
        setView("list");

    } catch (error) {

        errorMessage.textContent =
            error.message || "Something went wrong.";
        setView("error");

    }

}


/* ---------- events ---------- */

prevButton.addEventListener("click", () => loadPage(currentPage - 1));
nextButton.addEventListener("click", () => loadPage(currentPage + 1));

$("retryButton").addEventListener("click", () => loadPage(currentPage));

$("refreshButton").addEventListener("click", () => {
    pageCache.clear();
    loadPage(currentPage);
});

$("backButton").addEventListener("click", () => {
    window.location.href = "./admin.html";
});

$("logoutButton").addEventListener("click", () => {
    localStorage.removeItem(TOKEN_KEY);
    window.location.href = "./admin-login.html";
});

historyList.addEventListener("click", async (event) => {

    const button = event.target.closest(".reverse-button");

    if (!button) { return; }

    if (isNormalAdmin) {
        showToast("Only Rafiul can change or edit this.");
        return;
    }

    if (!window.confirm(
        `Reverse this action?\n\n${button.dataset.summary}`
    )) {
        return;
    }

    button.disabled = true;
    button.textContent = "Reversing...";

    try {

        const response = await fetch(
            `${API_BASE}/api/admin/history/${button.dataset.id}/reverse`,
            {
                method: "POST",
                headers: authHeaders(),
                credentials: "include"
            }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok || !data.success) {
            throw new Error(data.error || "Could not reverse.");
        }

        showToast("Action reversed.");
        pageCache.clear();
        await loadPage(1);

    } catch (error) {

        showToast(error.message);
        button.disabled = false;
        button.textContent = "↶ Reverse";

    }

});


/* ---------- start ---------- */

if (!localStorage.getItem(TOKEN_KEY)) {
    window.location.href = "./admin-login.html";
} else {
    loadRole().then(() => loadPage(1));
}
