

const API_BASE =
    "https://plant-asset-api.hrafiul729.workers.dev";

const TOKEN_KEY =
    "plant_asset_token";


function getToken() {

    return localStorage.getItem(
        TOKEN_KEY
    );
}


function authHeaders() {

    const token =
        getToken();

    return {
        "Content-Type": "application/json",
        "Authorization":
            `Bearer ${token}`
    };
}


function redirectToLogin() {

    localStorage.removeItem(
        TOKEN_KEY
    );

    window.location.href =
        "admin-login.html";
}


async function apiRequest(
    url,
    options = {}
) {

    const token =
        getToken();

    if (!token) {
        redirectToLogin();
        return null;
    }

    const response =
        await fetch(
            url,
            {
                ...options,
                headers: {
                    ...authHeaders(),
                    ...(options.headers || {})
                }
            }
        );

    if (response.status === 401) {
        redirectToLogin();
        return null;
    }

    let data = {};

    try {
        data =
            await response.json();
    } catch {
        data = {};
    }

    return {
        response,
        data
    };
}


/* =========================================
   ELEMENTS
   ========================================= */

const backBtn =
    document.getElementById(
        "backBtn"
    );

const cancelBtn =
    document.getElementById(
        "cancelBtn"
    );

const form =
    document.getElementById(
        "equipmentForm"
    );

const equipmentId =
    document.getElementById(
        "equipmentId"
    );

const loadingBox =
    document.getElementById(
        "loadingBox"
    );

const errorBox =
    document.getElementById(
        "errorBox"
    );

const successBox =
    document.getElementById(
        "successBox"
    );

const saveBtn =
    document.getElementById(
        "saveBtn"
    );


/* =========================================
   URL ID
   ========================================= */

const params =
    new URLSearchParams(
        window.location.search
    );

const id =
    params.get("id");


/* =========================================
   MESSAGE HELPERS
   ========================================= */

function showError(message) {

    if (!errorBox) {
        alert(message);
        return;
    }

    errorBox.textContent =
        message;

    errorBox.style.display =
        "block";

    if (successBox) {
        successBox.style.display =
            "none";
    }
}


function showSuccess(message) {

    if (!successBox) {
        alert(message);
        return;
    }

    successBox.textContent =
        message;

    successBox.style.display =
        "block";

    if (errorBox) {
        errorBox.style.display =
            "none";
    }
}


function hideMessages() {

    if (errorBox) {
        errorBox.style.display =
            "none";
    }

    if (successBox) {
        successBox.style.display =
            "none";
    }
}


/* =========================================
   BACK TARGET
   Go back to the equipment list if the person came from it,
   otherwise to the dashboard.
   ========================================= */

function backTarget() {

    if (
        /admin-equipment\.html/.test(
            document.referrer
        )
    ) {
        return "admin-equipment.html";
    }

    return "admin.html";
}


/* =========================================
   BACK BUTTON
   ========================================= */

if (backBtn) {

    backBtn.addEventListener(
        "click",
        () => {

            window.location.href = backTarget();

        }
    );
}


if (cancelBtn) {

    cancelBtn.addEventListener(
        "click",
        () => {

            window.location.href = backTarget();

        }
    );
}


/* =========================================
   SET FORM VALUE
   ========================================= */

function setValue(
    name,
    value
) {

    const field =
        form?.elements[name];

    if (!field) {
        return;
    }

    field.value =
        value ?? "";
}


/* =========================================
   LOAD EQUIPMENT
   ========================================= */

async function loadEquipment() {

    if (!id) {

        if (loadingBox) {
            loadingBox.style.display =
                "none";
        }

        showError(
            "Equipment ID is missing."
        );

        return;
    }

    if (loadingBox) {
        loadingBox.style.display =
            "block";
    }

    if (form) {
        form.style.display =
            "none";
    }

    hideMessages();

    const result =
        await apiRequest(
            `${API_BASE}/api/equipment/${encodeURIComponent(id)}`
        );

    if (!result) {
        return;
    }

    const {
        response,
        data
    } = result;

    if (!response.ok || !data.success) {

        if (loadingBox) {
            loadingBox.style.display =
                "none";
        }

        showError(
            data.message ||
            "Equipment information could not be loaded."
        );

        return;
    }

    const equipment =
        data.equipment ||
        data.result ||
        data.data;

    if (!equipment) {

        if (loadingBox) {
            loadingBox.style.display =
                "none";
        }

        showError(
            "Equipment data was not found."
        );

        return;
    }

    populateForm(
        equipment
    );

    if (loadingBox) {
        loadingBox.style.display =
            "none";
    }

    if (form) {
        form.style.display =
            "block";
    }
}


