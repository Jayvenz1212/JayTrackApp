
    /* =====================================
    JAYTRACKS - SAVINGS JAVASCRIPT
    ===================================== */

    document.addEventListener("DOMContentLoaded", () => {

        // =====================================
        // STORAGE KEYS
        // =====================================

        const EXPENSE_KEY = "jayTracksDailyHistory";
        const EMERGENCY_KEY = "jayTracksEmergencyFund";
        const SESSION_KEY = "jayTracksSession";

        const regularSavingsForm =
            document.getElementById("regularSavingsForm");

        const emergencyForm =
            document.getElementById("emergencyForm");

        const savingsHistory =
            document.getElementById("savingsHistory");

        const emergencyHistory =
            document.getElementById("emergencyHistory");

        // =====================================
        // CURRENCY HELPERS
        // =====================================

        const peso = amount =>
            "₱" + Number(amount || 0).toLocaleString("en-PH", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });

        function getAmount(value) {
            if (typeof value === "number") {
                return Number.isFinite(value) ? value : 0;
            }

            if (typeof value === "string") {
                return Number(value.replace(/[₱,\s]/g, "")) || 0;
            }

            if (value && typeof value === "object") {
                return getAmount(
                    value.amount ?? value.value ?? value.total ?? 0
                );
            }

            return 0;
        }

        function roundMoney(value) {
            return Math.round(
                (Number(value) + Number.EPSILON) * 100
            ) / 100;
        }

        // =====================================
        // DATE HELPERS
        // =====================================

        function getLocalDate() {
            const date = new Date();

            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, "0");
            const day = String(date.getDate()).padStart(2, "0");

            return `${year}-${month}-${day}`;
        }

        function getCurrentMonth() {
            return getLocalDate().slice(0, 7);
        }

        function formatDate(dateString) {
            if (!dateString) return "Date not available";

            const date = /^\d{4}-\d{2}-\d{2}$/.test(String(dateString))
                ? new Date(dateString + "T00:00:00")
                : new Date(dateString);

            if (isNaN(date.getTime())) {
                return "Date not available";
            }

            return date.toLocaleDateString("en-PH", {
                year: "numeric",
                month: "short",
                day: "numeric"
            });
        }

        // =====================================
        // OTHER HELPERS
        // =====================================

        function createId() {
            if (
                window.crypto &&
                typeof window.crypto.randomUUID === "function"
            ) {
                return window.crypto.randomUUID();
            }

            return Date.now().toString(36) +
                Math.random().toString(36).slice(2);
        }

        function escapeHTML(value) {
            return String(value ?? "").replace(/[&<>"']/g, char => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            })[char]);
        }

        function showMessage(element, message, success = true) {
            element.textContent = message;
            element.style.color = success ? "#4ade80" : "#f87171";
        }

        // =====================================
        // USER SESSION
        // =====================================

        function getSession() {
            try {
                const saved =
                    localStorage.getItem(SESSION_KEY) ||
                    sessionStorage.getItem(SESSION_KEY);

                return saved ? JSON.parse(saved) : null;

            } catch (error) {
                console.error("Session loading error:", error);
                return null;
            }
        }

        const session = getSession();

        if (!session) {
            window.location.replace("Login.html");
            return;
        }

        const user = session.user || session;

        document.getElementById("sidebarUserName").textContent =
            user.name || user.fullName || user.username || "User";

        // =====================================
        // REGULAR SAVINGS STORAGE
        // =====================================

        function getDailyHistory() {
            try {
                const saved = localStorage.getItem(EXPENSE_KEY);

                if (!saved) return {};

                const data = JSON.parse(saved);

                if (Array.isArray(data)) {
                    const converted = {};

                    data.forEach(record => {
                        const date = record.date || record.createdAt;

                        if (date) {
                            converted[date] = record;
                        }
                    });

                    return converted;
                }

                return data && typeof data === "object" ? data : {};

            } catch (error) {
                console.error("Savings history loading error:", error);
                return {};
            }
        }

        function saveDailyHistory(data) {
            try {
                localStorage.setItem(
                    EXPENSE_KEY,
                    JSON.stringify(data)
                );

                return true;

            } catch (error) {
                console.error("Savings history saving error:", error);

                alert(
                    "Unable to save your savings. Please check your device storage."
                );

                return false;
            }
        }

        // =====================================
        // EMERGENCY FUND STORAGE
        // =====================================

        function getEmergencyFund() {
            try {
                const saved = localStorage.getItem(EMERGENCY_KEY);

                if (!saved) {
                    return {
                        balance: 0,
                        contributions: []
                    };
                }

                const data = JSON.parse(saved);

                if (!data || typeof data !== "object") {
                    return {
                        balance: 0,
                        contributions: []
                    };
                }

                return {
                    ...data,
                    balance: Math.max(0, getAmount(data.balance)),
                    contributions: Array.isArray(data.contributions)
                        ? data.contributions
                        : []
                };

            } catch (error) {
                console.error("Emergency fund loading error:", error);

                return {
                    balance: 0,
                    contributions: []
                };
            }
        }

        function saveEmergencyFund(data) {
            try {
                localStorage.setItem(
                    EMERGENCY_KEY,
                    JSON.stringify(data)
                );

                return true;

            } catch (error) {
                console.error("Emergency fund saving error:", error);

                alert("Unable to save your emergency fund.");

                return false;
            }
        }

        // =====================================
        // GET ALL REGULAR SAVINGS
        // =====================================

        function getAllSavings() {
            const history = getDailyHistory();
            const records = [];

            Object.entries(history).forEach(([date, dailyRecord]) => {

                if (
                    !dailyRecord ||
                    !Array.isArray(dailyRecord.savings)
                ) {
                    return;
                }

                dailyRecord.savings.forEach((saving, index) => {

                    const item = saving && typeof saving === "object"
                        ? saving
                        : {
                            amount: getAmount(saving),
                            name: "Savings"
                        };

                    records.push({
                        ...item,
                        amount: getAmount(item),
                        date: item.date || date,
                        _recordDate: date,
                        _index: index
                    });

                });
            });

            return records.sort((a, b) =>
                String(b.date).localeCompare(String(a.date))
            );
        }

        // =====================================
        // ADD REGULAR SAVINGS CONTRIBUTION
        // =====================================

        regularSavingsForm.addEventListener("submit", function(event) {

            event.preventDefault();

            const amount = Number(
                document.getElementById("regularSavingsAmount").value
            );

            const date =
                document.getElementById("regularSavingsDate").value;

            const message =
                document.getElementById("regularSavingsMessage");

            if (
                !date ||
                !Number.isFinite(amount) ||
                amount <= 0
            ) {
                showMessage(
                    message,
                    "Please enter a valid amount and date.",
                    false
                );
                return;
            }

            const history = getDailyHistory();

            if (
                !history[date] ||
                typeof history[date] !== "object" ||
                Array.isArray(history[date])
            ) {
                history[date] = {};
            }

            if (!Array.isArray(history[date].savings)) {
                history[date].savings = [];
            }

            history[date].savings.push({
                id: createId(),
                name: "Regular Savings",
                amount: roundMoney(amount),
                date: date
            });

            if (!saveDailyHistory(history)) return;

            regularSavingsForm.reset();

            document.getElementById("regularSavingsDate").value =
                getLocalDate();

            showMessage(
                message,
                "Regular savings contribution added successfully!"
            );

            refreshPage();
        });

        // =====================================
        // ADD EMERGENCY FUND CONTRIBUTION
        // =====================================

        emergencyForm.addEventListener("submit", function(event) {

            event.preventDefault();

            const amount = Number(
                document.getElementById("emergencyAmount").value
            );

            const date =
                document.getElementById("emergencyDate").value;

            const message =
                document.getElementById("emergencyMessage");

            if (
                !date ||
                !Number.isFinite(amount) ||
                amount <= 0
            ) {
                showMessage(
                    message,
                    "Please enter a valid amount and date.",
                    false
                );
                return;
            }

            const fund = getEmergencyFund();

            const contribution = {
                id: createId(),
                amount: roundMoney(amount),
                date: date,
                createdAt: new Date().toISOString()
            };

            fund.balance = roundMoney(
                fund.balance + contribution.amount
            );

            fund.contributions.push(contribution);

            if (!saveEmergencyFund(fund)) return;

            emergencyForm.reset();

            document.getElementById("emergencyDate").value =
                getLocalDate();

            showMessage(
                message,
                "Emergency fund contribution added successfully!"
            );

            refreshPage();
        });

        // =====================================
        // RENDER SUMMARY
        // =====================================

        function renderSummary() {
            const savings = getAllSavings();
            const fund = getEmergencyFund();

            const totalSavings = roundMoney(
                savings.reduce(
                    (total, item) => total + getAmount(item.amount),
                    0
                )
            );

            const monthlySavings = roundMoney(
                savings
                    .filter(item =>
                        String(item.date).startsWith(getCurrentMonth())
                    )
                    .reduce(
                        (total, item) => total + getAmount(item.amount),
                        0
                    )
            );

            document.getElementById("totalSavings").textContent =
                peso(totalSavings);

            document.getElementById("totalEmergency").textContent =
                peso(fund.balance);

            document.getElementById("totalRecords").textContent =
                savings.length;

            document.getElementById("monthlySavings").textContent =
                peso(monthlySavings);
        }

        // =====================================
        // RENDER REGULAR SAVINGS HISTORY
        // =====================================

        function renderSavingsHistory(filterDate = "") {
            const savings = getAllSavings();

            const filtered = filterDate
                ? savings.filter(item => item.date === filterDate)
                : savings;

            if (filtered.length === 0) {
                savingsHistory.innerHTML = `
                    <p class="empty-message">
                        No savings records found.
                    </p>
                `;
                return;
            }

            savingsHistory.innerHTML = filtered.map(item => `

                <div class="history-item">

                    <div class="history-details">
                        <h4>🐷 ${escapeHTML(item.name || item.category || "Savings")}</h4>
                        <p>${formatDate(item.date)}</p>
                    </div>

                    <div class="history-right">
                        <span class="history-amount">
                            +${peso(item.amount)}
                        </span>

                        <button
                            type="button"
                            class="delete-btn"
                            data-delete-saving="true"
                            data-record-date="${escapeHTML(item._recordDate)}"
                            data-record-index="${item._index}">
                            Delete
                        </button>
                    </div>

                </div>

            `).join("");
        }

        // =====================================
        // RENDER EMERGENCY FUND HISTORY
        // =====================================

        function renderEmergencyHistory() {
            const fund = getEmergencyFund();

            const contributions = fund.contributions
                .map((item, index) => ({
                    ...item,
                    _index: index
                }))
                .sort((a, b) =>
                    String(b.date).localeCompare(String(a.date))
                );

            if (contributions.length === 0) {
                emergencyHistory.innerHTML = `
                    <p class="empty-message">
                        No emergency contributions yet.
                    </p>
                `;
                return;
            }

            emergencyHistory.innerHTML = contributions.map(item => `

                <div class="history-item">

                    <div class="history-details">
                        <h4>🛡️ Emergency Fund Contribution</h4>
                        <p>${formatDate(item.date)}</p>
                    </div>

                    <div class="history-right">
                        <span class="history-amount">
                            +${peso(item.amount)}
                        </span>

                        <button
                            type="button"
                            class="delete-btn"
                            data-delete-emergency="true"
                            data-emergency-index="${item._index}">
                            Delete
                        </button>
                    </div>

                </div>

            `).join("");
        }

        // =====================================
        // DELETE REGULAR SAVINGS
        // =====================================

        savingsHistory.addEventListener("click", function(event) {

            const button = event.target.closest("[data-delete-saving]");

            if (!button) return;

            const date = button.dataset.recordDate;
            const index = Number(button.dataset.recordIndex);

            if (!confirm("Delete this regular savings record?")) {
                return;
            }

            const history = getDailyHistory();

            if (
                !history[date] ||
                !Array.isArray(history[date].savings) ||
                !Number.isInteger(index) ||
                index < 0 ||
                index >= history[date].savings.length
            ) {
                alert("This savings record could not be found.");
                refreshPage();
                return;
            }

            history[date].savings.splice(index, 1);

            if (!saveDailyHistory(history)) return;

            refreshPage();
        });

        // =====================================
        // DELETE EMERGENCY CONTRIBUTION
        // =====================================

        emergencyHistory.addEventListener("click", function(event) {

            const button = event.target.closest("[data-delete-emergency]");

            if (!button) return;

            const index = Number(button.dataset.emergencyIndex);

            if (!confirm("Delete this emergency fund contribution?")) {
                return;
            }

            const fund = getEmergencyFund();

            if (
                !Number.isInteger(index) ||
                index < 0 ||
                index >= fund.contributions.length
            ) {
                alert("This emergency contribution could not be found.");
                refreshPage();
                return;
            }

            const contribution = fund.contributions[index];
            const amount = getAmount(contribution.amount);

            fund.balance = Math.max(
                0,
                roundMoney(fund.balance - amount)
            );

            fund.contributions.splice(index, 1);

            if (!saveEmergencyFund(fund)) return;

            refreshPage();
        });

        // =====================================
        // HISTORY SEARCH
        // =====================================

        document.getElementById("historyDate").addEventListener(
            "change",
            function() {
                renderSavingsHistory(this.value);
            }
        );

        document.getElementById("showAllSavings").addEventListener(
            "click",
            function() {
                document.getElementById("historyDate").value = "";
                renderSavingsHistory();
            }
        );

        // =====================================
        // SIDEBAR
        // =====================================

        const sidebar = document.getElementById("sidebar");
        const overlay = document.getElementById("sidebarOverlay");
        const menuBtn = document.getElementById("menuBtn");
        const closeBtn = document.getElementById("closeSidebar");

        function openSidebar() {
            sidebar.classList.add("open");
            overlay.classList.add("show");
            document.body.classList.add("menu-open");

            menuBtn.setAttribute("aria-expanded", "true");
        }

        function closeSidebar() {
            sidebar.classList.remove("open");
            overlay.classList.remove("show");
            document.body.classList.remove("menu-open");

            menuBtn.setAttribute("aria-expanded", "false");
        }

        menuBtn.addEventListener("click", openSidebar);
        closeBtn.addEventListener("click", closeSidebar);
        overlay.addEventListener("click", closeSidebar);

        document.addEventListener("keydown", event => {
            if (event.key === "Escape") {
                closeSidebar();
            }
        });

        document.querySelectorAll(".nav-link").forEach(link => {
            link.addEventListener("click", closeSidebar);
        });

        // =====================================
        // LOGOUT
        // =====================================

        document.getElementById("logoutBtn").addEventListener(
            "click",
            function() {

                if (!confirm("Are you sure you want to log out?")) {
                    return;
                }

                localStorage.removeItem(SESSION_KEY);
                sessionStorage.removeItem(SESSION_KEY);

                window.location.replace("Login.html");
            }
        );

        // =====================================
        // CURRENT DATE
        // =====================================

        document.getElementById("currentDate").textContent =
            new Date().toLocaleDateString("en-PH", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric"
            });

        // =====================================
        // REFRESH PAGE DATA
        // =====================================

        function refreshPage() {
            renderSummary();

            const selectedDate =
                document.getElementById("historyDate").value;

            renderSavingsHistory(selectedDate);
            renderEmergencyHistory();
        }

        // =====================================
        // INITIALIZE
        // =====================================

        document.getElementById("regularSavingsDate").value =
            getLocalDate();

        document.getElementById("emergencyDate").value =
            getLocalDate();

        refreshPage();

    });
