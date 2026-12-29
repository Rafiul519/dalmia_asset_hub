

/* =========================================
   ASSET DETAILS
   ========================================= */

const API_BASE_URL =
    "https://plant-asset-api.hrafiul729.workers.dev";


/* =========================================
   ELEMENTS
   ========================================= */

const assetContent =
    document.getElementById("assetContent");

const loadingState =
    document.getElementById("loadingState");

const errorState =
    document.getElementById("errorState");

const errorMessage =
    document.getElementById("errorMessage");

const retryButton =
    document.getElementById("retryButton");

const backButton =
    document.getElementById("backButton");

const backToSearchButton =
    document.getElementById("backToSearchButton");

const adminButton =
    document.getElementById("adminButton");

const toast =
    document.getElementById("toast");

const toastMessage =
    document.getElementById("toastMessage");


/* =========================================
   GET EQUIPMENT ID
   ========================================= */

const urlParams =
    new URLSearchParams(window.location.search);

const equipmentId =
    urlParams.get("id");


/* =========================================
   INITIAL LOAD
   ========================================= */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        setupEvents();

        if (!equipmentId) {
            showError(
                "Equipment ID is missing from the URL."
            );
            return;
        }

        loadEquipment();

    }
);


/* =========================================
   EVENTS
   ========================================= */

function setupEvents() {

    backButton?.addEventListener(
        "click",
        function () {
            window.location.href =
                "./index.html";
        }
    );


    backToSearchButton?.addEventListener(
        "click",
        function () {
            window.location.href =
                "./index.html";
        }
    );


    adminButton?.addEventListener(
        "click",
        function () {
            window.location.href =
                "./admin-login.html";
        }
    );


    retryButton?.addEventListener(
        "click",
        function () {
            loadEquipment();
        }
    );


    document
        .querySelectorAll(".section-edit-button")
        .forEach(function (button) {

            button.addEventListener(
                "click",
                function () {

                    const section =
                        button.dataset.section;

                    openEditRequest(section);

                }
            );

        });


    document
        .querySelectorAll(".add-details-button")
        .forEach(function (button) {

            button.addEventListener(
                "click",
                function () {

                    const section =
                        button.dataset.section;

                    openEditRequest(section);

                }
            );

        });

}


/* =========================================
   LOAD EQUIPMENT
   ========================================= */

async function loadEquipment() {

    showLoading();

    try {

        const response =
            await fetch(
                `${API_BASE_URL}/api/equipment/${encodeURIComponent(equipmentId)}`,
                {
                    method: "GET",
                    headers: {
                        "Accept": "application/json"
                    }
                }
            );


        const data =
            await parseResponse(response);


        if (
            !response.ok ||
            !data.success
        ) {

            throw new Error(
                data.message ||
                data.error ||
                "Unable to load equipment details."
            );

        }


        if (!data.equipment) {

            throw new Error(
                "Equipment information was not returned."
            );

        }


        renderEquipment(
            data.equipment
        );


        showAssetContent();

    } catch (error) {

        console.error(
            "Asset details error:",
            error
        );

        showError(
            error.message ||
            "Unable to load equipment details."
        );

    }

}


/* =========================================
   RENDER EQUIPMENT
   ========================================= */

function renderEquipment(equipment) {

    // kept for the "Share as image" button
    window.currentEquipment = equipment;

    // load the image maker quietly in idle time, so the first tap is quick
    if (!window.shareAssetImage) {
        const preload = () => loadShareScript().catch(() => {});

        if ("requestIdleCallback" in window) {
            requestIdleCallback(preload, { timeout: 4000 });
        } else {
            setTimeout(preload, 1500);
        }
    }

    setText(
        "tagNumber",
        equipment.tag_number
    );

    setText(
        "equipmentName",
        equipment.equipment_name
    );

    setText(
        "equipmentType",
        equipment.equipment_type
    );


    renderStatus(
        equipment.status
    );


    renderField(
        "power-location",
        "feeder",
        equipment.feeder
    );

    renderField(
        "power-location",
        "mcc",
        equipment.mcc
    );

    renderField(
        "power-location",
        "load_center",
        equipment.load_center
    );


    renderField(
        "site-location",
        "section",
        equipment.section
    );

    renderField(
        "site-location",
        "area",
        equipment.area
    );

    renderField(
        "site-location",
        "building",
        equipment.building
    );

    renderField(
        "site-location",
        "exact_location",
        equipment.exact_location
    );

    renderField(
        "site-location",
        "location_note",
        equipment.location_note
    );


    renderField(
        "electrical-details",
        "voltage",
        equipment.voltage
    );

    renderField(
        "electrical-details",
        "power",
        equipment.power
    );

    renderField(
        "electrical-details",
        "hp",
        equipment.hp
    );

    renderField(
        "electrical-details",
        "current",
        equipment.current
    );

    renderField(
        "electrical-details",
        "ampere",
        equipment.ampere
    );

    renderField(
        "electrical-details",
        "grease",
        equipment.grease
    );

    renderField(
        "electrical-details",
        "frequency",
        equipment.frequency
    );

    renderField(
        "electrical-details",
        "rpm",
        equipment.rpm
    );

    renderField(
        "electrical-details",
        "phase",
        equipment.phase
    );


    renderField(
        "additional-information",
        "additional_note",
        equipment.additional_note
    );

    renderField(
        "additional-information",
        "last_maintenance",
        equipment.last_maintenance
    );

}


/* =========================================
   RENDER FIELD
   ========================================= */

