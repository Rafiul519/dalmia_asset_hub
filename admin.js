const API_BASE_URL =
    "https://plant-asset-api.hrafiul729.workers.dev";


const adminUsername =
    document.getElementById("adminUsername");

const welcomeName =
    document.getElementById("welcomeName");

const pendingBadge =
    document.getElementById("pendingBadge");


const logoutButton =
    document.getElementById("logoutButton");

const homeButton =
    document.getElementById("homeButton");

const loadingOverlay =
    document.getElementById("loadingOverlay");

const toast =
    document.getElementById("toast");

const toastMessage =
    document.getElementById("toastMessage");

const actionCards =
    document.querySelectorAll(
        "[data-action]"
    );


let toastTimer = null;


/* ========================================
   INITIALIZE
======================================== */

document.addEventListener(
    "DOMContentLoaded",
    () => {

        setupEvents();

        checkAdminSession();

    }
);


/* ========================================
   EVENTS
======================================== */

function setupEvents() {


    logoutButton?.addEventListener(
        "click",
        handleLogout
    );


    homeButton?.addEventListener(
        "click",
        () => {

            window.location.href =
                "./index.html";

        }
    );


    actionCards.forEach(
        (card) => {

            card.addEventListener(
                "click",
                () => {

                    handleAction(
                        card.dataset.action
                    );

                }
            );

        }
    );

}


/* ========================================
   GET ADMIN TOKEN
======================================== */

function getAdminToken() {

    return localStorage.getItem(
        "plant_asset_token"
    );

}


/* ========================================
   AUTH HEADERS
======================================== */

function getAuthHeaders(
    extraHeaders = {}
) {

    const token =
        getAdminToken();


    const headers = {
        ...extraHeaders
    };


    if (token) {

        headers.Authorization =
            `Bearer ${token}`;

    }


    return headers;

}


/* ========================================
   ADMIN API FETCH
======================================== */

async function adminFetch(
    url,
    options = {}
) {

    const headers =
        getAuthHeaders(
            options.headers || {}
        );


    const response =
        await fetch(
            url,
            {
                ...options,
                headers: headers
            }
        );


    return response;

}


/* ========================================
   CHECK ADMIN SESSION
======================================== */

async function checkAdminSession() {

    setLoading(true);


    try {

        const token =
            getAdminToken();


        if (!token) {

            window.location.href =
                "./admin-login.html";

            return;

        }


        const response =
            await adminFetch(
                `${API_BASE_URL}/api/auth/me`,
                {
                    method: "GET"
                }
            );


        const data =
            await parseResponse(
                response
            );


        if (
            !response.ok ||
            !data.success ||
            !data.admin
        ) {

            localStorage.removeItem(
                "plant_asset_token"
            );


            window.location.href =
                "./admin-login.html";

            return;

        }


        // Role: normal admins do not see Super-Admin-only cards (the API checks too)
        try {
            localStorage.setItem(
                "plant_asset_role",
                data.admin.role || "admin"
            );
        } catch (e) { /* ignore */ }


        if (adminUsername) {

            adminUsername.textContent =
                data.admin.username ||
                "Admin";

        }


        if (welcomeName) {

            welcomeName.textContent =
                data.admin.username ||
                "Admin";

        }


        loadPendingCount();

    } catch (error) {

        console.error(error);


        localStorage.removeItem(
            "plant_asset_token"
        );


        window.location.href =
            "./admin-login.html";

    } finally {

        setLoading(false);

    }

}


/* ========================================
   ADMIN ACTIONS
======================================== */

function handleAction(action) {

    // Create Admin is visible to everyone, but a normal admin
    // only gets a message (the API blocks it as well).
    if (action === "new-admin") {

        let role = null;

        try {
            role = localStorage.getItem("plant_asset_role");
        } catch (e) { /* ignore */ }

        if (role === "admin") {
            showToast("Only Rafiul can change or edit this.");
            return;
        }

    }


    switch (action) {


        case "all-equipment":

            window.location.href =
                "./admin-equipment.html";

            break;


        case "add-equipment":

            window.location.href =
                "./admin-add-equipment.html";

            break;


        case "edit-equipment":

            window.location.href =
                "./admin-equipment.html";

            break;


        case "delete-equipment":

            window.location.href =
                "./admin-delete-equipment.html";

            break;


        case "requests":

            window.location.href =
                "./admin-requests.html";

            break;


        case "new-admin":

            window.location.href =
                "./admin-new-admin.html";

            break;
        
        case "safety":

            window.location.href =
                "./admin-safety.html";

            break;


        case "history":

            window.location.href =
                "./admin-history.html";

            break;


        case "admin-list":

    window.location.href =
        "./admin-admins.html";

    break;


        case "change-password":

            window.location.href =
                "./admin-change-password.html";

            break;


        default:

            showToast(
                "This section is not available yet."
            );

            break;
        

    }

}


/* ========================================
   PENDING REQUESTS COUNT
======================================== */

async function loadPendingCount() {

    if (!pendingBadge) {
        return;
    }

    try {

        const response =
            await adminFetch(
                `${API_BASE_URL}/api/admin/requests?status=PENDING`,
                {
                    method: "GET"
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
            return;
        }

        const count =
            Array.isArray(data.requests)
                ? data.requests.length
                : Number(data.count) || 0;

        if (count > 0) {

            pendingBadge.textContent =
                `${count} pending`;

            pendingBadge.hidden = false;

        }

    } catch (error) {

        // The badge is optional; ignore errors.
        console.error(error);
    }
}


/* ========================================
   LOGOUT
======================================== */

async function handleLogout() {


    if (logoutButton) {

        logoutButton.disabled =
            true;

    }


    try {

        const response =
            await adminFetch(
                `${API_BASE_URL}/api/auth/logout`,
                {
                    method: "POST"
                }
            );


        const data =
            await parseResponse(
                response
            );


        localStorage.removeItem(
            "plant_asset_token"
        );


        if (
            !response.ok ||
            !data.success
        ) {

            throw new Error(
                data.error ||
                "Unable to logout."
            );

        }


        window.location.href =
            "./admin-login.html";


    } catch (error) {

        console.error(error);


        localStorage.removeItem(
            "plant_asset_token"
        );


        showToast(
            error.message ||
            "Unable to logout."
        );


        if (logoutButton) {

            logoutButton.disabled =
                false;

        }

    }

}


/* ========================================
   LOADING
======================================== */

function setLoading(isLoading) {


    if (!loadingOverlay) {

        return;

    }


    loadingOverlay.hidden =
        !isLoading;


    loadingOverlay.setAttribute(
        "aria-hidden",
        String(!isLoading)
    );

}


/* ========================================
   RESPONSE PARSER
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
   TOAST
======================================== */

function showToast(message) {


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


    toast.hidden = false;


    requestAnimationFrame(
        () => {

            toast.classList.add(
                "show"
            );

        }
    );


    toastTimer =
        setTimeout(
            () => {

                toast.classList.remove(
                    "show"
                );


                setTimeout(
                    () => {

                        toast.hidden =
                            true;

                    },
                    180
                );


            },
            2800
        );

} 