

/* =========================================
   REVIEW REQUESTS
   ========================================= */

const API_BASE =
    "https://plant-asset-api.hrafiul729.workers.dev";

const TOKEN_KEY =
    "plant_asset_token";


/* =========================================
   ELEMENTS
   ========================================= */

const backBtn =
    document.getElementById("backBtn");

const statusFilter =
    document.getElementById("statusFilter");

const refreshBtn =
    document.getElementById("refreshBtn");

const resultInfo =
    document.getElementById("resultInfo");

const loadingBox =
    document.getElementById("loadingBox");

const errorBox =
    document.getElementById("errorBox");

const emptyBox =
    document.getElementById("emptyBox");

const requestList =
    document.getElementById("requestList");

const reviewModal =
    document.getElementById("reviewModal");

const modalTitle =
    document.getElementById("modalTitle");

const closeModalBtn =
    document.getElementById("closeModalBtn");

const requestInfo =
    document.getElementById("requestInfo");

const changesList =
    document.getElementById("changesList");

const rejectReasonBox =
    document.getElementById("rejectReasonBox");

const rejectReason =
    document.getElementById("rejectReason");

const closeBtn =
    document.getElementById("closeBtn");

const rejectBtn =
    document.getElementById("rejectBtn");

const approveBtn =
    document.getElementById("approveBtn");

const toast =
    document.getElementById("toast");


/* =========================================
   STATE
   ========================================= */

let requests = [];

let selectedRequest = null;


/* =========================================
   AUTH
   ========================================= */

function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}


function redirectToLogin() {
    localStorage.removeItem(TOKEN_KEY);

    window.location.href =
        "admin-login.html";
}


function getHeaders() {

    const token =
        getToken();

    return {
        "Authorization":
            `Bearer ${token}`,
        "Content-Type":
            "application/json"
    };
}


/* =========================================
   HTML SAFETY
   ========================================= */

function escapeHtml(value) {

    if (
        value === null ||
        value === undefined
    ) {
        return "";
    }

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


function displayValue(value) {

    if (
        value === null ||
        value === undefined ||
        String(value).trim() === ""
    ) {
        return "—";
    }

    return escapeHtml(value);
}


/* =========================================
   FIELD LABELS
   ========================================= */

const FIELD_LABELS = {

    tag_number:
        "Tag Number",

    equipment_name:
        "Equipment Name",

    equipment_type:
        "Equipment Type",

    status:
        "Status",

    feeder:
        "Feeder",

    mcc:
        "MCC",

    load_center:
        "Load Center",

    section:
        "Section",

    area:
        "Area",

    building:
        "Building",

    exact_location:
        "Exact Location",

    location_note:
        "Location Note",

    voltage:
        "Voltage",

    power:
        "Power",

    hp:
        "HP",

    current:
        "Current",

    ampere:
        "Ampere",

    grease:
        "Grease",

    frequency:
        "Frequency",

    rpm:
        "RPM",

    phase:
        "Phase",

    additional_note:
        "Additional Information",

    last_maintenance:
        "Last Maintenance"
};


function getFieldLabel(field) {

    return (
        FIELD_LABELS[field] ||
        String(field || "")
            .replace(/_/g, " ")
            .replace(/\b\w/g, char =>
                char.toUpperCase()
            )
    );
}


/* =========================================
   REQUEST TYPE
   ========================================= */

function getRequestTypeLabel(type) {

    if (
        type === "ADD_EQUIPMENT"
    ) {
        return "Add Equipment";
    }

    if (
        type === "EDIT_EQUIPMENT"
    ) {
        return "Edit Equipment";
    }

    return type || "Request";
}


/* =========================================
   STATUS
   ========================================= */

function getStatusClass(status) {

    const current =
        String(status || "")
            .trim()
            .toUpperCase();

    if (
        current === "PENDING"
    ) {
        return "status-pending";
    }

    if (
        current === "APPROVED"
    ) {
        return "status-approved";
    }

    if (
        current === "REJECTED"
    ) {
        return "status-rejected";
    }

    return "";
}


/* =========================================
   DATE FORMAT
   ========================================= */

function formatDate(value) {

    if (!value) {
        return "—";
    }

    const date =
        new Date(value);

    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return value;
    }

    return date.toLocaleString(
        "en-IN",
        {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }
    );
}


