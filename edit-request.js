const API_BASE_URL =
    "https://plant-asset-api.hrafiul729.workers.dev";


/* ========================================
   ELEMENTS
======================================== */

const form =
    document.getElementById("editRequestForm");

const backButton =
    document.getElementById("backButton");

const adminButton =
    document.getElementById("adminButton");

const cancelButton =
    document.getElementById("cancelButton");

const submitButton =
    document.getElementById("submitButton");

const buttonText =
    submitButton?.querySelector(".button-text");

const buttonSpinner =
    submitButton?.querySelector(".button-spinner");

const equipmentName =
    document.getElementById("equipmentName");

const equipmentTag =
    document.getElementById("equipmentTag");

const equipmentIdInput =
    document.getElementById("equipmentId");

const requestSectionInput =
    document.getElementById("requestSection");

const sectionTitle =
    document.getElementById("sectionTitle");

const sectionDescription =
    document.getElementById("sectionDescription");

const powerLocationFields =
    document.getElementById("powerLocationFields");

const siteLocationFields =
    document.getElementById("siteLocationFields");

const electricalFields =
    document.getElementById("electricalFields");

const additionalFields =
    document.getElementById("additionalFields");

const successModal =
    document.getElementById("successModal");

const requestCode =
    document.getElementById("requestCode");

const successCloseButton =
    document.getElementById("successCloseButton");

const toast =
    document.getElementById("toast");

const toastMessage =
    document.getElementById("toastMessage");


/* ========================================
   URL DATA
======================================== */

const urlParams =
    new URLSearchParams(
        window.location.search
    );

const equipmentId =
    urlParams.get("id");

const selectedSection =
    urlParams.get("section");


let equipmentData = null;
let toastTimer = null;


/* ========================================
   START
======================================== */

document.addEventListener(
    "DOMContentLoaded",
    initialize
);


function initialize() {

    /*
     * IMPORTANT:
     * Setup navigation immediately.
     * Do not wait for API.
     */

    setupEvents();


    /*
     * Validate URL.
     */

    if (!equipmentId) {

        showToast(
            "Equipment ID is missing."
        );

        return;

    }


    if (!selectedSection) {

        showToast(
            "Request section is missing."
        );

        return;

    }


    if (
        getSectionFields(
            selectedSection
        ).length === 0
    ) {

        showToast(
            "Invalid request section."
        );

        return;

    }


    /*
     * Fill hidden fields.
     */

    if (equipmentIdInput) {

        equipmentIdInput.value =
            equipmentId;

    }


    if (requestSectionInput) {

        requestSectionInput.value =
            selectedSection;

    }


    /*
     * Load equipment.
     */

    loadEquipment();

}


/* ========================================
   LOAD EQUIPMENT
======================================== */

async function loadEquipment() {

    setLoadingState(true);


    try {

        const response =
            await fetch(
                `${API_BASE_URL}/api/equipment/${encodeURIComponent(equipmentId)}`,
                {
                    method: "GET",
                    headers: {
                        "Accept":
                            "application/json"
                    }
                }
            );


        const data =
            await parseResponse(
                response
            );


        if (
            !response.ok ||
            !data.success ||
            !data.equipment
        ) {

            throw new Error(
                data.error ||
                "Unable to load equipment information."
            );

        }


        equipmentData =
            data.equipment;


        renderEquipmentSummary();

        setupSection();


    } catch (error) {

        console.error(
            "Load equipment error:",
            error
        );


        showToast(
            error.message ||
            "Unable to load equipment information."
        );


    } finally {

        setLoadingState(false);

    }

}


/* ========================================
   RENDER EQUIPMENT
======================================== */

function renderEquipmentSummary() {

    if (equipmentName) {

        equipmentName.textContent =
            equipmentData.equipment_name ||
            "Unnamed Equipment";

    }


    if (equipmentTag) {

        equipmentTag.textContent =
            equipmentData.tag_number ||
            "NO TAG";

    }


    if (equipmentIdInput) {

        equipmentIdInput.value =
            equipmentData.id ||
            equipmentId;

    }


    if (requestSectionInput) {

        requestSectionInput.value =
            selectedSection;

    }

}


