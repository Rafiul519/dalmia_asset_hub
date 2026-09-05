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


async function loadEquipment() {

    const token = getToken();

    if (!token) {
        redirectToLogin();
        return;
    }

    showLoading();
    hideError();

    equipmentTableBody.innerHTML = "";

    const query =
        searchInput.value.trim();

    let url =
        `${API_BASE}/api/admin/equipment`;

    if (query) {
        url += `?q=${encodeURIComponent(query)}`;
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

        renderEquipment(
            Array.isArray(data.results)
                ? data.results
                : []
        );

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


function renderEquipment(equipment) {

    hideLoading();
    hideError();

    equipmentTableBody.innerHTML = "";

    if (!equipment.length) {
        showEmpty();
        return;
    }

    tableWrapper.style.display = "block";
    emptyState.style.display = "none";
    // Sirf pehle 10 items display karne ke liye limit
equipment = equipment.slice(0, 10);
    // ... baki aapka purana pura code waise ka waisa rahega
    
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


    resultCount.textContent =
        `${equipment.length} equipment found`;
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
        loadEquipment();
    }
);


loadEquipment();