

/* =========================================
   ADMIN NEW ADMIN
   ========================================= */

const API_BASE_URL =
    "https://plant-asset-api.hrafiul729.workers.dev";


/* =========================================
   FRONTEND KEY CODE
   ========================================= */

const ADMIN_KEY_CODE = "PAH-ADMIN-2026";


/* =========================================
   DOM
   ========================================= */

const newAdminForm =
    document.getElementById("newAdminForm");

const usernameInput =
    document.getElementById("username");

const passwordInput =
    document.getElementById("password");

const confirmPasswordInput =
    document.getElementById("confirmPassword");

const keyCodeInput =
    document.getElementById("keyCode");

const createAdminButton =
    document.getElementById("createAdminButton");

const cancelButton =
    document.getElementById("cancelButton");

const dashboardButton =
    document.getElementById("dashboardButton");

const breadcrumbDashboard =
    document.getElementById("breadcrumbDashboard");

const logoutButton =
    document.getElementById("logoutButton");

const passwordToggle =
    document.getElementById("passwordToggle");

const confirmPasswordToggle =
    document.getElementById(
        "confirmPasswordToggle"
    );

const successModal =
    document.getElementById("successModal");

const successMessage =
    document.getElementById("successMessage");

const successCloseButton =
    document.getElementById(
        "successCloseButton"
    );

const toast =
    document.getElementById("toast");

const toastMessage =
    document.getElementById("toastMessage");

const buttonSpinner =
    document.getElementById("buttonSpinner");


/* =========================================
   ERRORS
   ========================================= */

const usernameError =
    document.getElementById("usernameError");

const passwordError =
    document.getElementById("passwordError");

const confirmPasswordError =
    document.getElementById(
        "confirmPasswordError"
    );

const keyCodeError =
    document.getElementById("keyCodeError");


/* =========================================
   TOKEN
   ========================================= */

function getAdminToken() {

    return localStorage.getItem(
        "plant_asset_token"
    );
}


/* =========================================
   AUTH HEADERS
   ========================================= */

function getAuthHeaders() {

    const token =
        getAdminToken();

    const headers = {
        "Content-Type": "application/json"
    };

    if (token) {

        headers.Authorization =
            `Bearer ${token}`;
    }

    return headers;
}


/* =========================================
   ADMIN FETCH
   ========================================= */

async function adminFetch(
    url,
    options = {}
) {

    const finalOptions = {
        ...options,
        headers: {
            ...getAuthHeaders(),
            ...(options.headers || {})
        }
    };

    return fetch(
        url,
        finalOptions
    );
}


/* =========================================
   PAGE LOAD
   ========================================= */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        setupEvents();

        checkAdminSession();

    }
);


/* =========================================
   EVENTS
   ========================================= */

function setupEvents() {

    if (newAdminForm) {

        newAdminForm.onsubmit =
            handleCreateAdmin;
    }


    if (cancelButton) {

        cancelButton.onclick =
            goToDashboard;
    }


    if (dashboardButton) {

        dashboardButton.onclick =
            goToDashboard;
    }


    if (breadcrumbDashboard) {

        breadcrumbDashboard.onclick =
            goToDashboard;
    }


    if (logoutButton) {

        logoutButton.onclick =
            handleLogout;
    }


    if (passwordToggle) {

        passwordToggle.onclick =
            function () {

                togglePassword(
                    passwordInput,
                    passwordToggle
                );

            };
    }


    if (confirmPasswordToggle) {

        confirmPasswordToggle.onclick =
            function () {

                togglePassword(
                    confirmPasswordInput,
                    confirmPasswordToggle
                );

            };
    }


    if (successCloseButton) {

        successCloseButton.onclick =
            closeSuccessModal;
    }


    if (usernameInput) {

        usernameInput.addEventListener(
            "input",
            function () {

                clearFieldError(
                    usernameInput,
                    usernameError
                );

            }
        );
    }


    if (passwordInput) {

        passwordInput.addEventListener(
            "input",
            function () {

                clearFieldError(
                    passwordInput,
                    passwordError
                );

            }
        );
    }


    if (confirmPasswordInput) {

        confirmPasswordInput.addEventListener(
            "input",
            function () {

                clearFieldError(
                    confirmPasswordInput,
                    confirmPasswordError
                );

            }
        );
    }


    if (keyCodeInput) {

        keyCodeInput.addEventListener(
            "input",
            function () {

                clearFieldError(
                    keyCodeInput,
                    keyCodeError
                );

            }
        );
    }

}


