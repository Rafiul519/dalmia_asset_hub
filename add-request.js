/* =========================================
   ADD EQUIPMENT REQUEST
   PLANT ASSET HUB
========================================= */

const API_BASE_URL =
    "https://plant-asset-api.hrafiul729.workers.dev";


/* =========================================
   ELEMENTS
========================================= */

const form =
    document.getElementById("equipmentRequestForm");

const cancelButton =
    document.getElementById("cancelButton");

const submitButton =
    document.getElementById("submitButton");

const buttonText =
    submitButton?.querySelector(".button-text");

const tagNumberInput =
    document.getElementById("tagNumber");

const tagNumberStatus =
    document.getElementById("tagNumberStatus");

const buttonSpinner =
    submitButton?.querySelector(".button-spinner");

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

const adminButton =
    document.getElementById("adminButton");

const backButton =
    document.getElementById("backButton");


let toastTimer = null;


/* =========================================
   EVENTS
========================================= */

document.addEventListener(
    "DOMContentLoaded",
    setupEvents
);


function setupEvents() {

    form?.addEventListener(
        "submit",
        handleSubmit
    );
    
    tagNumberInput?.addEventListener(
    "blur",
    checkTagNumber
);
    
     

    cancelButton?.addEventListener(
        "click",
        goHome
    );


    backButton?.addEventListener(
        "click",
        goHome
    );


    adminButton?.addEventListener(
        "click",
        () => {
            window.location.href =
                "./admin-login.html";
        }
    );


    successCloseButton?.addEventListener(
        "click",
        goHome
    );

}

/* =========================================
   CHECK TAG NUMBER
========================================= */

async function checkTagNumber() {

    if (!tagNumberInput || !tagNumberStatus) {
        return;
    }

    const tag =
        tagNumberInput.value.trim();

    if (!tag) {
        tagNumberStatus.textContent =
            "Unique equipment identification tag.";
        return;
    }

    try {

        const response =
            await fetch(
                `${API_BASE_URL}/api/equipment/search?q=${encodeURIComponent(tag)}`
            );

        const data =
            await response.json();

        /*
         * Equipment found
         */
        if (
            response.ok &&
            data.success &&
            data.results &&
            data.results.length > 0
        ) {

            tagNumberStatus.textContent =
                "❌ Equipment already exists.";

            tagNumberStatus.classList.add(
                "tag-exists"
            );

        }

        /*
         * Equipment not found
         */
        else {

            tagNumberStatus.textContent =
                "Check Done";

            tagNumberStatus.classList.remove(
                "tag-exists"
            );

        }

    } catch (error) {

        console.error(
            "Tag check error:",
            error
        );

    }

}
/* =========================================
   HOME
========================================= */

function goHome() {

    window.location.href =
        "./index.html";

}


/* =========================================
   SUBMIT FORM
========================================= */