/* ========================================
   SECTION SETUP
======================================== */

function setupSection() {

    hideAllSections();


    switch (selectedSection) {

        case "power-location":

        case "powerLocation":

        case "power_location":

            configurePowerLocation();

            break;


        case "site-location":

        case "siteLocation":

        case "site_location":

            configureSiteLocation();

            break;


        case "electrical":

        case "electrical-details":

        case "electricalDetails":

        case "electrical_details":

            configureElectrical();

            break;


        case "additional":

        case "additional-information":

        case "additionalInformation":

        case "additional_information":

            configureAdditional();

            break;


        default:

            showToast(
                "Invalid request section."
            );

    }

}


/* ========================================
   HIDE SECTIONS
======================================== */

function hideAllSections() {

    if (powerLocationFields) {

        powerLocationFields.hidden =
            true;

    }


    if (siteLocationFields) {

        siteLocationFields.hidden =
            true;

    }


    if (electricalFields) {

        electricalFields.hidden =
            true;

    }


    if (additionalFields) {

        additionalFields.hidden =
            true;

    }

}


/* ========================================
   POWER LOCATION
======================================== */

function configurePowerLocation() {

    if (powerLocationFields) {

        powerLocationFields.hidden =
            false;

    }


    setSectionTitle(
        "Power Location",
        "Update feeder, MCC or load center information."
    );


    setInputValue(
        "feeder",
        equipmentData.feeder
    );


    setInputValue(
        "mcc",
        equipmentData.mcc
    );


    setInputValue(
        "load_center",
        equipmentData.load_center
    );

}


/* ========================================
   SITE LOCATION
======================================== */

function configureSiteLocation() {

    if (siteLocationFields) {

        siteLocationFields.hidden =
            false;

    }


    setSectionTitle(
        "Site Location",
        "Update the physical location of this equipment."
    );


    setInputValue(
        "section",
        equipmentData.section
    );


    setInputValue(
        "area",
        equipmentData.area
    );


    setInputValue(
        "building",
        equipmentData.building
    );


    setInputValue(
        "exact_location",
        equipmentData.exact_location
    );


    setInputValue(
        "location_note",
        equipmentData.location_note
    );

}


/* ========================================
   ELECTRICAL
======================================== */

function configureElectrical() {

    if (electricalFields) {

        electricalFields.hidden =
            false;

    }


    setSectionTitle(
        "Electrical Details",
        "Update the electrical specifications of this equipment."
    );


    setInputValue(
        "voltage",
        equipmentData.voltage
    );


    setInputValue(
        "power",
        equipmentData.power
    );


    setInputValue(
        "hp",
        equipmentData.hp
    );


    setInputValue(
        "current",
        equipmentData.current
    );


    setInputValue(
        "ampere",
        equipmentData.ampere
    );


    setInputValue(
        "grease",
        equipmentData.grease
    );


    setInputValue(
        "frequency",
        equipmentData.frequency
    );


    setInputValue(
        "rpm",
        equipmentData.rpm
    );


    setInputValue(
        "phase",
        equipmentData.phase
    );

}


/* ========================================
   ADDITIONAL INFORMATION
======================================== */

function configureAdditional() {

    if (additionalFields) {

        additionalFields.hidden =
            false;

    }


    setSectionTitle(
        "Additional Information",
        "Update notes or maintenance information."
    );


    setInputValue(
        "additional_note",
        equipmentData.additional_note
    );


    setInputValue(
        "last_maintenance",
        equipmentData.last_maintenance
    );

}


/* ========================================
   SECTION TITLE
======================================== */