/* =========================================
   CHECK ADMIN SESSION
   ========================================= */

async function checkAdminSession() {

    const token =
        getAdminToken();

    if (!token) {

        goToLogin();

        return;
    }


    try {

        const response =
            await adminFetch(
                `${API_BASE_URL}/api/auth/me`,
                {
                    method: "GET"
                }
            );


        if (!response.ok) {

            localStorage.removeItem(
                "plant_asset_token"
            );

            goToLogin();

            return;
        }


        const data =
            await response.json();


        if (
            !data ||
            data.success !== true
        ) {

            localStorage.removeItem(
                "plant_asset_token"
            );

            goToLogin();

        }

    }
    catch (error) {

        console.error(
            "Session check failed:",
            error
        );

        showToast(
            "Unable to verify admin session."
        );

    }

}


/* =========================================
   CREATE ADMIN
   ========================================= */

async function handleCreateAdmin(
    event
) {

    event.preventDefault();


    clearAllErrors();


    const username =
        usernameInput.value.trim();

    const password =
        passwordInput.value;

    const confirmPassword =
        confirmPasswordInput.value;

    const keyCode =
        keyCodeInput.value.trim();


    /* -------------------------------------
       FRONTEND VALIDATION
       ------------------------------------- */

    let valid = true;


    if (!username) {

        showFieldError(
            usernameInput,
            usernameError,
            "Username is required."
        );

        valid = false;

    }


    if (!password) {

        showFieldError(
            passwordInput,
            passwordError,
            "Password is required."
        );

        valid = false;

    }


    if (
        password &&
        password.length < 6
    ) {

        showFieldError(
            passwordInput,
            passwordError,
            "Password must be at least 6 characters."
        );

        valid = false;

    }


    if (!confirmPassword) {

        showFieldError(
            confirmPasswordInput,
            confirmPasswordError,
            "Please confirm the password."
        );

        valid = false;

    }
    else if (
        password !== confirmPassword
    ) {

        showFieldError(
            confirmPasswordInput,
            confirmPasswordError,
            "Passwords do not match."
        );

        valid = false;

    }


    if (!keyCode) {

        showFieldError(
            keyCodeInput,
            keyCodeError,
            "Admin key code is required."
        );

        valid = false;

    }
    else if (
        keyCode !== ADMIN_KEY_CODE
    ) {

        showFieldError(
            keyCodeInput,
            keyCodeError,
            "Invalid admin key code."
        );

        keyCodeInput.focus();

        valid = false;

    }


    if (!valid) {

        return;
    }


    /* -------------------------------------
       SESSION CHECK
       ------------------------------------- */

    if (!getAdminToken()) {

        showToast(
            "Admin session expired. Please login again."
        );

        goToLogin();

        return;
    }


    /* -------------------------------------
       START LOADING
       ------------------------------------- */

    setButtonLoading(true);


    try {

        /*
         * Backend:
         *
         * POST /api/admin/admins
         *
         * Key code is NOT sent.
         */

        const response =
            await adminFetch(
                `${API_BASE_URL}/api/admin/admins`,
                {
                    method: "POST",

                    body: JSON.stringify({
                        username: username,
                        password: password
                    })
                }
            );


        let data = null;

        try {

            data =
                await response.json();

        }
        catch (jsonError) {

            data = null;

        }


        if (!response.ok) {

            const message =
                data &&
                (
                    data.message ||
                    data.error
                )
                    ? (
                        data.message ||
                        data.error
                    )
                    : "Unable to create admin.";

            showToast(message);

            return;
        }


        if (
            !data ||
            data.success !== true
        ) {

            showToast(
                data &&
                (
                    data.message ||
                    data.error
                )
                    ? (
                        data.message ||
                        data.error
                    )
                    : "Unable to create admin."
            );

            return;
        }


        /* ---------------------------------
           SUCCESS
           --------------------------------- */

        successMessage.textContent =
            data.message ||
            "The new administrator account has been created successfully.";

        successModal.hidden = false;

        newAdminForm.reset();

    }
    catch (error) {

        console.error(
            "Create admin error:",
            error
        );

        showToast(
            "Unable to connect to the server."
        );

    }
    finally {

        setButtonLoading(false);

    }

}