/* =========================================
   POPULATE FORM
   ========================================= */

function populateForm(
    equipment
) {

    if (equipmentId) {
        equipmentId.value =
            equipment.id ?? id;
    }

    setValue(
        "tag_number",
        equipment.tag_number
    );

    setValue(
        "equipment_name",
        equipment.equipment_name
    );

    setValue(
        "equipment_type",
        equipment.equipment_type
    );

    setValue(
        "status",
        equipment.status
    );

    setValue(
        "feeder",
        equipment.feeder
    );

    setValue(
        "mcc",
        equipment.mcc
    );

    setValue(
        "load_center",
        equipment.load_center
    );

    setValue(
        "section",
        equipment.section
    );

    setValue(
        "area",
        equipment.area
    );

    setValue(
        "building",
        equipment.building
    );

    setValue(
        "exact_location",
        equipment.exact_location
    );

    setValue(
        "location_note",
        equipment.location_note
    );

    setValue(
        "voltage",
        equipment.voltage
    );

    setValue(
        "power",
        equipment.power
    );

    setValue(
        "hp",
        equipment.hp
    );

    setValue(
        "current",
        equipment.current
    );

    setValue(
        "ampere",
        equipment.ampere
    );

    setValue(
        "grease",
        equipment.grease
    );

    setValue(
        "frequency",
        equipment.frequency
    );

    setValue(
        "rpm",
        equipment.rpm
    );

    setValue(
        "phase",
        equipment.phase
    );

    setValue(
        "additional_note",
        equipment.additional_note
    );

    setValue(
        "last_maintenance",
        equipment.last_maintenance
    );
}


/* =========================================
   FORM SUBMIT
   ========================================= */

if (form) {

    form.addEventListener(
        "submit",
        async (event) => {

            event.preventDefault();

            hideMessages();

            if (!id) {

                showError(
                    "Equipment ID is missing."
                );

                return;
            }

            const formData =
                new FormData(form);

            const payload = {};

            for (
                const [
                    key,
                    value
                ]
                of formData.entries()
            ) {

                if (
                    key === "equipmentId"
                ) {
                    continue;
                }

                payload[key] =
                    String(value).trim();
            }


            if (
                !payload.tag_number
            ) {

                showError(
                    "Tag number is required."
                );

                return;
            }


            if (
                !payload.equipment_name
            ) {

                showError(
                    "Equipment name is required."
                );

                return;
            }


            if (saveBtn) {

                saveBtn.disabled =
                    true;

                saveBtn.textContent =
                    "Saving...";
            }


            try {

                const result =
                    await apiRequest(
                        `${API_BASE}/api/admin/equipment/${encodeURIComponent(id)}`,
                        {
                            method: "PUT",
                            body:
                                JSON.stringify(
                                    payload
                                )
                        }
                    );


                if (!result) {
                    return;
                }


                const {
                    response,
                    data
                } = result;


                if (
                    !response.ok ||
                    !data.success
                ) {

                    showError(
                        data.message ||
                        "Equipment could not be updated."
                    );

                    return;
                }


                showSuccess(
                    data.message ||
                    "Equipment updated successfully."
                );


                setTimeout(
                    () => {

                        window.location.href =
                            "admin-equipment.html";

                    },
                    1000
                );


            } catch (error) {

                console.error(
                    "Update error:",
                    error
                );

                showError(
                    "Network error. Please try again."
                );

            } finally {

                if (saveBtn) {

                    saveBtn.disabled =
                        false;

                    saveBtn.textContent =
                        "Save Changes";

                }

            }

        }
    );
}


/* =========================================
   START
   ========================================= */

loadEquipment();