/* =========================================
   UI STATES
   ========================================= */

function showLoading() {

    loadingBox.style.display =
        "block";

    errorBox.style.display =
        "none";

    emptyBox.style.display =
        "none";

    requestList.style.display =
        "none";
}


function hideLoading() {

    loadingBox.style.display =
        "none";
}


function showError(message) {

    hideLoading();

    requestList.style.display =
        "none";

    emptyBox.style.display =
        "none";

    errorBox.textContent =
        message ||
        "Unable to load requests.";

    errorBox.style.display =
        "block";
}


function hideError() {

    errorBox.style.display =
        "none";
}


function showEmpty() {

    hideLoading();

    hideError();

    requestList.style.display =
        "none";

    emptyBox.style.display =
        "block";
}


function showList() {

    hideLoading();

    hideError();

    emptyBox.style.display =
        "none";

    requestList.style.display =
        "flex";
}


/* =========================================
   TOAST
   ========================================= */

let toastTimer = null;


function showToast(message) {

    toast.textContent =
        message;

    toast.classList.add(
        "show"
    );

    clearTimeout(
        toastTimer
    );

    toastTimer =
        setTimeout(() => {

            toast.classList.remove(
                "show"
            );

        }, 3000);
}


/* =========================================
   LOAD REQUESTS
   ========================================= */

async function loadRequests() {

    const token =
        getToken();

    if (!token) {

        redirectToLogin();

        return;
    }

    showLoading();

    resultInfo.textContent =
        "Loading requests...";

    requestList.innerHTML =
        "";

    const status =
        statusFilter.value;

    let url =
        `${API_BASE}/api/admin/requests`;

    if (status) {

        url +=
            `?status=${encodeURIComponent(status)}`;
    }

    try {

        const response =
            await fetch(
                url,
                {
                    method: "GET",
                    headers: getHeaders()
                }
            );


        if (
            response.status === 401
        ) {

            redirectToLogin();

            return;
        }


        let data = {};

        try {

            data =
                await response.json();

        } catch {

            data = {};

        }


        if (
            !response.ok ||
            !data.success
        ) {

            showError(
                data.error ||
                data.message ||
                "Unable to load requests."
            );

            return;
        }


        requests =
            Array.isArray(data.requests)
                ? data.requests
                : [];


        resultInfo.textContent =
            `${requests.length} request${
                requests.length === 1
                    ? ""
                    : "s"
            } found`;


        if (
            requests.length === 0
        ) {

            showEmpty();

            return;
        }


        renderRequests(
            requests
        );

    } catch (error) {

        console.error(
            "Requests API error:",
            error
        );

        showError(
            "Unable to connect to the server."
        );
    }
}


/* =========================================
   RENDER REQUESTS
   ========================================= */

function renderRequests(
    requestData
) {

    requestList.innerHTML =
        "";

    requestData.forEach(
        request => {

            const card =
                createRequestCard(
                    request
                );

            requestList.appendChild(
                card
            );
        }
    );

    showList();
}


/* =========================================
   CREATE REQUEST CARD
   ========================================= */

