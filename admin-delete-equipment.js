const API_BASE =
    "https://plant-asset-api.hrafiul729.workers.dev";

const TOKEN_KEY =
    "plant_asset_token";


document.addEventListener("DOMContentLoaded", () => {

    const searchSection =
        document.getElementById("searchSection");

    const searchInput =
        document.getElementById("searchInput");

    const searchBtn =
        document.getElementById("searchBtn");

    const searchLoading =
        document.getElementById("searchLoading");

    const searchError =
        document.getElementById("searchError");

    const searchResults =
        document.getElementById("searchResults");


    const loadingBox =
        document.getElementById("loadingBox");

    const errorBox =
        document.getElementById("errorBox");

    const deleteContent =
        document.getElementById("deleteContent");


    const backBtn =
        document.getElementById("backBtn");

    const cancelBtn =
        document.getElementById("cancelBtn");

    const deleteBtn =
        document.getElementById("deleteBtn");

    const confirmTag =
        document.getElementById("confirmTag");

    const requiredTag =
        document.getElementById("requiredTag");


    const equipmentName =
        document.getElementById("equipmentName");

    const equipmentStatus =
        document.getElementById("equipmentStatus");

    const tagNumber =
        document.getElementById("tagNumber");

    const equipmentType =
        document.getElementById("equipmentType");

    const feeder =
        document.getElementById("feeder");

    const mcc =
        document.getElementById("mcc");

    const location =
        document.getElementById("location");

    const area =
        document.getElementById("area");


    let selectedEquipment = null;


    /* =========================================
       TOKEN
       ========================================= */

    function getToken() {

        return localStorage.getItem(
            TOKEN_KEY
        );
    }


    /* =========================================
       URL ID
       ========================================= */

    function getId() {

        const params =
            new URLSearchParams(
                window.location.search
            );

        return params.get("id");
    }


    /* =========================================
       PAGE STATES
       ========================================= */

    function showError(message) {

        loadingBox.style.display = "none";

        deleteContent.style.display = "none";

        errorBox.textContent =
            message;

        errorBox.style.display =
            "block";
    }


    function showContent() {

        loadingBox.style.display =
            "none";

        errorBox.style.display =
            "none";

        deleteContent.style.display =
            "block";
    }


    function showSearch() {

        searchSection.style.display =
            "block";

        loadingBox.style.display =
            "none";

        errorBox.style.display =
            "none";

        deleteContent.style.display =
            "none";
    }


    function hideSearch() {

        searchSection.style.display =
            "none";
    }


    /* =========================================
       VALUE
       ========================================= */

    function setValue(element, value) {

        if (
            value === null ||
            value === undefined ||
            String(value).trim() === ""
        ) {

            element.textContent =
                "Not available";

            return;
        }

        element.textContent =
            String(value);
    }


    /* =========================================
       LOAD EQUIPMENT BY ID
       ========================================= */

    async function loadEquipmentById(id) {

        hideSearch();

        loadingBox.style.display =
            "flex";

        errorBox.style.display =
            "none";

        deleteContent.style.display =
            "none";


        try {

            const response =
                await fetch(
                    `${API_BASE}/api/equipment/${encodeURIComponent(id)}`
                );


            let data = {};

            try {

                data =
                    await response.json();

            } catch {

                data = {};

            }


            if (
                response.status === 404
            ) {

                showError(
                    data.message ||
                    "Equipment not found."
                );

                return;
            }


            if (
                !response.ok ||
                !data.success ||
                !data.equipment
            ) {

                showError(
                    data.message ||
                    "Unable to load equipment."
                );

                return;
            }


            selectEquipment(
                data.equipment
            );

        } catch (error) {

            showError(
                "Unable to connect to the API."
            );
        }
    }


    /* =========================================
       SELECT EQUIPMENT
       ========================================= */

    function selectEquipment(equipment) {

        selectedEquipment =
            equipment;


        setValue(
            equipmentName,
            equipment.equipment_name
        );


        setValue(
            equipmentStatus,
            equipment.status
        );


        setValue(
            tagNumber,
            equipment.tag_number
        );


        setValue(
            equipmentType,
            equipment.equipment_type
        );


        setValue(
            feeder,
            equipment.feeder
        );


        setValue(
            mcc,
            equipment.mcc
        );


        setValue(
            location,
            equipment.exact_location
        );


        setValue(
            area,
            equipment.area
        );


        requiredTag.textContent =
            equipment.tag_number || "";


        confirmTag.value = "";

        deleteBtn.disabled = true;

        hideSearch();

        showContent();

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }


    /* =========================================
       SEARCH STATES
       ========================================= */

    function showSearchLoading() {

        searchLoading.style.display =
            "block";

        searchError.style.display =
            "none";

        searchResults.style.display =
            "none";
    }


    function hideSearchLoading() {

        searchLoading.style.display =
            "none";
    }


    function showSearchError(message) {

        hideSearchLoading();

        searchResults.style.display =
            "none";

        searchError.textContent =
            message;

        searchError.style.display =
            "block";
    }


    function clearSearchState() {

        searchLoading.style.display =
            "none";

        searchError.style.display =
            "none";

        searchResults.innerHTML = "";

        searchResults.style.display =
            "none";
    }


    /* =========================================
       SEARCH RESULT VALUE
       ========================================= */

    function displayValue(value) {

        if (
            value === null ||
            value === undefined ||
            String(value).trim() === ""
        ) {

            return "Not available";
        }

        return String(value);
    }


    /* =========================================
       RENDER SEARCH RESULTS
       ========================================= */

    function renderSearchResults(results) {

        hideSearchLoading();

        searchResults.innerHTML = "";


        if (!results.length) {

            searchResults.innerHTML = `
                <div class="search-state">
                    No equipment found.
                </div>
            `;

            searchResults.style.display =
                "block";

            return;
        }


        const limitedResults =
            results.slice(0, 10);


        limitedResults.forEach(
            equipment => {

                const result =
                    document.createElement("button");

                result.type =
                    "button";

                result.className =
                    "search-result-item";


                const tag =
                    displayValue(
                        equipment.tag_number
                    );

                const name =
                    displayValue(
                        equipment.equipment_name
                    );

                const type =
                    displayValue(
                        equipment.equipment_type
                    );

                const mccValue =
                    displayValue(
                        equipment.mcc
                    );

                const areaValue =
                    displayValue(
                        equipment.area
                    );


                result.innerHTML = `
                    <div class="search-result-top">

                        <span class="search-result-tag">
                            ${tag}
                        </span>

                        <span class="search-result-status">
                            ${displayValue(
                                equipment.status
                            )}
                        </span>

                    </div>

                    <p class="search-result-name">
                        ${name}
                    </p>

                    <div class="search-result-meta">

                        <span>
                            Type: ${type}
                        </span>

                        <span>
                            MCC: ${mccValue}
                        </span>

                        <span>
                            Area: ${areaValue}
                        </span>

                    </div>
                `;


                result.addEventListener(
                    "click",
                    () => {

                        if (!equipment.id) {

                            showSearchError(
                                "Equipment ID not found."
                            );

                            return;
                        }


                        selectEquipment(
                            equipment
                        );
                    }
                );


                searchResults.appendChild(
                    result
                );
            }
        );


        searchResults.style.display =
            "flex";
    }


    /* =========================================
       SEARCH EQUIPMENT
       ========================================= */

    async function searchEquipment() {

        const query =
            searchInput.value.trim();


        if (!query) {

            showSearchError(
                "Please enter a search term."
            );

            searchInput.focus();

            return;
        }


        showSearchLoading();


        try {

            const response =
                await fetch(
                    `${API_BASE}/api/admin/equipment?q=${encodeURIComponent(query)}`,
                    {
                        method: "GET",

                        headers: {
                            "Authorization":
                                `Bearer ${getToken()}`
                        }
                    }
                );


            let data = {};

            try {

                data =
                    await response.json();

            } catch {

                data = {};

            }


            if (
                response.status === 401
            ) {

                localStorage.removeItem(
                    TOKEN_KEY
                );

                window.location.href =
                    "admin-login.html";

                return;
            }


            if (
                !response.ok ||
                !data.success
            ) {

                showSearchError(
                    data.message ||
                    data.error ||
                    "Unable to search equipment."
                );

                return;
            }


            renderSearchResults(
                Array.isArray(data.results)
                    ? data.results
                    : []
            );

        } catch (error) {

            showSearchError(
                "Unable to connect to the API."
            );
        }
    }


    /* =========================================
       CONFIRM TAG
       ========================================= */

    confirmTag.addEventListener(
        "input",
        () => {

            if (!selectedEquipment) {

                deleteBtn.disabled =
                    true;

                return;
            }


            const required =
                String(
                    selectedEquipment.tag_number ||
                    ""
                ).trim();


            const entered =
                String(
                    confirmTag.value
                ).trim();


            deleteBtn.disabled =
                !required ||
                entered !== required;
        }
    );


    /* =========================================
       SEARCH BUTTON
       ========================================= */

    searchBtn.addEventListener(
        "click",
        () => {

            searchEquipment();
        }
    );


    /* =========================================
       SEARCH ENTER
       ========================================= */

    searchInput.addEventListener(
        "keydown",
        event => {

            if (
                event.key === "Enter"
            ) {

                event.preventDefault();

                searchEquipment();
            }
        }
    );


    /* =========================================
       DELETE EQUIPMENT
       ========================================= */

    deleteBtn.addEventListener(
        "click",
        async () => {

            if (!selectedEquipment) {

                showError(
                    "Please select an equipment first."
                );

                return;
            }


            const id =
                selectedEquipment.id;


            const token =
                getToken();


            if (!id) {

                showError(
                    "Equipment ID is missing."
                );

                return;
            }


            if (!token) {

                window.location.href =
                    "admin-login.html";

                return;
            }


            const required =
                String(
                    selectedEquipment.tag_number ||
                    ""
                ).trim();


            const entered =
                String(
                    confirmTag.value
                ).trim();


            if (
                !required ||
                entered !== required
            ) {

                showError(
                    "Please enter the exact tag number."
                );

                return;
            }


            deleteBtn.disabled =
                true;

            deleteBtn.textContent =
                "Deleting...";


            try {

                const response =
                    await fetch(
                        `${API_BASE}/api/admin/equipment/${encodeURIComponent(id)}`,
                        {
                            method: "DELETE",

                            headers: {
                                "Authorization":
                                    `Bearer ${token}`
                            }
                        }
                    );


                let data = {};

                try {

                    data =
                        await response.json();

                } catch {

                    data = {};

                }


                if (
                    response.status === 401
                ) {

                    localStorage.removeItem(
                        TOKEN_KEY
                    );

                    window.location.href =
                        "admin-login.html";

                    return;
                }


                if (
                    response.status === 409
                ) {

                    showError(
                        data.message ||
                        "This equipment has pending requests and cannot be deleted."
                    );

                    deleteBtn.disabled =
                        false;

                    deleteBtn.textContent =
                        "Delete Equipment";

                    return;
                }


                if (
                    !response.ok ||
                    !data.success
                ) {

                    showError(
                        data.message ||
                        data.error ||
                        "Equipment could not be deleted."
                    );

                    deleteBtn.disabled =
                        false;

                    deleteBtn.textContent =
                        "Delete Equipment";

                    return;
                }


                window.location.href =
                    "admin-equipment.html";

            } catch (error) {

                showError(
                    "Unable to connect to the API."
                );

                deleteBtn.disabled =
                    false;

                deleteBtn.textContent =
                    "Delete Equipment";
            }
        }
    );


    /* =========================================
       BACK BUTTON
       ========================================= */

    backBtn.addEventListener(
        "click",
        () => {

            window.location.href =
                "admin.html";
        }
    );


    /* =========================================
       CANCEL BUTTON
       ========================================= */

    cancelBtn.addEventListener(
        "click",
        () => {

            window.location.href =
                "admin.html";
        }
    );


    /* =========================================
       INITIAL PAGE LOAD
       ========================================= */

    const id =
        getId();


    if (id) {

        loadEquipmentById(id);

    } else {

        showSearch();

        clearSearchState();

        searchInput.focus();
    }

});