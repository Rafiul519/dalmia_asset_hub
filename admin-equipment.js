const API_BASE =
    "https://plant-asset-api.hrafiul729.workers.dev";

const TOKEN_KEY = "plant_asset_token";

const searchInput =
    document.getElementById("searchInput");

const searchButton =
    document.getElementById("searchButton");

const clearButton =
    document.getElementById("clearButton");

const addButton =
    document.getElementById("addButton");

const equipmentTable =
    document.getElementById("equipmentTable");

const equipmentTableBody =
    document.getElementById("equipmentTableBody");

const loadingState =
    document.getElementById("loadingState");

const emptyState =
    document.getElementById("emptyState");

const errorState =
    document.getElementById("errorState");

const errorMessage =
    document.getElementById("errorMessage");

const retryButton =
    document.getElementById("retryButton");

const resultCount =
    document.getElementById("resultCount");

const toast =
    document.getElementById("toast");

const tableWrapper =
    document.getElementById("tableWrapper");

/* ========================================
   PAGINATION STATE
======================================== */

const PAGE_SIZE = 10;

let currentPage = 1;
let activeQuery = "";
let serverPaged = false;
let fallbackResults = null;

const paginationBar =
    document.getElementById("pagination");

const prevPageButton =
    document.getElementById("prevPageButton");

const nextPageButton =
    document.getElementById("nextPageButton");

const pageInfo =
    document.getElementById("pageInfo");

const STATE_KEY = "plant_asset_equipment_list";

function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}


function redirectToLogin() {
    localStorage.removeItem(TOKEN_KEY);
    window.location.href = "admin-login.html";
}


function getHeaders() {

    const token = getToken();

    return {
        "Authorization": `Bearer ${token}`
    };
}


function showLoading() {

    loadingState.style.display = "block";
    errorState.style.display = "none";
    emptyState.style.display = "none";
    tableWrapper.style.display = "none";
}


function hideLoading() {
    loadingState.style.display = "none";
}


function showError(message) {

    hideLoading();

    tableWrapper.style.display = "none";
    emptyState.style.display = "none";

    errorMessage.textContent = message;
    errorState.style.display = "block";
}


function hideError() {
    errorState.style.display = "none";
}


function showEmpty() {

    hideLoading();

    tableWrapper.style.display = "none";
    errorState.style.display = "none";
    emptyState.style.display = "block";

    hidePagination();

    resultCount.textContent = "0 equipment found";
}