function renderField(
    sectionName,
    fieldName,
    fieldValue
) {

    const section =
        document.querySelector(
            `[data-section="${sectionName}"]`
        );


    if (!section) {
        return;
    }


    const field =
        section.querySelector(
            `[data-field="${fieldName}"]`
        );


    if (!field) {
        return;
    }


    const hasValue =
        fieldValue !== null &&
        fieldValue !== undefined &&
        String(fieldValue).trim() !== "";


    if (hasValue) {

        field.textContent =
            String(fieldValue).trim();

    } else {

        field.textContent =
            "—";

    }


    updateMissingState(
        sectionName
    );

}


/* =========================================
   UPDATE MISSING STATE
   ========================================= */

function updateMissingState(sectionName) {

    const section =
        document.querySelector(
            `[data-section="${sectionName}"]`
        );


    if (!section) {
        return;
    }


    const values =
        section.querySelectorAll(
            ".detail-value"
        );


    let hasInformation = false;


    values.forEach(function (value) {

        if (
            value.textContent.trim() !== "—" &&
            value.textContent.trim() !== ""
        ) {
            hasInformation = true;
        }

    });


    const missingBox =
        section.querySelector(
            ".missing-details"
        );


    if (!missingBox) {
        return;
    }


    if (hasInformation) {

        missingBox.hidden = true;

    } else {

        missingBox.hidden = false;

    }

}


/* =========================================
   STATUS
   ========================================= */

function renderStatus(status) {

    const element =
        document.getElementById(
            "equipmentStatus"
        );


    if (!element) {
        return;
    }


    const current =
        String(status || "")
            .trim()
            .toUpperCase();


    element.textContent =
        current || "UNKNOWN";


    element.classList.remove(
        "status-active",
        "status-inactive",
        "status-other"
    );


    if (current === "ACTIVE") {

        element.classList.add(
            "status-active"
        );

    } else if (
        current === "INACTIVE" ||
        current === "IN-ACTIVE"
    ) {

        element.classList.add(
            "status-inactive"
        );

    } else {

        element.classList.add(
            "status-other"
        );

    }

}


/* =========================================
   EDIT REQUEST
   ========================================= */

function openEditRequest(section) {

    if (!equipmentId) {
        showToast(
            "Equipment ID is missing."
        );
        return;
    }


    const url =
        `./edit-request.html?id=${encodeURIComponent(equipmentId)}&section=${encodeURIComponent(section)}`;


    window.location.href = url;

}


/* =========================================
   LOADING
   ========================================= */

function showLoading() {

    if (loadingState) {
        loadingState.hidden = false;
    }

    if (assetContent) {
        assetContent.hidden = true;
    }

    if (errorState) {
        errorState.hidden = true;
    }

}


/* =========================================
   SHOW CONTENT
   ========================================= */

function showAssetContent() {

    if (loadingState) {
        loadingState.hidden = true;
    }

    if (errorState) {
        errorState.hidden = true;
    }

    if (assetContent) {
        assetContent.hidden = false;
    }

}


/* =========================================
   SHOW ERROR
   ========================================= */

function showError(message) {

    if (loadingState) {
        loadingState.hidden = true;
    }

    if (assetContent) {
        assetContent.hidden = true;
    }

    if (errorMessage) {
        errorMessage.textContent =
            message;
    }

    if (errorState) {
        errorState.hidden = false;
    }

}


/* =========================================
   SET TEXT
   ========================================= */

function setText(
    elementId,
    value
) {

    const element =
        document.getElementById(
            elementId
        );


    if (!element) {
        return;
    }


    if (
        value === null ||
        value === undefined ||
        String(value).trim() === ""
    ) {

        element.textContent = "—";

        return;

    }


    element.textContent =
        String(value).trim();

}


/* =========================================
   API RESPONSE
   ========================================= */

async function parseResponse(response) {

    const text =
        await response.text();


    if (!text) {

        return {
            success: false,
            error: "Empty server response."
        };

    }


    try {

        return JSON.parse(text);

    } catch (error) {

        return {
            success: false,
            error: "Unexpected server response."
        };

    }

}


/* =========================================
   TOAST
   ========================================= */

function showToast(message) {

    if (!toast || !toastMessage) {

        alert(message);

        return;

    }


    toastMessage.textContent =
        message;


    toast.hidden = false;

}

/* =========================================
   SHARE AS IMAGE
   ========================================= */

let shareScriptPromise = null;

function loadShareScript() {

    if (window.shareAssetImage) {
        return Promise.resolve();
    }

    if (!shareScriptPromise) {

        shareScriptPromise = new Promise(function (resolve, reject) {

            const script = document.createElement("script");

            script.src = "./share-image.js";
            script.onload = resolve;
            script.onerror = function () {
                shareScriptPromise = null;
                reject(new Error("Could not load the share tool."));
            };

            document.head.appendChild(script);

        });

    }

    return shareScriptPromise;

}


document
    .getElementById("shareImageButton")
    ?.addEventListener("click", async function () {

        const button = this;

        if (!window.currentEquipment) {
            return;
        }

        button.disabled = true;

        try {

            await loadShareScript();

            const result =
                await window.shareAssetImage(window.currentEquipment);

            if (result === "downloaded") {
                showToast("Image saved. You can share it from your gallery.");
            }

        } catch (error) {

            console.error("Share image error:", error);

            showToast("Unable to create the image. Please try again.");

        } finally {

            button.disabled = false;

        }

    });