function createRequestCard(
    request
) {

    const card =
        document.createElement(
            "article"
        );

    card.className =
        "request-card";


    const status =
        String(
            request.status || ""
        ).toUpperCase();


    const requestType =
        getRequestTypeLabel(
            request.request_type
        );


    let equipmentDetails =
        "";


    if (
        request.tag_number ||
        request.equipment_name ||
        request.equipment_type
    ) {

        equipmentDetails = `
            <div class="request-details">

                <div class="request-detail">

                    <div class="request-detail-label">
                        Tag Number
                    </div>

                    <div class="request-detail-value">
                        ${displayValue(
                            request.tag_number
                        )}
                    </div>

                </div>


                <div class="request-detail">

                    <div class="request-detail-label">
                        Equipment
                    </div>

                    <div class="request-detail-value">
                        ${displayValue(
                            request.equipment_name
                        )}
                    </div>

                </div>


                <div class="request-detail">

                    <div class="request-detail-label">
                        Type
                    </div>

                    <div class="request-detail-value">
                        ${displayValue(
                            request.equipment_type
                        )}
                    </div>

                </div>

            </div>
        `;

    } else {

        equipmentDetails = `
            <div class="request-details">

                <div class="request-detail">

                    <div class="request-detail-label">
                        Equipment
                    </div>

                    <div class="request-detail-value">
                        New equipment request
                    </div>

                </div>

            </div>
        `;
    }


    const canReview =
        status === "PENDING";


    card.innerHTML = `

        <div class="request-card-header">

            <div class="request-card-title">

                <h3 class="request-code">
                    ${displayValue(
                        request.request_code
                    )}
                </h3>

                <div class="request-type">
                    ${escapeHtml(
                        requestType
                    )}
                </div>

            </div>


            <span
                class="request-status ${getStatusClass(status)}"
            >
                ${displayValue(status)}
            </span>

        </div>


        <div class="request-card-body">

            ${equipmentDetails}

        </div>


        <div class="request-card-footer">

            <span class="request-date">
                Submitted:
                ${escapeHtml(
                    formatDate(
                        request.submitted_at
                    )
                )}
            </span>


            ${
                canReview
                    ? `
                        <button
                            type="button"
                            class="review-request-btn"
                        >
                            Review Request
                        </button>
                    `
                    : ""
            }

        </div>
    `;


    if (canReview) {

        const reviewButton =
            card.querySelector(
                ".review-request-btn"
            );

        reviewButton.addEventListener(
            "click",
            () => {

                openReviewModal(
                    request
                );

            }
        );
    }


    return card;
}


/* =========================================
   OPEN REVIEW MODAL
   ========================================= */

function openReviewModal(
    request
) {

    selectedRequest =
        request;


    modalTitle.textContent =
        request.request_code ||
        "Review Request";


    renderRequestInfo(
        request
    );


    renderChanges(
        request.changes
    );


    rejectReason.value =
        "";


    rejectReasonBox.style.display =
        "none";


    const status =
        String(
            request.status || ""
        ).toUpperCase();


    const isPending =
        status === "PENDING";


    approveBtn.style.display =
        isPending
            ? "inline-flex"
            : "none";


    rejectBtn.style.display =
        isPending
            ? "inline-flex"
            : "none";


    reviewModal.style.display =
        "flex";


    document.body.style.overflow =
        "hidden";
}


/* =========================================
   CLOSE REVIEW MODAL
   ========================================= */

function closeReviewModal() {

    reviewModal.style.display =
        "none";

    document.body.style.overflow =
        "";

    selectedRequest =
        null;

    rejectReason.value =
        "";

    rejectReasonBox.style.display =
        "none";
}


/* =========================================
   REQUEST INFO
   ========================================= */

function renderRequestInfo(
    request
) {

    const type =
        getRequestTypeLabel(
            request.request_type
        );


    requestInfo.innerHTML = `

        <div class="request-details">

            <div class="request-detail">

                <div class="request-detail-label">
                    Request Code
                </div>

                <div class="request-detail-value">
                    ${displayValue(
                        request.request_code
                    )}
                </div>

            </div>


            <div class="request-detail">

                <div class="request-detail-label">
                    Request Type
                </div>

                <div class="request-detail-value">
                    ${escapeHtml(type)}
                </div>

            </div>


            <div class="request-detail">

                <div class="request-detail-label">
                    Status
                </div>

                <div class="request-detail-value">
                    ${displayValue(
                        request.status
                    )}
                </div>

            </div>


            <div class="request-detail">

                <div class="request-detail-label">
                    Tag Number
                </div>

                <div class="request-detail-value">
                    ${displayValue(
                        request.tag_number
                    )}
                </div>

            </div>


            <div class="request-detail">

                <div class="request-detail-label">
                    Equipment
                </div>

                <div class="request-detail-value">
                    ${displayValue(
                        request.equipment_name
                    )}
                </div>

            </div>


            <div class="request-detail">

                <div class="request-detail-label">
                    Submitted
                </div>

                <div class="request-detail-value">
                    ${escapeHtml(
                        formatDate(
                            request.submitted_at
                        )
                    )}
                </div>

            </div>

        </div>


        ${
            request.reason
                ? `
                    <div style="
                        margin-top: 16px;
                        padding-top: 14px;
                        border-top: 1px solid #e5e7eb;
                    ">

                        <div class="request-detail-label">
                            Reason
                        </div>

                        <div class="request-detail-value">
                            ${displayValue(
                                request.reason
                            )}
                        </div>

                    </div>
                `
                : ""
        }


        ${
            request.rejection_reason
                ? `
                    <div style="
                        margin-top: 16px;
                        padding-top: 14px;
                        border-top: 1px solid #e5e7eb;
                    ">

                        <div class="request-detail-label">
                            Rejection Reason
                        </div>

                        <div class="request-detail-value">
                            ${displayValue(
                                request.rejection_reason
                            )}
                        </div>

                    </div>
                `
                : ""
        }
    `;
}


