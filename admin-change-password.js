

/* =========================================
   CHANGE PASSWORD
   ========================================= */

const API_URL =
    "https://plant-asset-api.hrafiul729.workers.dev/api/admin/password";


/* =========================================
   ELEMENTS
   ========================================= */

const passwordForm =
    document.getElementById("passwordForm");

const currentPassword =
    document.getElementById("currentPassword");

const newPassword =
    document.getElementById("newPassword");

const confirmPassword =
    document.getElementById("confirmPassword");

const changePasswordButton =
    document.getElementById("changePasswordButton");

const cancelButton =
    document.getElementById("cancelButton");

const backButton =
    document.getElementById("backButton");

const logoutButton =
    document.getElementById("logoutButton");

const errorMessage =
    document.getElementById("errorMessage");

const successMessage =
    document.getElementById("successMessage");

const passwordMatch =
    document.getElementById("passwordMatch");


/* =========================================
   TOKEN
   ========================================= */

function getToken() {

    return localStorage.getItem(
        "plant_asset_token"
    );

}


/* =========================================
   MESSAGE HELPERS
   ========================================= */

function hideMessages() {

    if (errorMessage) {
        errorMessage.hidden = true;
        errorMessage.textContent = "";
    }

    if (successMessage) {
        successMessage.hidden = true;
        successMessage.textContent = "";
    }

}


function showError(message) {

    if (!errorMessage) {
        return;
    }

    errorMessage.textContent =
        message;

    errorMessage.hidden = false;

    if (successMessage) {
        successMessage.hidden = true;
    }

}


function showSuccess(message) {

    if (!successMessage) {
        return;
    }

    successMessage.textContent =
        message;

    successMessage.hidden = false;

    if (errorMessage) {
        errorMessage.hidden = true;
    }

}


/* =========================================
   PASSWORD MATCH
   ========================================= */

function checkPasswordMatch() {

    if (!passwordMatch) {
        return true;
    }

    if (!confirmPassword.value) {

        passwordMatch.hidden = true;

        return true;

    }

    if (
        newPassword.value !==
        confirmPassword.value
    ) {

        passwordMatch.textContent =
            "Passwords do not match.";

        passwordMatch.classList.add(
            "message-error"
        );

        passwordMatch.classList.remove(
            "message-success"
        );

        passwordMatch.hidden = false;

        return false;

    }


    passwordMatch.textContent =
        "Passwords match.";

    passwordMatch.classList.remove(
        "message-error"
    );

    passwordMatch.classList.add(
        "message-success"
    );

    passwordMatch.hidden = false;

    return true;

}


/* =========================================
   PASSWORD VISIBILITY
   ========================================= */

const passwordToggleButtons =
    document.querySelectorAll(
        ".password-toggle"
    );


passwordToggleButtons.forEach(
    (button) => {

        button.addEventListener(
            "click",
            () => {

                const targetId =
                    button.dataset.target;

                const input =
                    document.getElementById(
                        targetId
                    );

                if (!input) {
                    return;
                }


                if (
                    input.type ===
                    "password"
                ) {

                    input.type =
                        "text";

                    button.textContent =
                        "Hide";

                    button.setAttribute(
                        "aria-label",
                        "Hide password"
                    );

                } else {

                    input.type =
                        "password";

                    button.textContent =
                        "Show";

                    button.setAttribute(
                        "aria-label",
                        "Show password"
                    );

                }

            }
        );

    }
);


/* =========================================
   FORM SUBMIT
   ========================================= */

if (passwordForm) {

    passwordForm.addEventListener(
        "submit",
        async (event) => {

            event.preventDefault();

            hideMessages();


            const token =
                getToken();


            if (!token) {

                showError(
                    "Your admin session has expired. Please login again."
                );

                return;

            }


            const current =
                currentPassword.value;

            const newPass =
                newPassword.value;

            const confirm =
                confirmPassword.value;


            /* -----------------------------
               BASIC VALIDATION
            ----------------------------- */

            if (!current) {

                showError(
                    "Please enter your current password."
                );

                currentPassword.focus();

                return;

            }


            if (!newPass) {

                showError(
                    "Please enter a new password."
                );

                newPassword.focus();

                return;

            }


            if (newPass.length < 8) {

                showError(
                    "New password must be at least 8 characters."
                );

                newPassword.focus();

                return;

            }


            if (!confirm) {

                showError(
                    "Please confirm your new password."
                );

                confirmPassword.focus();

                return;

            }


            if (newPass !== confirm) {

                showError(
                    "New password and confirmation do not match."
                );

                confirmPassword.focus();

                return;

            }


            /* -----------------------------
               LOADING
            ----------------------------- */

            changePasswordButton.disabled =
                true;

            changePasswordButton.textContent =
                "Changing Password...";


            try {

                const response =
                    await fetch(
                        API_URL,
                        {
                            method: "POST",

                            headers: {
                                "Authorization":
                                    `Bearer ${token}`,

                                "Content-Type":
                                    "application/json"
                            },

                            body:
                                JSON.stringify({
                                    current_password:
                                        current,

                                    new_password:
                                        newPass
                                })
                        }
                    );


                const text =
                    await response.text();


                let data = null;


                try {

                    data =
                        JSON.parse(
                            text
                        );

                } catch {

                    data = null;

                }


                /* -------------------------
                   SESSION EXPIRED
                ------------------------- */

                if (
                    response.status ===
                        401 ||
                    response.status ===
                        403
                ) {

                    localStorage.removeItem(
                        "plant_asset_token"
                    );

                    showError(
                        "Your admin session has expired. Please login again."
                    );

                    setTimeout(
                        () => {

                            window.location.href =
                                "./admin-login.html";

                        },
                        1200
                    );

                    return;

                }


                /* -------------------------
                   SERVER ERROR
                ------------------------- */

                if (!response.ok) {

                    showError(
                        data &&
                        data.error
                            ? data.error
                            : "Unable to change password."
                    );

                    return;

                }


                /* -------------------------
                   SUCCESS
                ------------------------- */

                if (
                    !data ||
                    !data.success
                ) {

                    showError(
                        data &&
                        data.error
                            ? data.error
                            : "Unable to change password."
                    );

                    return;

                }


                showSuccess(
                    data.message ||
                    "Password changed successfully."
                );


                passwordForm.reset();


                if (passwordMatch) {
                    passwordMatch.hidden =
                        true;
                }


            } catch (error) {

                console.error(
                    "Change password error:",
                    error
                );

                showError(
                    "Unable to connect to the server. Please try again."
                );

            } finally {

                changePasswordButton.disabled =
                    false;

                changePasswordButton.textContent =
                    "Change Password";

            }

        }
    );

}


/* =========================================
   PASSWORD MATCH EVENTS
   ========================================= */

if (newPassword) {

    newPassword.addEventListener(
        "input",
        checkPasswordMatch
    );

}


if (confirmPassword) {

    confirmPassword.addEventListener(
        "input",
        checkPasswordMatch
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
   CANCEL
   ========================================= */

if (cancelButton) {

    cancelButton.addEventListener(
        "click",
        () => {

            passwordForm.reset();

            hideMessages();

            if (passwordMatch) {
                passwordMatch.hidden =
                    true;
            }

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