function setSectionTitle(
    title,
    description
) {

    if (sectionTitle) {

        sectionTitle.textContent =
            title;

    }


    if (sectionDescription) {

        sectionDescription.textContent =
            description;

    }


    const pageTitle =
        document.getElementById(
            "pageTitle"
        );


    const pageDescription =
        document.getElementById(
            "pageDescription"
        );


    if (pageTitle) {

        pageTitle.textContent =
            `Request ${title} Update`;

    }


    if (pageDescription) {

        pageDescription.textContent =
            `Submit corrected ${title.toLowerCase()} information for review by a plant administrator.`;

    }

}


/* ========================================
   SET INPUT VALUE
======================================== */

function setInputValue(
    id,
    value
) {

    const element =
        document.getElementById(id);


    if (!element) {

        return;

    }


    if (
        value === null ||
        value === undefined
    ) {

        element.value =
            "";

        return;

    }


    element.value =
        String(value);

}


/* ========================================
   EVENTS
======================================== */

function setupEvents() {

    /*
     * Back
     */

    backButton?.addEventListener(
        "click",
        function () {

            goToAssetDetails();

        }
    );


    /*
     * Admin
     */

    adminButton?.addEventListener(
        "click",
        function () {

            window.location.href =
                "./admin-login.html";

        }
    );


    /*
     * Cancel
     */

    cancelButton?.addEventListener(
        "click",
        function () {

            goToAssetDetails();

        }
    );


    /*
     * Success close
     */

    successCloseButton?.addEventListener(
        "click",
        function () {

            closeSuccessModal();

            goToAssetDetails();

        }
    );


    /*
     * Form submit
     */

    form?.addEventListener(
        "submit",
        handleSubmit
    );

}


/* ========================================
   SUBMIT
======================================== */

async function handleSubmit(event) {

    event.preventDefault();


    if (!equipmentData) {

        showToast(
            "Equipment information is still loading."
        );

        return;

    }


    if (!equipmentId) {

        showToast(
            "Equipment ID is missing."
        );

        return;

    }


    if (!selectedSection) {

        showToast(
            "Request section is missing."
        );

        return;

    }


    const formData =
        new FormData(form);


    const changes =
        collectChanges(formData);


    if (!changes.length) {

        showToast(
            "Please make at least one change before submitting."
        );

        return;

    }


    /*
     * Backend accepts:
     *
     * equipment_id
     * section
     * changes[]
     *
     * Backend itself calculates old_value.
     */

    const payload = {

        equipment_id:
            Number(equipmentId),

        section:
            selectedSection,

        changes:
            changes

    };


    setSubmitting(true);


    try {

        const response =
            await fetch(
                `${API_BASE_URL}/api/requests/edit`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json",

                        "Accept":
                            "application/json"
                    },

                    body:
                        JSON.stringify(
                            payload
                        )
                }
            );


        const data =
            await parseResponse(
                response
            );


        if (
            !response.ok ||
            !data.success
        ) {

            throw new Error(
                data.error ||
                "Unable to submit change request."
            );

        }


        showSuccessModal(
            data.request_code ||
            data.request?.request_code ||
            "REQ-XXXXXXXX"
        );


    } catch (error) {

        console.error(
            "Submit request error:",
            error
        );


        showToast(
            error.message ||
            "Unable to submit request. Please try again."
        );


    } finally {

        setSubmitting(false);

    }

}


/* ========================================
   COLLECT CHANGES
======================================== */

function collectChanges(formData) {

    const fields =
        getSectionFields(
            selectedSection
        );


    const changes = [];


    fields.forEach(
        function (fieldName) {

            const element =
                document.getElementById(
                    fieldName
                );


            if (!element) {

                return;

            }


            const newValue =
                cleanValue(
                    formData.get(
                        fieldName
                    )
                );


            const oldValue =
                cleanValue(
                    equipmentData[
                        fieldName
                    ]
                );


            if (
                newValue !== oldValue
            ) {

                changes.push({

                    field_name:
                        fieldName,

                    new_value:
                        newValue

                });

            }

        }
    );


    return changes;

}


/* ========================================
   SECTION FIELDS
======================================== */