function escapeHtml(value) {

    if (
        value === null ||
        value === undefined
    ) {
        return "";
    }

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


function value(value) {

    if (
        value === null ||
        value === undefined ||
        String(value).trim() === ""
    ) {
        return "—";
    }

    return escapeHtml(value);
}


function getStatusClass(status) {

    const current =
        String(status || "")
            .trim()
            .toUpperCase();

    if (current === "ACTIVE") {
        return "status-active";
    }

    if (
        current === "INACTIVE" ||
        current === "IN-ACTIVE"
    ) {
        return "status-inactive";
    }

    return "status-other";
}


function showToast(message) {

    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}


function hidePagination() {

    if (paginationBar) {
        paginationBar.style.display = "none";
    }
}


function updatePagination(total, shown) {

    const totalPages =
        Math.max(
            1,
            Math.ceil(total / PAGE_SIZE)
        );

    const first =
        (currentPage - 1) * PAGE_SIZE + 1;

    const last =
        first + shown - 1;

    resultCount.textContent =
        `Showing ${first}\u2013${last} of ${total} equipment`;

    if (!paginationBar) {
        return;
    }

    pageInfo.textContent =
        `Page ${currentPage} of ${totalPages}`;

    prevPageButton.disabled =
        currentPage <= 1;

    nextPageButton.disabled =
        currentPage >= totalPages;

    paginationBar.style.display =
        totalPages > 1 ? "flex" : "none";

    try {
        sessionStorage.setItem(
            STATE_KEY,
            JSON.stringify({
                page: currentPage,
                q: activeQuery
            })
        );
    } catch {
        // storage not available, ignore
    }
}


// Used only when the API does not support paging yet:
// all matches arrive together and are paged here.
function showFallbackPage(page) {

    const total =
        fallbackResults.length;

    const maxPage =
        Math.max(
            1,
            Math.ceil(total / PAGE_SIZE)
        );

    currentPage =
        Math.min(
            Math.max(1, page),
            maxPage
        );

    const start =
        (currentPage - 1) * PAGE_SIZE;

    renderEquipment(
        fallbackResults.slice(
            start,
            start + PAGE_SIZE
        ),
        total
    );
}


function goToPage(page) {

    if (
        !serverPaged &&
        fallbackResults
    ) {
        showFallbackPage(page);
    } else {
        loadEquipment(page, true);
    }

    const toolbar =
        document.querySelector(".toolbar");

    if (toolbar) {
        toolbar.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}


async function loadEquipment(
    page = 1,
    keepQuery = false
) {

    const token = getToken();

    if (!token) {
        redirectToLogin();
        return;
    }

    if (!keepQuery) {
        activeQuery =
            searchInput.value.trim();
    }

    currentPage = page;

    showLoading();
    hideError();
    hidePagination();

    equipmentTableBody.innerHTML = "";

    let url =
        `${API_BASE}/api/admin/equipment` +
        `?page=${page}&page_size=${PAGE_SIZE}`;

    if (activeQuery) {
        url += `&q=${encodeURIComponent(activeQuery)}`;
    }

    try {

        const response =
            await fetch(url, {
                method: "GET",
                headers: getHeaders()
            });

        if (response.status === 401) {
            redirectToLogin();
            return;
        }

        let data = {};

        try {
            data = await response.json();
        } catch {
            data = {};
        }

        if (
            !response.ok ||
            !data.success
        ) {

            showError(
                data.message ||
                data.error ||
                "Unable to load equipment."
            );

            return;
        }

        const results =
            Array.isArray(data.results)
                ? data.results
                : [];

        if (typeof data.total === "number") {

            serverPaged = true;
            fallbackResults = null;

            currentPage =
                data.page || page;

            renderEquipment(
                results,
                data.total
            );

        } else {

            serverPaged = false;
            fallbackResults = results;

            showFallbackPage(page);
        }

    } catch (error) {

        console.error(
            "Equipment API error:",
            error
        );

        showError(
            "Unable to connect to the server."
        );
    }
}


function renderEquipment(
    equipment,
    total = equipment.length
) {

    hideLoading();
    hideError();

    equipmentTableBody.innerHTML = "";

    if (!equipment.length) {
        showEmpty();
        return;
    }

    tableWrapper.style.display = "block";
    emptyState.style.display = "none";

    equipment.forEach(item => {

        const row =
            document.createElement("tr");

        row.className = "equipment-row";

        const status =
            String(item.status || "")
                .trim()
                .toUpperCase();

        const statusClass =
            getStatusClass(status);

        row.innerHTML = `
            <td>
                <span class="tag-number">
                    ${value(item.tag_number)}
                </span>
            </td>

            <td>
                ${value(item.equipment_name)}
            </td>

            <td>
                ${value(item.equipment_type)}
            </td>

            <td>
                <span class="status ${statusClass}">
                    ${value(item.status)}
                </span>
            </td>

            <td>
                ${value(item.feeder)}
            </td>

            <td>
                ${value(item.mcc)}
            </td>

            <td>
                ${value(item.load_center)}
            </td>

            <td>
                ${value(item.section)}
            </td>

            <td>
                ${value(item.area)}
            </td>

            <td>
                ${value(item.building)}
            </td>

            <td>
                ${value(item.exact_location)}
            </td>

            <td>
                <button
                    type="button"
                    class="btn btn-primary edit-btn"
                >
                    Edit
                </button>

                <button
                    type="button"
                    class="btn btn-secondary delete-btn"
                >
                    Delete
                </button>
            </td>
        `;


        const editButton =
            row.querySelector(".edit-btn");

        editButton.addEventListener(
            "click",
            function(event) {

                event.stopPropagation();

                if (!item.id) {
                    showToast(
                        "Equipment ID not found."
                    );
                    return;
                }

                window.location.href =
                    `admin-edit-equipment.html?id=${encodeURIComponent(item.id)}`;
            }
        );


        const deleteButton =
            row.querySelector(".delete-btn");

        deleteButton.addEventListener(
            "click",
            function(event) {

                event.stopPropagation();

                if (!item.id) {
                    showToast(
                        "Equipment ID not found."
                    );
                    return;
                }

                window.location.href =
                    `admin-delete-equipment.html?id=${encodeURIComponent(item.id)}`;
            }
        );


        row.addEventListener(
            "click",
            function() {

                if (!item.id) {
                    return;
                }

                window.location.href =
                    `admin-edit-equipment.html?id=${encodeURIComponent(item.id)}`;
            }
        );


        equipmentTableBody.appendChild(row);
    });


    updatePagination(
        total,
        equipment.length
    );
}


searchButton.addEventListener(
    "click",
    function() {
        loadEquipment();
    }
);


searchInput.addEventListener(
    "keydown",
    function(event) {

        if (event.key === "Enter") {
            loadEquipment();
        }
    }
);


clearButton.addEventListener(
    "click",
    function() {

        searchInput.value = "";

        loadEquipment();
    }
);


addButton.addEventListener(
    "click",
    function() {

        window.location.href =
            "admin-add-equipment.html";
    }
);


retryButton.addEventListener(
    "click",
    function() {
        loadEquipment(currentPage, true);
    }
);


/* ========================================
   EXPORT / IMPORT
======================================== */

const EQUIPMENT_FIELDS = [
    "tag_number",
    "equipment_name",
    "equipment_type",
    "status",
    "feeder",
    "mcc",
    "load_center",
    "section",
    "area",
    "building",
    "exact_location",
    "location_note",
    "voltage",
    "power",
    "hp",
    "current",
    "ampere",
    "grease",
    "frequency",
    "rpm",
    "phase",
    "additional_note",
    "last_maintenance"
];

const HEADER_ALIASES = {
    tag: "tag_number",
    tag_no: "tag_number",
    name: "equipment_name",
    equipment: "equipment_name",
    type: "equipment_type",
    load_centre: "load_center",
    location: "exact_location",
    note: "additional_note",
    notes: "additional_note"
};

const IMPORT_CHUNK_SIZE = 200;

const exportButton =
    document.getElementById("exportButton");

const importButton =
    document.getElementById("importButton");

/* Export / Import stay visible for everyone, but only the Super Admin can use
   them. A normal admin just gets a message (the API blocks it as well). */
(function setupSuperAdminButtons() {

    let role = null;

    try {
        role = localStorage.getItem("plant_asset_role");
    } catch (e) { /* ignore */ }

    const block = (event) => {
        if (role === "admin") {
            event.preventDefault();
            event.stopImmediatePropagation();
            showToast("Only Rafiul can change or edit this.");
        }
    };

    [exportButton, importButton].forEach((button) => {
        if (button) {
            button.addEventListener("click", block, true);
        }
    });

    if (role) {
        return;
    }

    // role not saved yet (logged in before this update): ask once
    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) {
        return;
    }

    fetch(`${API_BASE}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: "include"
    })
        .then((response) => response.json())
        .then((data) => {
            if (data && data.admin) {
                role = data.admin.role || "admin";

                try {
                    localStorage.setItem("plant_asset_role", role);
                } catch (e) { /* ignore */ }
            }
        })
        .catch(() => {});

})();

const importModal =
    document.getElementById("importModal");

const importFile =
    document.getElementById("importFile");

const importPreview =
    document.getElementById("importPreview");

const importResult =
    document.getElementById("importResult");

const importStartButton =
    document.getElementById("importStartButton");

const importCloseButton =
    document.getElementById("importCloseButton");

const templateLink =
    document.getElementById("templateLink");

let importRecords = [];
let importBusy = false;


function downloadBlob(blob, filename) {

    const url =
        URL.createObjectURL(blob);

    const link =
        document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}


function todayStamp() {

    const now = new Date();

    const pad = n =>
        String(n).padStart(2, "0");

    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}


async function exportEquipment() {

    if (!getToken()) {
        redirectToLogin();
        return;
    }

    exportButton.disabled = true;
    exportButton.textContent = "Exporting...";

    try {

        const response =
            await fetch(
                `${API_BASE}/api/admin/equipment/export`,
                {
                    method: "GET",
                    headers: getHeaders()
                }
            );

        if (response.status === 401) {
            redirectToLogin();
            return;
        }

        if (!response.ok) {
            showToast("Export failed.");
            return;
        }

        const blob =
            await response.blob();

        downloadBlob(
            blob,
            `equipment-export-${todayStamp()}.csv`
        );

        showToast("Export downloaded.");

    } catch (error) {

        console.error("Export error:", error);

        showToast(
            "Unable to connect to the server."
        );

    } finally {

        exportButton.disabled = false;
        exportButton.textContent = "Export";
    }
}


function downloadTemplate() {

    const csv =
        "﻿" +
        EQUIPMENT_FIELDS.join(",") +
        "\r\n";

    downloadBlob(
        new Blob(
            [csv],
            { type: "text/csv;charset=utf-8" }
        ),
        "equipment-import-template.csv"
    );
}


function parseCsv(text) {

    if (text.charCodeAt(0) === 0xFEFF) {
        text = text.slice(1);
    }

    // Some regional Excel versions save with ";" instead of ","
    const firstLine =
        text.split(/\r\n|\n|\r/)[0] || "";

    const delimiter =
        (firstLine.match(/;/g) || []).length >
        (firstLine.match(/,/g) || []).length
            ? ";"
            : ",";

    const rows = [];

    let row = [];
    let field = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {

        const char = text[i];

        if (inQuotes) {

            if (char === '"') {

                if (text[i + 1] === '"') {
                    field += '"';
                    i++;
                } else {
                    inQuotes = false;
                }

            } else {
                field += char;
            }

        } else if (char === '"') {

            inQuotes = true;

        } else if (char === delimiter) {

            row.push(field);
            field = "";

        } else if (
            char === "\n" ||
            char === "\r"
        ) {

            if (
                char === "\r" &&
                text[i + 1] === "\n"
            ) {
                i++;
            }

            row.push(field);
            rows.push(row);

            row = [];
            field = "";

        } else {
            field += char;
        }
    }

    if (field !== "" || row.length) {
        row.push(field);
        rows.push(row);
    }

    return rows;
}


function normalizeHeader(header) {

    const key =
        String(header || "")
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "_")
            .replace(/^_+|_+$/g, "");

    return HEADER_ALIASES[key] || key;
}


function resetImportModal() {

    importRecords = [];

    importFile.value = "";

    importPreview.style.display = "none";
    importPreview.innerHTML = "";

    importResult.style.display = "none";
    importResult.innerHTML = "";
    importResult.classList.remove("has-errors");

    importStartButton.disabled = true;
    importStartButton.textContent = "Start Import";
}


function openImportModal() {

    resetImportModal();

    importModal.style.display = "flex";
}


function closeImportModal() {

    if (importBusy) {
        return;
    }

    importModal.style.display = "none";
}


function showPreviewMessage(html) {

    importPreview.innerHTML = html;
    importPreview.style.display = "block";
}


async function handleImportFile() {

    importRecords = [];
    importStartButton.disabled = true;

    importResult.style.display = "none";

    const file =
        importFile.files[0];

    if (!file) {
        importPreview.style.display = "none";
        return;
    }

    if (!/\.csv$/i.test(file.name)) {

        showPreviewMessage(
            "Please choose a .csv file. In Excel, use " +
            "File &rarr; Save As &rarr; CSV (UTF-8)."
        );

        return;
    }

    const text =
        await file.text();

    const table =
        parseCsv(text);

    if (table.length < 2) {

        showPreviewMessage(
            "The file has no data rows."
        );

        return;
    }

    const headers =
        table[0].map(normalizeHeader);

    if (!headers.includes("tag_number")) {

        showPreviewMessage(
            "Missing required column: <b>tag_number</b>."
        );

        return;
    }

    const recognized =
        headers.filter(
            h => EQUIPMENT_FIELDS.includes(h)
        );

    const ignored =
        table[0].filter(
            (h, i) =>
                String(h).trim() !== "" &&
                !EQUIPMENT_FIELDS.includes(headers[i])
        );

    for (let i = 1; i < table.length; i++) {

        const cells = table[i];

        if (
            cells.every(
                cell => String(cell).trim() === ""
            )
        ) {
            continue;
        }

        const record = {
            _row: i + 1
        };

        headers.forEach((header, index) => {

            if (EQUIPMENT_FIELDS.includes(header)) {
                record[header] =
                    cells[index] === undefined
                        ? ""
                        : cells[index];
            }
        });

        importRecords.push(record);
    }

    if (!importRecords.length) {

        showPreviewMessage(
            "The file has no data rows."
        );

        return;
    }

    let html =
        `<b>${importRecords.length}</b> row(s) ready to import.<br>` +
        `Columns used: ${recognized.map(escapeHtml).join(", ")}`;

    if (ignored.length) {

        html +=
            `<br>Ignored columns: ${ignored.map(escapeHtml).join(", ")}`;
    }

    showPreviewMessage(html);

    importStartButton.disabled = false;
}


async function startImport() {

    if (
        importBusy ||
        !importRecords.length
    ) {
        return;
    }

    if (!getToken()) {
        redirectToLogin();
        return;
    }

    const mode =
        document.querySelector(
            'input[name="importMode"]:checked'
        ).value;

    importBusy = true;

    importStartButton.disabled = true;
    importFile.disabled = true;

    const total = {
        inserted: 0,
        updated: 0,
        skipped: 0,
        failed: 0,
        errors: []
    };

    let aborted = "";

    for (
        let i = 0;
        i < importRecords.length;
        i += IMPORT_CHUNK_SIZE
    ) {

        importStartButton.textContent =
            `Importing ${Math.min(i + IMPORT_CHUNK_SIZE, importRecords.length)} / ${importRecords.length}`;

        const chunk =
            importRecords.slice(
                i,
                i + IMPORT_CHUNK_SIZE
            );

        try {

            const response =
                await fetch(
                    `${API_BASE}/api/admin/equipment/import`,
                    {
                        method: "POST",
                        headers: {
                            ...getHeaders(),
                            "Content-Type":
                                "application/json"
                        },
                        body: JSON.stringify({
                            mode,
                            rows: chunk
                        })
                    }
                );

            if (response.status === 401) {
                redirectToLogin();
                return;
            }

            let data = {};

            try {
                data = await response.json();
            } catch {
                data = {};
            }

            if (
                !response.ok ||
                !data.success
            ) {

                aborted =
                    data.error ||
                    data.message ||
                    "Import failed.";

                break;
            }

            total.inserted += data.inserted || 0;
            total.updated += data.updated || 0;
            total.skipped += data.skipped || 0;
            total.failed += data.failed || 0;

            if (Array.isArray(data.errors)) {
                total.errors.push(...data.errors);
            }

        } catch (error) {

            console.error("Import error:", error);

            aborted =
                "Unable to connect to the server.";

            break;
        }
    }

    importBusy = false;
    importFile.disabled = false;

    importStartButton.textContent = "Start Import";

    renderImportResult(total, aborted);

    // Rows are already saved; prevent running the same file twice by accident
    importRecords = [];

    if (total.inserted || total.updated) {
        loadEquipment();
    }
}


function renderImportResult(total, aborted) {

    let html = "";

    if (aborted) {

        html +=
            `<b>Import stopped:</b> ${escapeHtml(aborted)}<br>` +
            "Rows processed before this point were saved.<br>";
    }

    html +=
        `Added: <b>${total.inserted}</b> &middot; ` +
        `Updated: <b>${total.updated}</b> &middot; ` +
        `Skipped (already exist): <b>${total.skipped}</b> &middot; ` +
        `Failed: <b>${total.failed}</b>`;

    if (total.errors.length) {

        const shown =
            total.errors.slice(0, 50);

        html +=
            "<ul>" +
            shown.map(item =>
                `<li>Row ${item.row}` +
                (item.tag_number
                    ? ` (${escapeHtml(item.tag_number)})`
                    : "") +
                `: ${escapeHtml(item.error)}</li>`
            ).join("") +
            "</ul>";

        if (total.failed > shown.length) {

            html +=
                `<div>Showing first ${shown.length} errors.</div>`;
        }
    }

    importResult.innerHTML = html;

    importResult.classList.toggle(
        "has-errors",
        Boolean(aborted) || total.failed > 0
    );

    importResult.style.display = "block";
}


exportButton.addEventListener(
    "click",
    exportEquipment
);

importButton.addEventListener(
    "click",
    openImportModal
);

importCloseButton.addEventListener(
    "click",
    closeImportModal
);

importModal.addEventListener(
    "click",
    function(event) {

        if (event.target === importModal) {
            closeImportModal();
        }
    }
);

importFile.addEventListener(
    "change",
    handleImportFile
);

importStartButton.addEventListener(
    "click",
    startImport
);

templateLink.addEventListener(
    "click",
    function(event) {

        event.preventDefault();

        downloadTemplate();
    }
);


/* ========================================
   PAGINATION BUTTONS + FIRST LOAD
======================================== */

prevPageButton.addEventListener(
    "click",
    function() {
        goToPage(currentPage - 1);
    }
);

nextPageButton.addEventListener(
    "click",
    function() {
        goToPage(currentPage + 1);
    }
);


// Coming back from edit/delete/add: return to the same page and search
let initialPage = 1;

try {

    if (
        /admin-(edit|delete|add)-equipment/.test(
            document.referrer
        )
    ) {

        const saved =
            JSON.parse(
                sessionStorage.getItem(STATE_KEY) || "null"
            );

        if (saved) {
            searchInput.value = saved.q || "";
            initialPage = saved.page || 1;
        }
    }

} catch {
    // ignore
}

loadEquipment(initialPage);