async function handleSubmit(event) {

    event.preventDefault();


    if (!form) {
        return;
    }


    const formData =
        new FormData(form);


    const payload = {

        tag_number:
            getFormValue(
                formData,
                "tag_number"
            ),

        equipment_name:
            getFormValue(
                formData,
                "equipment_name"
            ),

        equipment_type:
            getFormValue(
                formData,
                "equipment_type"
            ),


        feeder:
            getFormValue(
                formData,
                "feeder"
            ),

        mcc:
            getFormValue(
                formData,
                "mcc"
            ),

        load_center:
            getFormValue(
                formData,
                "load_center"
            ),


        section:
            getFormValue(
                formData,
                "section"
            ),

        area:
            getFormValue(
                formData,
                "area"
            ),

        building:
            getFormValue(
                formData,
                "building"
            ),

        exact_location:
            getFormValue(
                formData,
                "exact_location"
            ),

        location_note:
            getFormValue(
                formData,
                "location_note"
            ),


        voltage:
            getFormValue(
                formData,
                "voltage"
            ),

        power:
            getFormValue(
                formData,
                "power"
            ),

        hp:
            getFormValue(
                formData,
                "hp"
            ),

        current:
            getFormValue(
                formData,
                "current"
            ),

        ampere:
            getFormValue(
                formData,
                "ampere"
            ),

        grease:
            getFormValue(
                formData,
                "grease"
            ),

        frequency:
            getFormValue(
                formData,
                "frequency"
            ),

        rpm:
            getFormValue(
                formData,
                "rpm"
            ),

        phase:
            getFormValue(
                formData,
                "phase"
            ),


        additional_note:
            getFormValue(
                formData,
                "additional_note"
            ),

        last_maintenance:
            getFormValue(
                formData,
                "last_maintenance"
            )

    };


    /* =====================================
       VALIDATION
    ===================================== */

    if (!payload.tag_number) {

        showToast(
            "Tag number is required."
        );

        focusField("tagNumber");

        return;
    }


    if (!payload.equipment_name) {

        showToast(
            "Equipment name is required."
        );

        focusField("equipmentName");

        return;
    }


    /* =====================================
       SUBMITTING
    ===================================== */

    setSubmitting(true);


    try {

        const response =
            await fetch(
                `${API_BASE_URL}/api/requests/equipment`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify(payload)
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
                "Unable to submit equipment request."
            );

        }


        const code =
            data.request_code ||
            data.request?.request_code;


        if (!code) {

            throw new Error(
                "Request submitted, but request code was not returned."
            );

        }


        showSuccessModal(code);


    } catch (error) {

        console.error(
            "Add equipment request error:",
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




/* =========================================
   FORM VALUE
========================================= */

function getFormValue(
    formData,
    name
) {

    const rawValue =
        formData.get(name);


    if (
        rawValue === null ||
        rawValue === undefined
    ) {

        return null;

    }


    const cleaned =
        String(rawValue).trim();


    return cleaned || null;

}


/* =========================================
   FOCUS FIELD
========================================= */

function focusField(id) {

    const field =
        document.getElementById(id);


    if (!field) {
        return;
    }


    field.focus();


    field.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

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

    } catch {

        return {
            success: false,
            error:
                "Unexpected server response."
        };

    }

}


/* =========================================
   SUBMIT BUTTON STATE
========================================= */

function setSubmitting(
    isSubmitting
) {

    if (!submitButton) {
        return;
    }


    submitButton.disabled =
        isSubmitting;


    if (buttonSpinner) {

        buttonSpinner.hidden =
            !isSubmitting;

    }


    if (buttonText) {

        buttonText.textContent =
            isSubmitting
                ? "Submitting..."
                : "Submit Equipment Request";

    }


    if (cancelButton) {

        cancelButton.disabled =
            isSubmitting;

    }

}


/* =========================================
   SUCCESS MODAL
========================================= */

function showSuccessModal(code) {

    if (!successModal) {

        showToast(
            `Request submitted successfully. Code: ${code}`
        );

        return;

    }


    if (requestCode) {

        requestCode.textContent =
            code;

    }


    successModal.hidden =
        false;


    successModal.style.display =
        "flex";


    document.body.style.overflow =
        "hidden";


    successCloseButton?.focus();

}

const textarea = document.getElementById('additionalNote');
const charCount = document.getElementById('charCount');
const counterWrapper = charCount.parentElement;

textarea.addEventListener('input', () => {
    const currentLength = textarea.value.length;
    charCount.textContent = currentLength;

    if (currentLength >= 100) {
        counterWrapper.classList.add('limit-reached');
        textarea.classList.add('limit-reached');
    } else {
        counterWrapper.classList.remove('limit-reached');
        textarea.classList.remove('limit-reached');
    }
});


/* =========================================
   TOAST
========================================= */

function showToast(message) {

    if (
        !toast ||
        !toastMessage
    ) {

        alert(message);

        return;

    }


    clearTimeout(toastTimer);


    toastMessage.textContent =
        message;


    toast.hidden =
        false;


    requestAnimationFrame(() => {

        toast.classList.add(
            "show"
        );

    });


    toastTimer =
        setTimeout(() => {

            toast.classList.remove(
                "show"
            );


            setTimeout(() => {

                toast.hidden =
                    true;

            }, 180);

        }, 3000);

}