/* =========================================
   PASSWORD TOGGLE
   ========================================= */

function togglePassword(
    input,
    button
) {

    if (!input || !button) {

        return;
    }


    if (
        input.type === "password"
    ) {

        input.type = "text";

        button.textContent = "Hide";

        button.setAttribute(
            "aria-label",
            "Hide password"
        );

    }
    else {

        input.type = "password";

        button.textContent = "Show";

        button.setAttribute(
            "aria-label",
            "Show password"
        );

    }

}


/* =========================================
   FIELD ERROR
   ========================================= */

function showFieldError(
    input,
    errorElement,
    message
) {

    if (input) {

        input.classList.add(
            "input-error"
        );
    }


    if (errorElement) {

        errorElement.textContent =
            message;
    }

}


/* =========================================
   CLEAR FIELD ERROR
   ========================================= */

function clearFieldError(
    input,
    errorElement
) {

    if (input) {

        input.classList.remove(
            "input-error"
        );
    }


    if (errorElement) {

        errorElement.textContent = "";
    }

}


/* =========================================
   CLEAR ALL ERRORS
   ========================================= */

function clearAllErrors() {

    clearFieldError(
        usernameInput,
        usernameError
    );

    clearFieldError(
        passwordInput,
        passwordError
    );

    clearFieldError(
        confirmPasswordInput,
        confirmPasswordError
    );

    clearFieldError(
        keyCodeInput,
        keyCodeError
    );

}


/* =========================================
   BUTTON LOADING
   ========================================= */

function setButtonLoading(
    loading
) {

    if (!createAdminButton) {

        return;
    }


    if (loading) {

        createAdminButton.disabled =
            true;

        createAdminButton.classList.add(
            "loading"
        );

    }
    else {

        createAdminButton.disabled =
            false;

        createAdminButton.classList.remove(
            "loading"
        );

    }

}


/* =========================================
   SUCCESS MODAL
   ========================================= */

function closeSuccessModal() {

    if (successModal) {

        successModal.hidden = true;

    }

}


/* =========================================
   LOGOUT
   ========================================= */

async function handleLogout() {

    try {

        await adminFetch(
            `${API_BASE_URL}/api/auth/logout`,
            {
                method: "POST"
            }
        );

    }
    catch (error) {

        console.error(
            "Logout error:",
            error
        );

    }
    finally {

        localStorage.removeItem(
            "plant_asset_token"
        );

        goToLogin();

    }

}


/* =========================================
   NAVIGATION
   ========================================= */

function goToDashboard() {

    window.location.href =
        "./admin.html";

}


function goToLogin() {

    window.location.href =
        "./admin-login.html";

}


/* =========================================
   TOAST
   ========================================= */

let toastTimer = null;


function showToast(message) {

    if (
        !toast ||
        !toastMessage
    ) {

        return;
    }


    toastMessage.textContent =
        message;


    toast.classList.add(
        "show"
    );


    if (toastTimer) {

        clearTimeout(
            toastTimer
        );

    }


    toastTimer =
        setTimeout(
            function () {

                toast.classList.remove(
                    "show"
                );

            },
            3500
        );

}