/* =========================================
   RENDER CHANGES
   ========================================= */

function renderChanges(
    changes
) {

    changesList.innerHTML =
        "";


    if (
        !Array.isArray(changes) ||
        changes.length === 0
    ) {

        changesList.innerHTML = `
            <div
                style="
                    padding: 15px;
                    background: #f9fafb;
                    border-radius: 8px;
                    color: #6b7280;
                    font-size: 14px;
                "
            >
                No changes found.
            </div>
        `;

        return;
    }


    changes.forEach(
        change => {

            const item =
                document.createElement(
                    "div"
                );

            item.style.cssText = `
                padding: 14px;
                border: 1px solid #e5e7eb;
                border-radius: 8px;
                background: #ffffff;
            `;


            item.innerHTML = `

                <div
                    style="
                        margin-bottom: 9px;
                        font-size: 13px;
                        font-weight: 700;
                        color: #374151;
                    "
                >
                    ${escapeHtml(
                        getFieldLabel(
                            change.field_name
                        )
                    )}
                </div>


                <div
                    style="
                        display: grid;
                        grid-template-columns:
                            minmax(0, 1fr)
                            auto
                            minmax(0, 1fr);
                        gap: 10px;
                        align-items: center;
                    "
                >

                    <div
                        style="
                            padding: 10px 11px;
                            border-radius: 7px;
                            background: #f9fafb;
                            border: 1px solid #e5e7eb;
                            min-width: 0;
                            overflow-wrap: anywhere;
                        "
                    >

                        <div
                            style="
                                margin-bottom: 4px;
                                font-size: 10px;
                                font-weight: 700;
                                color: #9ca3af;
                                text-transform: uppercase;
                            "
                        >
                            Old Value
                        </div>

                        <div
                            style="
                                font-size: 13px;
                                color: #374151;
                            "
                        >
                            ${displayValue(
                                change.old_value
                            )}
                        </div>

                    </div>


                    <div
                        style="
                            font-size: 18px;
                            color: #9ca3af;
                        "
                    >
                        →
                    </div>


                    <div
                        style="
                            padding: 10px 11px;
                            border-radius: 7px;
                            background: #eff6ff;
                            border: 1px solid #dbeafe;
                            min-width: 0;
                            overflow-wrap: anywhere;
                        "
                    >

                        <div
                            style="
                                margin-bottom: 4px;
                                font-size: 10px;
                                font-weight: 700;
                                color: #2563eb;
                                text-transform: uppercase;
                            "
                        >
                            New Value
                        </div>

                        <div
                            style="
                                font-size: 13px;
                                color: #1e40af;
                            "
                        >
                            ${displayValue(
                                change.new_value
                            )}
                        </div>

                    </div>

                </div>
            `;


            changesList.appendChild(
                item
            );
        }
    );
}


/* =========================================
   APPROVE REQUEST
   ========================================= */

async function approveRequest() {

    if (
        !selectedRequest ||
        !selectedRequest.id
    ) {

        showToast(
            "Request information is missing."
        );

        return;
    }


    const confirmed =
        window.confirm(
            "Are you sure you want to approve this request?"
        );


    if (!confirmed) {
        return;
    }


    setActionButtonsDisabled(
        true
    );


    try {

        const response =
            await fetch(
                `${API_BASE}/api/admin/requests/${encodeURIComponent(
                    selectedRequest.id
                )}/approve`,
                {
                    method: "POST",
                    headers: getHeaders(),
                    body: JSON.stringify({})
                }
            );


        if (
            response.status === 401
        ) {

            redirectToLogin();

            return;
        }


        let data = {};

        try {

            data =
                await response.json();

        } catch {

            data = {};

        }


        if (
            !response.ok ||
            !data.success
        ) {

            showToast(
                data.error ||
                data.message ||
                "Unable to approve request."
            );

            return;
        }


        closeReviewModal();

        showToast(
            data.message ||
            "Request approved successfully."
        );


        await loadRequests();

    } catch (error) {

        console.error(
            "Approve request error:",
            error
        );

        showToast(
            "Unable to connect to the server."
        );

    } finally {

        setActionButtonsDisabled(
            false
        );
    }
}


