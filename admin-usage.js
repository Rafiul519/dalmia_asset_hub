/* =========================================
   ADMIN DASHBOARD: app usage (opens + Next clicks)
   One call when the dashboard opens. Needs admin login.
   ========================================= */

(function () {

    const API = "https://plant-asset-api.hrafiul729.workers.dev";
    const $ = (id) => document.getElementById(id);
    const token = localStorage.getItem("plant_asset_token");

    if (!token || !$("usageSection")) {
        return;
    }

    const number = (value) => Number(value || 0).toLocaleString("en-IN");

    // "2027-01-02" -> "02 Jan"
    function label(day) {
        return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            timeZone: "UTC"
        });
    }

    async function loadUsage() {

        try {

            const response = await fetch(`${API}/api/admin/stats`, {
                headers: { Authorization: `Bearer ${token}` },
                cache: "no-store"
            });

            if (response.status === 401) {
                return;                         // admin.js handles the login
            }

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.error || "Usage is not available.");
            }

            $("usageOpens").textContent = number(data.days[0].opens);
            $("usageNext").textContent = number(data.days[0].next_clicks);

            const rows = $("usageRows");
            rows.textContent = "";

            data.days.forEach((entry, i) => {

                const row = document.createElement("tr");

                [
                    i === 0 ? "Today" : label(entry.day),
                    number(entry.opens),
                    number(entry.next_clicks)
                ].forEach((value) => {
                    const cell = document.createElement("td");
                    cell.textContent = value;
                    row.appendChild(cell);
                });

                rows.appendChild(row);

            });

        } catch (error) {

            $("usageToday").hidden = true;
            $("usageTable").hidden = true;
            $("usageError").textContent = error.message || "Usage is not available.";
            $("usageError").hidden = false;

        }

        $("usageSection").hidden = false;

    }

    loadUsage();

})();
