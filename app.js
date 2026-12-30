

const API_BASE_URL = "https://plant-asset-api.hrafiul729.workers.dev";

const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");
const clearSearch = document.getElementById("clearSearch");

const searchHint = document.getElementById("searchHint");
const exampleTags = document.querySelectorAll(".example-tag");

const resultsSection = document.getElementById("resultsSection");
const resultsTitle = document.getElementById("resultsTitle");
const resultsCount = document.getElementById("resultsCount");
const resultsList = document.getElementById("resultsList");

const emptyState = document.getElementById("emptyState");

const loadingOverlay = document.getElementById("loadingOverlay");

const toast = document.getElementById("toast");
const toastMessage = document.getElementById("toastMessage");

const adminButton = document.getElementById("adminButton");
const addRequestButton = document.getElementById("addRequestButton");


let lastSearchQuery = "";
let currentRequestController = null;
let toastTimer = null;


/* =========================================
   INITIAL STATE
========================================= */

// Auto-focus only on desktop; on phones it pops the keyboard open during startup and makes it stutter
if (window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    searchInput?.focus();
}


/* =========================================
   SEARCH EVENTS
========================================= */

searchButton?.addEventListener("click", () => {
    performSearch();
});


searchInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        event.preventDefault();
        performSearch();
    }
});


searchInput?.addEventListener("input", () => {
    const hasValue = searchInput.value.trim().length > 0;

    if (clearSearch) {
        clearSearch.hidden = !hasValue;
    }

    if (searchHint) {
        searchHint.hidden = hasValue;
    }

    if (!hasValue) {
        clearResults();
    }
});


clearSearch?.addEventListener("click", () => {
    searchInput.value = "";

    clearSearch.hidden = true;

    if (searchHint) {
        searchHint.hidden = false;
    }

    clearResults();

    searchInput.focus();
});


exampleTags.forEach((button) => {
    button.addEventListener("click", () => {
        const example = button.dataset.searchExample || "";

        searchInput.value = example;

        if (clearSearch) {
            clearSearch.hidden = false;
        }

        if (searchHint) {
            searchHint.hidden = true;
        }

        performSearch();
    });
});


/* =========================================
   SEARCH
========================================= */

async function performSearch() {
    const query = searchInput.value.trim();

    if (!query) {
        showToast("Enter a tag, equipment name or MCC.");
        searchInput.focus();
        return;
    }


    const normalizedQuery = query.toLowerCase();


    if (normalizedQuery === lastSearchQuery) {
        return;
    }


    lastSearchQuery = normalizedQuery;


    if (currentRequestController) {
        currentRequestController.abort();
    }


    currentRequestController = new AbortController();


    setLoading(true);


    try {
        const url =
            `${API_BASE_URL}/api/equipment/search?q=${encodeURIComponent(query)}`;


        const response = await fetch(url, {
            method: "GET",
            signal: currentRequestController.signal
        });


        if (!response.ok) {
            throw new Error("Search request failed.");
        }


        const data = await response.json();


        if (!data.success) {
            throw new Error(
                data.error || "Unable to search equipment."
            );
        }


        // the server sends the real total: it goes up only when this search
        // found results (and includes other people's searches too)
        syncSearchCount(data.total_searches);

        const results = Array.isArray(data.results)
            ? data.results.slice(0, 20)
            : [];


        renderResults(results, query);


    } catch (error) {

        if (error.name === "AbortError") {
            return;
        }


        console.error(error);

        showToast(
            "Unable to search equipment. Please try again."
        );


        lastSearchQuery = "";

    } finally {

        currentRequestController = null;

        setLoading(false);
    }
}


/* =========================================
   RENDER RESULTS
========================================= */

