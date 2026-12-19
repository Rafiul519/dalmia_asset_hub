/* =========================================
   ADMIN LIST - DIAGNOSTIC VERSION
   ========================================= */

const API_URL =
    "https://plant-asset-api.hrafiul729.workers.dev/api/admin/admins";


/* =========================================
   ELEMENTS
   ========================================= */

const adminCount =
    document.getElementById("adminCount");

const adminTableBody =
    document.getElementById("adminTableBody");

const loadingState =
    document.getElementById("loadingState");

const errorState =
    document.getElementById("errorState");

const errorMessage =
    document.getElementById("errorMessage");

const emptyState =
    document.getElementById("emptyState");

const tableWrapper =
    document.getElementById("tableWrapper");

const refreshButton =
    document.getElementById("refreshButton");

const retryButton =
    document.getElementById("retryButton");

const backButton =
    document.getElementById("backButton");

const logoutButton =
    document.getElementById("logoutButton");


/* =========================================
   STATE HELPERS
   ========================================= */

function showLoading() {

    if (loadingState) {
        loadingState.hidden = false;
    }

    if (errorState) {
        errorState.hidden = true;
    }

    if (emptyState) {
        emptyState.hidden = true;
    }

    if (tableWrapper) {
        tableWrapper.hidden = true;
    }

}


function showError(message) {

    if (loadingState) {
        loadingState.hidden = true;
    }

    if (errorState) {
        errorState.hidden = false;
    }

    if (emptyState) {
        emptyState.hidden = true;
    }

    if (tableWrapper) {
        tableWrapper.hidden = true;
    }

    if (errorMessage) {
        errorMessage.textContent = message;
    }

}


function showEmpty() {

    if (loadingState) {
        loadingState.hidden = true;
    }

    if (errorState) {
        errorState.hidden = true;
    }

    if (emptyState) {
        emptyState.hidden = false;
    }

    if (tableWrapper) {
        tableWrapper.hidden = true;
    }

}


function showTable() {

    if (loadingState) {
        loadingState.hidden = true;
    }

    if (errorState) {
        errorState.hidden = true;
    }

    if (emptyState) {
        emptyState.hidden = true;
    }

    if (tableWrapper) {
        tableWrapper.hidden = false;
    }

}


/* =========================================
   DIAGNOSTIC ERROR
   ========================================= */

function diagnosticError(
    title,
    details
) {

    const message =
        `${title}\n\n${details}`;

    console.error(
        "================================="
    );

    console.error(
        "ADMIN LIST DIAGNOSTIC ERROR"
    );

    console.error(
        message
    );

    console.error(
        "================================="
    );

    showError(message);

}


/* =========================================
   LOAD ADMIN LIST
   ========================================= */