/* =========================================
   REJECT REQUEST
   ========================================= */

async function rejectRequest() {

    if (
        !selectedRequest ||
        !selectedRequest.id
    ) {

        showToast(
            "Request information is missing."
        );

        return;
    }


    const reason =
        rejectReason.value.trim();


    if (
        !reason
    ) {

        rejectReasonBox.style.display =
            "block";

        rejectReason.focus();

        showToast(
            "Please enter a rejection reason."
        );

        return;
    }


    const confirmed =
        window.confirm(
            "Are you sure you want to reject this request?"
        );


    if (!confirmed) {
        return;
    }


    setActionButtonsDisabled(
        true
    );


    try {

        const response =
            await fetch(
                `${API_BASE}/api/admin/requests/${encodeURIComponent(
                    selectedRequest.id
                )}/reject`,
                {
                    method: "POST",
                    headers: getHeaders(),
                    body: JSON.stringify({
                        reason: reason
                    })
                }
            );


        if (
            response.status === 401
        ) {

            redirectToLogin();

            return;
        }


        let data = {};

        try {

            data =
                await response.json();

        } catch {

            data = {};

        }


        if (
            !response.ok ||
            !data.success
        ) {

            showToast(
                data.error ||
                data.message ||
                "Unable to reject request."
            );

            return;
        }


        closeReviewModal();

        showToast(
            data.message ||
            "Request rejected successfully."
        );


        await loadRequests();

    } catch (error) {

        console.error(
            "Reject request error:",
            error
        );

        showToast(
            "Unable to connect to the server."
        );

    } finally {

        setActionButtonsDisabled(
            false
        );
    }
}


/* =========================================
   ACTION BUTTON STATE
   ========================================= */

function setActionButtonsDisabled(
    disabled
) {

    approveBtn.disabled =
        disabled;

    rejectBtn.disabled =
        disabled;

    closeBtn.disabled =
        disabled;

    closeModalBtn.disabled =
        disabled;


    approveBtn.style.opacity =
        disabled ? "0.6" : "1";

    rejectBtn.style.opacity =
        disabled ? "0.6" : "1";
}


/* =========================================
   SHOW REJECTION BOX
   ========================================= */

function showRejectReason() {

    rejectReasonBox.style.display =
        "block";

    rejectReason.focus();
}


/* =========================================
   BACK
   ========================================= */

backBtn.addEventListener(
    "click",
    function() {

        window.location.href =
            "admin.html";
    }
);


/* =========================================
   FILTER
   ========================================= */

statusFilter.addEventListener(
    "change",
    function() {

        loadRequests();
    }
);


/* =========================================
   REFRESH
   ========================================= */

refreshBtn.addEventListener(
    "click",
    function() {

        loadRequests();
    }
);


/* =========================================
   MODAL CLOSE
   ========================================= */

closeModalBtn.addEventListener(
    "click",
    function() {

        closeReviewModal();
    }
);


closeBtn.addEventListener(
    "click",
    function() {

        closeReviewModal();
    }
);


/* =========================================
   MODAL OVERLAY CLICK
   ========================================= */

reviewModal.addEventListener(
    "click",
    function(event) {

        if (
            event.target ===
            reviewModal
        ) {

            closeReviewModal();
        }
    }
);


/* =========================================
   ESC KEY
   ========================================= */

document.addEventListener(
    "keydown",
    function(event) {

        if (
            event.key === "Escape" &&
            reviewModal.style.display !== "none"
        ) {

            closeReviewModal();
        }
    }
);


/* =========================================
   REJECT
   ========================================= */

rejectBtn.addEventListener(
    "click",
    function() {

        if (
            rejectReasonBox.style.display ===
            "none"
        ) {

            showRejectReason();

            return;
        }

        rejectRequest();
    }
);


/* =========================================
   APPROVE
   ========================================= */

approveBtn.addEventListener(
    "click",
    function() {

        approveRequest();
    }
);


/* =========================================
   INITIAL LOAD
   ========================================= */

loadRequests();