function renderResults(results, query) {

    resultsList.innerHTML = "";


    if (!results.length) {

        resultsSection.hidden = true;

        emptyState.hidden = false;

        return;
    }


    emptyState.hidden = true;

    resultsSection.hidden = false;


    resultsTitle.textContent =
        `Results for "${query}"`;


    resultsCount.textContent =
        `${results.length} ${results.length === 1 ? "result" : "results"}`;


    const fragment = document.createDocumentFragment();


    results.forEach((equipment) => {

        const button = document.createElement("button");

        button.type = "button";

        button.className = "asset-result";


        button.innerHTML = `
            <span class="asset-result-icon" aria-hidden="true">
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                >
                    <rect
                        x="4"
                        y="5"
                        width="16"
                        height="14"
                        rx="2"
                    ></rect>

                    <path d="M8 9h8"></path>
                    <path d="M8 13h5"></path>
                    <path d="M8 17h3"></path>
                </svg>
            </span>

            <span class="asset-result-content">

                <span class="asset-tag">
                    ${escapeHtml(
                        equipment.tag_number || "NO TAG"
                    )}
                </span>

                <span class="asset-name">
                    ${escapeHtml(
                        equipment.equipment_name ||
                        "Unnamed Equipment"
                    )}
                </span>

                <span class="asset-meta">
                    ${renderMeta(equipment)}
                </span>

            </span>

            <svg
                class="asset-arrow"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
            >
                <path d="M5 12h14"></path>
                <path d="m13 6 6 6-6 6"></path>
            </svg>
        `;


        button.addEventListener("click", () => {
            openAssetDetails(equipment.id);
        });


        fragment.appendChild(button);
    });


    resultsList.appendChild(fragment);


    resultsSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


/* =========================================
   RESULT META
========================================= */

function renderMeta(equipment) {

    const items = [];


    if (equipment.equipment_type) {
        items.push(
            escapeHtml(equipment.equipment_type)
        );
    }


    if (equipment.mcc) {
        items.push(
            `MCC: ${escapeHtml(equipment.mcc)}`
        );
    }


    if (equipment.area) {
        items.push(
            escapeHtml(equipment.area)
        );
    }


    if (equipment.exact_location) {
        items.push(
            escapeHtml(equipment.exact_location)
        );
    }


    if (!items.length) {
        return "Equipment information";
    }


    return items
        .slice(0, 3)
        .map((item) => `<span>${item}</span>`)
        .join("<span aria-hidden=\"true\">•</span>");
}


/* =========================================
   ASSET DETAILS
========================================= */

/* =========================================
   ASSET DETAILS
========================================= */

async function openAssetDetails(id) {

    if (!id) {
        showToast("Equipment information is unavailable.");
        return;
    }

    setLoading(true);

    try {

        const response = await fetch(
            `${API_BASE_URL}/api/equipment/${encodeURIComponent(id)}`,
            {
                method: "GET"
            }
        );

        if (!response.ok) {
            throw new Error(
                "Equipment details request failed."
            );
        }

        const data = await response.json();

        if (!data.success || !data.equipment) {
            throw new Error(
                data.error ||
                "Equipment details not found."
            );
        }

        /*
         * Save selected equipment as backup.
         */
        sessionStorage.setItem(
            "selectedEquipment",
            JSON.stringify(data.equipment)
        );

        /*
         * IMPORTANT:
         * Send equipment ID to Asset Details page.
         */
        window.location.href =
            `./asset-details.html?id=${encodeURIComponent(id)}`;

    } catch (error) {

        console.error(
            "Asset details error:",
            error
        );

        showToast(
            "Unable to load equipment details."
        );

    } finally {

        setLoading(false);

    }
}

/* =========================================
   CLEAR RESULTS
========================================= */

function clearResults() {

    if (currentRequestController) {
        currentRequestController.abort();
        currentRequestController = null;
    }


    lastSearchQuery = "";


    resultsList.innerHTML = "";

    resultsSection.hidden = true;

    emptyState.hidden = true;
}


/* =========================================
   LOADING
========================================= */

function setLoading(isLoading) {

    if (!loadingOverlay) {
        return;
    }


    loadingOverlay.hidden = !isLoading;

    loadingOverlay.setAttribute(
        "aria-hidden",
        String(!isLoading)
    );


    if (searchButton) {
        searchButton.classList.toggle(
            "loading",
            isLoading
        );
    }
}


/* =========================================
   TOAST
========================================= */

function showToast(message) {

    if (!toast || !toastMessage) {
        return;
    }


    clearTimeout(toastTimer);


    toastMessage.textContent = message;

    toast.hidden = false;


    requestAnimationFrame(() => {
        toast.classList.add("show");
    });


    toastTimer = setTimeout(() => {

        toast.classList.remove("show");


        setTimeout(() => {
            toast.hidden = true;
        }, 180);

    }, 2800);
}


/* =========================================
   ADMIN BUTTON
========================================= */

adminButton?.addEventListener("click", () => {

    window.location.href =
        "./admin-login.html";

});


/* =========================================
   ADD EQUIPMENT REQUEST
========================================= */

addRequestButton?.addEventListener("click", () => {

    window.location.href =
        "./add-request.html";

});


/* =========================================
   HTML ESCAPE
========================================= */

function escapeHtml(value) {

    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}


/* =========================================
   HOME INFO: search counter + safety tip
   One small call after the page has loaded (idle time). It also wakes up
   the server/database, so the first search is faster. Last values are kept
   in localStorage (a few bytes) so the page shows them instantly next time.
========================================= */

const searchCountPill = document.getElementById("searchCountPill");
const searchCountText = document.getElementById("searchCountText");
const safetySection = document.getElementById("safetySection");
const safetyTipText = document.getElementById("safetyTipText");
const safetyTipAuthor = document.getElementById("safetyTipAuthor");

const HOME_INFO_KEY = "plantAssetHomeInfo";

let searchCountValue = null;


function renderSearchCount(animate) {

    if (!searchCountPill || searchCountValue === null) {
        return;
    }

    searchCountText.textContent =
        `${searchCountValue.toLocaleString("en-IN")} Searches`;

    searchCountPill.hidden = false;

    if (animate) {
        searchCountPill.classList.remove("tick");
        void searchCountPill.offsetWidth;   // restart the animation
        searchCountPill.classList.add("tick");
    }

}


function syncSearchCount(total) {

    const value = Number(total);

    if (!Number.isFinite(value) || value < 0) {
        return;
    }

    const changed = value !== searchCountValue;
    const grew = searchCountValue !== null && value > searchCountValue;

    searchCountValue = value;

    // small tick only when the number really went up (a search found results)
    renderSearchCount(grew);

    if (changed) {
        saveHomeInfo();
    }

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

function renderSafetyTip(tip) {

    if (!safetySection || !tip || !tip.text) {
        return;
    }

    fillFormattedText(safetyTipText, tip.text);
    safetyTipText.classList.toggle("multiline", tip.text.indexOf("\n") !== -1);
    safetyTipAuthor.textContent = tip.author ? `~ ${tip.author}` : "";
    safetySection.hidden = false;

}


function saveHomeInfo(tip) {

    try {
        const old = JSON.parse(localStorage.getItem(HOME_INFO_KEY) || "{}");

        localStorage.setItem(
            HOME_INFO_KEY,
            JSON.stringify({
                total: searchCountValue,
                tip: tip === undefined ? old.tip : tip
            })
        );
    } catch (e) { /* storage not available: ignore */ }

}


// show the last known values immediately
try {
    const saved = JSON.parse(localStorage.getItem(HOME_INFO_KEY) || "null");

    if (saved) {
        if (Number.isFinite(saved.total)) {
            searchCountValue = saved.total;
            renderSearchCount(false);
        }

        renderSafetyTip(saved.tip);
    }
} catch (e) { /* ignore */ }


window.addEventListener("load", () => {

    const loadHomeInfo = async () => {

        try {

            const response = await fetch(
                `${API_BASE_URL}/api/home-info`,
                { cache: "no-store" }
            );

            const data = await response.json();

            if (!data || !data.success) {
                return;
            }

            if (data.total_searches !== null && data.total_searches !== undefined) {
                // never move the number backwards while a search is in progress
                if (!currentRequestController) {
                    syncSearchCount(data.total_searches);
                }
            }

            if (data.tip && data.tip.text) {
                renderSafetyTip(data.tip);
            } else if (safetySection) {
                safetySection.hidden = true;
            }

            saveHomeInfo(data.tip || null);

        } catch (e) { /* offline or server busy: keep what is shown */ }

    };

    if ("requestIdleCallback" in window) {
        requestIdleCallback(loadHomeInfo, { timeout: 3000 });
    } else {
        setTimeout(loadHomeInfo, 1500);
    }

});