async function loadAdminList() {

    showLoading();

    console.clear();

    console.log(
        "================================="
    );

    console.log(
        "ADMIN LIST DIAGNOSTIC START"
    );

    console.log(
        "================================="
    );


    /* -------------------------------------
       STEP 1 - CHECK TOKEN
       ------------------------------------- */

    const token =
        localStorage.getItem(
            "plant_asset_token"
        );


    console.log(
        "STEP 1 - Token:"
    );


    if (!token) {

        console.error(
            "TOKEN NOT FOUND"
        );

        diagnosticError(
            "ADMIN TOKEN NOT FOUND",
            "No 'plant_asset_token' exists in localStorage.\n\nPlease login again."
        );

        return;

    }


    console.log(
        "Token found."
    );

    console.log(
        "Token length:",
        token.length
    );


    /* -------------------------------------
       STEP 2 - API URL
       ------------------------------------- */

    console.log(
        "STEP 2 - API URL:"
    );

    console.log(
        API_URL
    );


    /* -------------------------------------
       STEP 3 - FETCH
       ------------------------------------- */

    let response;


    try {

        console.log(
            "STEP 3 - Sending request..."
        );


        response =
            await fetch(
                API_URL,
                {
                    method: "GET",
                    headers: {
                        "Authorization":
                            `Bearer ${token}`,
                        "Content-Type":
                            "application/json"
                    }
                }
            );


        console.log(
            "FETCH COMPLETED"
        );

        console.log(
            "HTTP STATUS:",
            response.status
        );

        console.log(
            "HTTP STATUS TEXT:",
            response.statusText
        );


    } catch (fetchError) {

        console.error(
            "FETCH FAILED:",
            fetchError
        );


        diagnosticError(
            "API REQUEST FAILED",
            `The browser could not complete the request.

Error:
${fetchError.message}

Possible causes:
- CORS
- Network connection
- Wrong API URL
- Cloudflare Worker unavailable
- Browser/WebView blocking request`
        );

        return;

    }


    /* -------------------------------------
       STEP 4 - RESPONSE HEADERS
       ------------------------------------- */

    console.log(
        "STEP 4 - Response Headers:"
    );


    const contentType =
        response.headers.get(
            "content-type"
        );


    console.log(
        "Content-Type:",
        contentType
    );


    /* -------------------------------------
       STEP 5 - READ RESPONSE
       ------------------------------------- */

    let responseText;


    try {

        responseText =
            await response.text();


        console.log(
            "STEP 5 - Raw Response:"
        );

        console.log(
            responseText
        );


    } catch (readError) {

        diagnosticError(
            "RESPONSE READ FAILED",
            readError.message
        );

        return;

    }


    /* -------------------------------------
       STEP 6 - STATUS CHECK
       ------------------------------------- */

    if (response.status === 403) {
        showError("Only Rafiul can change or edit this.");
        return;
    }

    if (
        response.status === 401 ||
        response.status === 403
    ) {

        diagnosticError(
            "AUTHENTICATION FAILED",
            `HTTP Status: ${response.status}

Server Response:
${responseText}

The token exists, but the API rejected it.`
        );

        return;

    }


    if (!response.ok) {

        diagnosticError(
            "API RETURNED ERROR",
            `HTTP Status: ${response.status}

Status Text:
${response.statusText}

Server Response:
${responseText}`
        );

        return;

    }


    /* -------------------------------------
       STEP 7 - JSON PARSE
       ------------------------------------- */

    let data;


    try {

        data =
            JSON.parse(
                responseText
            );


        console.log(
            "STEP 7 - Parsed JSON:"
        );

        console.log(
            data
        );


    } catch (jsonError) {

        diagnosticError(
            "INVALID JSON RESPONSE",
            `The API returned HTTP 200 but the response is not valid JSON.

Raw Response:
${responseText}

JSON Error:
${jsonError.message}`
        );

        return;

    }


    /* -------------------------------------
       STEP 8 - SUCCESS CHECK
       ------------------------------------- */

    if (!data.success) {

        diagnosticError(
            "API SUCCESS = FALSE",
            `Server Response:

${JSON.stringify(
    data,
    null,
    2
)}`
        );

        return;

    }


    /* -------------------------------------
       STEP 9 - ADMIN ARRAY
       ------------------------------------- */

    console.log(
        "STEP 9 - Admin Data:"
    );

    console.log(
        data.admins
    );


    if (
        !Array.isArray(
            data.admins
        )
    ) {

        diagnosticError(
            "ADMIN DATA FORMAT ERROR",
            `Expected 'admins' to be an array.

Received:
${JSON.stringify(
    data,
    null,
    2
)}`
        );

        return;

    }


    const admins =
        data.admins;


    /* -------------------------------------
       STEP 10 - COUNT
       ------------------------------------- */

    console.log(
        "STEP 10 - Admin Count:",
        admins.length
    );


    if (adminCount) {

        adminCount.textContent =
            admins.length;

    }


    /* -------------------------------------
       STEP 11 - EMPTY
       ------------------------------------- */

    if (
        admins.length === 0
    ) {

        console.warn(
            "ADMIN ARRAY IS EMPTY"
        );

        showEmpty();

        return;

    }


    /* -------------------------------------
       STEP 12 - TABLE
       ------------------------------------- */

    if (!adminTableBody) {

        diagnosticError(
            "TABLE ELEMENT NOT FOUND",
            "Element with id='adminTableBody' does not exist in admin-admins.html."
        );

        return;

    }


    adminTableBody.innerHTML =
        "";


    admins.forEach(
        (admin, index) => {

            const row =
                document.createElement(
                    "tr"
                );


            row.innerHTML = `
                <td>
                    ${index + 1}
                </td>

                <td>
                    ${admin.username || "-"}
                </td>

                <td>
                    ${admin.created_at || "-"}
                </td>

                <td>
                    ${admin.last_login_at || "Never"}
                </td>

                <td>
                    ${admin.role === "super_admin" ? "Super Admin" : "Admin"}
                </td>

                <td>
                    <span class="admin-status">
                        Active
                    </span>
                </td>

                <td>
                    <button
                        type="button"
                        class="delete-admin-button"
                        data-id="${admin.id}"
                        data-name="${String(admin.username || "").replace(/"/g, "&quot;")}"
                    >
                        Delete
                    </button>
                </td>
            `;


            adminTableBody.appendChild(
                row
            );

        }
    );


    /* -------------------------------------
       SUCCESS
       ------------------------------------- */

    console.log(
        "================================="
    );

    console.log(
        "ADMIN LIST LOADED SUCCESSFULLY"
    );

    console.log(
        "================================="
    );


    showTable();

}


