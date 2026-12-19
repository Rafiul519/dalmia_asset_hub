

const API_BASE_URL =
    "https://plant-asset-api.hrafiul729.workers.dev";

const form =
    document.getElementById("adminLoginForm");

const usernameInput =
    document.getElementById("username");

const passwordInput =
    document.getElementById("password");

const passwordToggle =
    document.getElementById("passwordToggle");

const loginButton =
    document.getElementById("loginButton");

const loginButtonText =
    loginButton?.querySelector(
        ".login-button-text"
    );

const loginSpinner =
    loginButton?.querySelector(
        ".login-spinner"
    );

const loginError =
    document.getElementById("loginError");

const loginErrorMessage =
    document.getElementById(
        "loginErrorMessage"
    );

const passwordEyeOpen =
    document.querySelector(
        ".password-eye-open"
    );

const passwordEyeClosed =
    document.querySelector(
        ".password-eye-closed"
    );

const backHomeButton =
    document.getElementById(
        "backHomeButton"
    );

const toast =
    document.getElementById("toast");

const toastMessage =
    document.getElementById(
        "toastMessage"
    );

let toastTimer = null;


document.addEventListener(
    "DOMContentLoaded",
    () => {

        setupEvents();

        usernameInput?.focus();

    }
);


function setupEvents() {

    form?.addEventListener(
        "submit",
        handleLogin
    );


    passwordToggle?.addEventListener(
        "click",
        togglePassword
    );


    backHomeButton?.addEventListener(
        "click",
        () => {

            window.location.href =
                "./index.html";

        }
    );


    usernameInput?.addEventListener(
        "input",
        clearLoginError
    );


    passwordInput?.addEventListener(
        "input",
        clearLoginError
    );

}


async function handleLogin(event) {

    event.preventDefault();

    clearLoginError();


    const username =
        usernameInput?.value.trim() || "";

    const password =
        passwordInput?.value || "";


    if (!username) {

        showLoginError(
            "Username is required."
        );

        usernameInput?.focus();

        return;

    }


    if (!password) {

        showLoginError(
            "Password is required."
        );

        passwordInput?.focus();

        return;

    }


    setLoading(true);


    try {

        const response =
            await fetch(
                `${API_BASE_URL}/api/auth/login`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    credentials: "include",

                    body: JSON.stringify({
                        username,
                        password
                    })
                }
            );


        const data =
            await parseResponse(
                response
            );
if (response.ok && data.success && data.token) {
    localStorage.setItem(
        "plant_asset_token",
        data.token
    );
    try {
        localStorage.setItem(
            "plant_asset_role",
            (data.admin && data.admin.role) || "admin"
        );
    } catch (e) { /* ignore */ }
}

        if (
            !response.ok ||
            !data.success
        ) {

            throw new Error(
                data.error ||
                "Invalid username or password."
            );

        }


        showToast(
            "Login successful."
        );


        setTimeout(() => {

            window.location.href =
                "./admin.html";

        }, 500);


    } catch (error) {

        console.error(error);


        showLoginError(
            error.message ||
            "Unable to login. Please try again."
        );


    } finally {

        setLoading(false);

    }

}


function togglePassword() {

    if (!passwordInput) {
        return;
    }


    const isPassword =
        passwordInput.type ===
        "password";


    passwordInput.type =
        isPassword
            ? "text"
            : "password";


    if (passwordEyeOpen) {

        passwordEyeOpen.hidden =
            !isPassword;

    }


    if (passwordEyeClosed) {

        passwordEyeClosed.hidden =
            isPassword;

    }


    passwordToggle?.setAttribute(
        "aria-label",
        isPassword
            ? "Hide password"
            : "Show password"
    );

}


function setLoading(isLoading) {

    if (!loginButton) {
        return;
    }


    loginButton.disabled =
        isLoading;


    if (loginSpinner) {

        loginSpinner.hidden =
            !isLoading;

    }


    if (loginButtonText) {

        loginButtonText.textContent =
            isLoading
                ? "Signing In..."
                : "Sign In";

    }


    if (usernameInput) {

        usernameInput.disabled =
            isLoading;

    }


    if (passwordInput) {

        passwordInput.disabled =
            isLoading;

    }


    if (passwordToggle) {

        passwordToggle.disabled =
            isLoading;

    }

}


function showLoginError(message) {

    if (!loginError) {
        return;
    }


    if (loginErrorMessage) {

        loginErrorMessage.textContent =
            message;

    }


    loginError.hidden = false;


    loginError.classList.remove(
        "show"
    );


    requestAnimationFrame(() => {

        loginError.classList.add(
            "show"
        );

    });

}


function clearLoginError() {

    if (!loginError) {
        return;
    }


    loginError.classList.remove(
        "show"
    );


    loginError.hidden = true;

}


async function parseResponse(response) {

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


function showToast(message) {

    if (!toast || !toastMessage) {
        return;
    }


    clearTimeout(toastTimer);


    toastMessage.textContent =
        message;


    toast.hidden = false;


    requestAnimationFrame(() => {

        toast.classList.add(
            "show"
        );

    });


    toastTimer = setTimeout(() => {

        toast.classList.remove(
            "show"
        );


        setTimeout(() => {

            toast.hidden = true;

        }, 180);

    }, 2500);

}