function getSectionFields(section) {

    switch (section) {

        case "power-location":

        case "powerLocation":

        case "power_location":

            return [
                "feeder",
                "mcc",
                "load_center"
            ];


        case "site-location":

        case "siteLocation":

        case "site_location":

            return [
                "section",
                "area",
                "building",
                "exact_location",
                "location_note"
            ];


        case "electrical":

        case "electrical-details":

        case "electricalDetails":

        case "electrical_details":

            return [
                "voltage",
                "power",
                "hp",
                "current",
                "ampere",
                "grease",
                "frequency",
                "rpm",
                "phase"
            ];


        case "additional":

        case "additional-information":

        case "additionalInformation":

        case "additional_information":

            return [
                "additional_note",
                "last_maintenance"
            ];


        default:

            return [];

    }

}


/* ========================================
   CLEAN VALUE
======================================== */

function cleanValue(value) {

    if (
        value === null ||
        value === undefined
    ) {

        return null;

    }


    const cleaned =
        String(value).trim();


    return cleaned || null;

}


/* ========================================
   LOADING STATE
======================================== */

function setLoadingState(
    loading
) {

    if (!submitButton) {

        return;

    }


    if (loading) {

        submitButton.disabled =
            true;


        if (buttonSpinner) {

            buttonSpinner.hidden =
                false;

        }


        if (buttonText) {

            buttonText.textContent =
                "Loading...";

        }

    } else {

        submitButton.disabled =
            false;


        if (buttonSpinner) {

            buttonSpinner.hidden =
                true;

        }


        if (buttonText) {

            buttonText.textContent =
                "Submit Change Request";

        }

    }

}


/* ========================================
   SUBMITTING STATE
======================================== */

function setSubmitting(
    submitting
) {

    if (submitButton) {

        submitButton.disabled =
            submitting;

    }


    if (buttonSpinner) {

        buttonSpinner.hidden =
            !submitting;

    }


    if (buttonText) {

        buttonText.textContent =
            submitting
                ? "Submitting..."
                : "Submit Change Request";

    }


    if (cancelButton) {

        cancelButton.disabled =
            submitting;

    }

}


/* ========================================
   PARSE RESPONSE
======================================== */

async function parseResponse(
    response
) {

    const text =
        await response.text();


    try {

        return JSON.parse(text);

    } catch {

        return {

            success: false,

            error:
                text ||
                "Unexpected server response."

        };

    }

}


/* ========================================
   SUCCESS MODAL
======================================== */

function showSuccessModal(
    code
) {

    if (!successModal) {

        return;

    }


    if (requestCode) {

        requestCode.textContent =
            code;

    }


    successModal.hidden =
        false;


    document.body.style.overflow =
        "hidden";


    successCloseButton?.focus();

}


/* ========================================
   CLOSE SUCCESS MODAL
======================================== */

function closeSuccessModal() {

    if (successModal) {

        successModal.hidden =
            true;

    }


    document.body.style.overflow =
        "";

}


/* ========================================
   ASSET DETAILS
======================================== */

function goToAssetDetails() {

    if (!equipmentId) {

        goToHome();

        return;

    }


    window.location.href =
        `./asset-details.html?id=${encodeURIComponent(equipmentId)}`;

}


/* ========================================
   HOME
======================================== */

function goToHome() {

    window.location.href =
        "./index.html";

}


/* ========================================
   TOAST
======================================== */

function showToast(
    message
) {

    if (
        !toast ||
        !toastMessage
    ) {

        return;

    }


    clearTimeout(
        toastTimer
    );


    toastMessage.textContent =
        message;


    toast.hidden =
        false;


    requestAnimationFrame(
        function () {

            toast.classList.add(
                "show"
            );

        }
    );


    toastTimer =
        setTimeout(
            function () {

                toast.classList.remove(
                    "show"
                );


                setTimeout(
                    function () {

                        toast.hidden =
                            true;

                    },
                    180
                );

            },
            3000
        );

}