/* =========================================
   RETRY
   ========================================= */

if (retryButton) {

    retryButton.addEventListener(
        "click",
        () => {

            loadAdminList();

        }
    );

}


/* =========================================
   REFRESH
   ========================================= */

if (refreshButton) {

    refreshButton.addEventListener(
        "click",
        () => {

            loadAdminList();

        }
    );

}


/* =========================================
   BACK
   ========================================= */

if (backButton) {

    backButton.addEventListener(
        "click",
        () => {

            window.location.href =
                "./admin.html";

        }
    );

}


/* =========================================
   LOGOUT
   ========================================= */

if (logoutButton) {

    logoutButton.addEventListener(
        "click",
        () => {

            localStorage.removeItem(
                "plant_asset_token"
            );

            window.location.href =
                "./admin-login.html";

        }
    );

}


/* =========================================
   INITIAL LOAD
   ========================================= */

document.addEventListener(
    "DOMContentLoaded",
    () => {

        loadAdminList();

    }
);

/* =========================================
   DELETE ADMIN (Super Admin only - API checks too)
   ========================================= */

if (adminTableBody) {

    adminTableBody.addEventListener(
        "click",
        async (event) => {

            const button =
                event.target.closest(
                    ".delete-admin-button"
                );

            if (!button) {
                return;
            }

            if (localStorage.getItem("plant_asset_role") === "admin") {
                window.alert("Only Rafiul can change or edit this.");
                return;
            }

            const name = button.dataset.name;

            if (
                !window.confirm(
                    `Delete admin "${name}"? This cannot be undone.`
                )
            ) {
                return;
            }

            button.disabled = true;

            try {

                const response =
                    await fetch(
                        `${API_URL}/${button.dataset.id}`,
                        {
                            method: "DELETE",
                            headers: {
                                Authorization:
                                    `Bearer ${localStorage.getItem("plant_asset_token")}`
                            },
                            credentials: "include"
                        }
                    );

                const data =
                    await response.json().catch(() => ({}));

                if (!response.ok || !data.success) {
                    throw new Error(
                        data.error || "Could not delete admin."
                    );
                }

                window.alert("Admin deleted.");

                loadAdminList();

            } catch (error) {

                window.alert(error.message);

                button.disabled = false;

            }

        }
    );

}
