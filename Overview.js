/* =====================================
   JAYTRACKS - OVERVIEW JAVASCRIPT
===================================== */

document.addEventListener("DOMContentLoaded", () => {

    const SESSION_KEY = "jayTracksSession";
    const EXPENSE_KEY = "jayTracksDailyHistory";
    const EMERGENCY_KEY = "jayTracksEmergencyFund";
    const INCOME_HISTORY_KEY = "jayTracksIncomeHistory";

    /* =====================================
       CURRENCY AND STORAGE HELPERS
    ===================================== */

    const peso = amount =>
        "₱" + Number(amount || 0).toLocaleString("en-PH", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

    function getAmount(value) {
        if (typeof value === "number") return value;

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

    function getStorage(key) {
        try {
            const local = localStorage.getItem(key);
            if (local) return JSON.parse(local);

            const session = sessionStorage.getItem(key);
            if (session) return JSON.parse(session);
        } catch (error) {
            console.error("Storage reading error:", error);
        }

        return null;
    }

    function convertHistory(data) {
        if (!Array.isArray(data)) {
            return data && typeof data === "object" ? data : {};
        }

        const converted = {};

        data.forEach(record => {
            const date = record.date || record.createdAt;
            if (date) converted[date] = record;
        });

        return converted;
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    function getTodayKey() {
        const now = new Date();

        return (
            now.getFullYear() + "-" +
            String(now.getMonth() + 1).padStart(2, "0") + "-" +
            String(now.getDate()).padStart(2, "0")
        );
    }

    function getDate(dateString) {
        if (!dateString) return null;

        const date = /^\d{4}-\d{2}-\d{2}$/.test(String(dateString))
            ? new Date(dateString + "T00:00:00")
            : new Date(dateString);

        return isNaN(date.getTime()) ? null : date;
    }

    function formatDate(dateString) {
        const date = getDate(dateString);

        if (!date) return String(dateString || "");

        return date.toLocaleDateString("en-PH", {
            month: "short",
            day: "numeric",
            year: "numeric"
        });
    }

    function makeId() {
        if (window.crypto && typeof window.crypto.randomUUID === "function") {
            return window.crypto.randomUUID();
        }

        return Date.now().toString() +
            Math.random().toString(36).slice(2);
    }

    /* =====================================
       USER SESSION
    ===================================== */

    const session = getStorage(SESSION_KEY);

    if (!session) {
        window.location.href = "Login.html";
        return;
    }

    const user = session.user || session;
    const userName =
        user.name || user.fullName || user.username || "User";

    document.getElementById("sidebarUserName").textContent = userName;

    /* =====================================
       SIDEBAR
    ===================================== */

    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebarOverlay");
    const menuBtn = document.getElementById("menuBtn");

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

    document.getElementById("closeSidebar")
        .addEventListener("click", closeSidebar);

    overlay.addEventListener("click", closeSidebar);

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") closeSidebar();
    });

    document.querySelectorAll(".nav-link").forEach(link => {
        link.addEventListener("click", closeSidebar);
    });

    document.getElementById("logoutBtn").addEventListener("click", () => {
        localStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY);
        window.location.href = "Login.html";
    });

    /* =====================================
       DATE
    ===================================== */

    document.getElementById("currentDate").textContent =
        new Date().toLocaleDateString("en-PH", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric"
        });

    /* =====================================
       LOAD FINANCIAL HISTORY
    ===================================== */

    let history = convertHistory(getStorage(EXPENSE_KEY) || {});

    function getIncomeHistory() {
        const data = getStorage(INCOME_HISTORY_KEY);
        return Array.isArray(data) ? data : [];
    }

    function saveIncomeHistory(data) {
        localStorage.setItem(
            INCOME_HISTORY_KEY,
            JSON.stringify(data)
        );
    }

    let incomeRecords = getIncomeHistory();

    /* =====================================
       ADD INCOME / ALLOWANCE
    ===================================== */

    const incomeForm = document.getElementById("incomeForm");
    const incomeAmount = document.getElementById("incomeAmount");
    const incomeMessage = document.getElementById("incomeMessage");
    const incomePeriod = document.getElementById("incomePeriod");
    const incomeHistoryList = document.getElementById("incomeHistoryList");

    let selectedIncomePeriod = "Daily";

    /* PERIOD SELECTION */

    document.querySelectorAll(".period-btn").forEach(button => {
        button.addEventListener("click", () => {

            document.querySelectorAll(".period-btn").forEach(item => {
                item.classList.remove("active");
                item.setAttribute("aria-pressed", "false");
            });

            button.classList.add("active");
            button.setAttribute("aria-pressed", "true");

            selectedIncomePeriod = button.dataset.period;
            incomePeriod.value = selectedIncomePeriod;
        });
    });

    /* RENDER INCOME HISTORY */

    function renderIncomeHistory() {
        incomeRecords = getIncomeHistory();

        if (!incomeRecords.length) {
            incomeHistoryList.innerHTML = `
                <p class="empty-message">No income records yet.</p>
            `;
            return;
        }

        const sortedRecords = incomeRecords
            .slice()
            .sort((a, b) => {
                const dateDifference =
                    new Date(b.date) - new Date(a.date);

                if (dateDifference !== 0) return dateDifference;

                return String(b.id).localeCompare(String(a.id));
            });

        incomeHistoryList.innerHTML = sortedRecords.map(item => {

            const safeId = escapeHTML(item.id);
            const safePeriod = escapeHTML(item.period || "Income");
            const safeDate = escapeHTML(formatDate(item.date));

            return `
                <div class="income-history-item">

                    <div class="income-history-details">
                        <h4>${safePeriod} Income</h4>
                        <p>${safeDate}</p>
                    </div>

                    <div class="income-history-actions">

                        <span class="income-history-amount">
                            ${peso(item.amount)}
                        </span>

                        <button
                            type="button"
                            class="delete-income-btn"
                            data-id="${safeId}">
                            Delete
                        </button>

                    </div>
                </div>
            `;
        }).join("");
    }

    /* SAVE INCOME */

    incomeForm.addEventListener("submit", event => {
        event.preventDefault();

        const amount = Number(incomeAmount.value);

        if (!Number.isFinite(amount) || amount <= 0) {
            incomeMessage.textContent =
                "Please enter a valid income amount.";

            incomeMessage.style.color = "#f87171";
            return;
        }

        const button = incomeForm.querySelector(
            "button[type='submit']"
        );

        button.disabled = true;
        button.textContent = "Saving...";

        try {
            const currentRecords = getIncomeHistory();

            const newRecord = {
                id: makeId(),
                amount: amount,
                period: selectedIncomePeriod,
                date: getTodayKey()
            };

            currentRecords.push(newRecord);

            saveIncomeHistory(currentRecords);

            incomeRecords = currentRecords;

            incomeAmount.value = "";

            incomeMessage.textContent =
                selectedIncomePeriod +
                " income saved successfully!";

            incomeMessage.style.color = "#4ade80";

            renderIncomeHistory();

            button.disabled = false;
            button.textContent = "Save Income";

            setTimeout(() => window.location.reload(), 500);

        } catch (error) {
            console.error("Income saving error:", error);

            incomeMessage.textContent =
                "Unable to save income. Please try again.";

            incomeMessage.style.color = "#f87171";

            button.disabled = false;
            button.textContent = "Save Income";
        }
    });

    /* DELETE INDIVIDUAL INCOME */

    incomeHistoryList.addEventListener("click", event => {

        const button = event.target.closest(".delete-income-btn");

        if (!button) return;

        const id = button.dataset.id;

        const confirmed = confirm(
            "Are you sure you want to delete this income record?"
        );

        if (!confirmed) return;

        try {
            const currentRecords = getIncomeHistory();

            const updatedRecords = currentRecords.filter(
                item => String(item.id) !== String(id)
            );

            saveIncomeHistory(updatedRecords);

            incomeRecords = updatedRecords;

            incomeMessage.textContent =
                "Income record deleted successfully.";

            incomeMessage.style.color = "#4ade80";

            renderIncomeHistory();

            setTimeout(() => window.location.reload(), 500);

        } catch (error) {
            console.error("Income deletion error:", error);

            incomeMessage.textContent =
                "Unable to delete income. Please try again.";

            incomeMessage.style.color = "#f87171";
        }
    });

    renderIncomeHistory();

    /* =====================================
       RECORD HELPERS
    ===================================== */

    const records = Object.entries(history)
        .map(([date, record]) => ({
            date,
            record: record || {}
        }))
        .sort((a, b) => new Date(a.date) - new Date(b.date));

    function getRecordIncome(record) {
        return getAmount(record.budget ?? record.income ?? 0);
    }

    function getRecordExpenses(record) {
        return Array.isArray(record.expenses) ? record.expenses : [];
    }

    function getRecordSavings(record) {
        return Array.isArray(record.savings) ? record.savings : [];
    }

    function getEntryName(entry, fallback) {
        if (typeof entry === "string") return fallback;
        if (!entry || typeof entry !== "object") return fallback;

        return entry.category ||
            entry.name ||
            entry.title ||
            entry.description ||
            fallback;
    }

    function getEntryDate(entry, fallback) {
        if (entry && typeof entry === "object") {
            return entry.date || entry.createdAt || fallback;
        }

        return fallback;
    }

    /* =====================================
       EMERGENCY FUND
    ===================================== */

    function getEmergencyFundBalance() {
        const data = getStorage(EMERGENCY_KEY);

        if (!data || typeof data !== "object") return 0;

        return Math.max(0, getAmount(data.balance));
    }

    const emergencyBalance = getEmergencyFundBalance();

    /* =====================================
       FINANCIAL TOTALS
    ===================================== */

    let totalIncome = 0;
    let totalExpenses = 0;
    let totalSavings = 0;

    records.forEach(({ record }) => {

        totalIncome += getRecordIncome(record);

        getRecordExpenses(record).forEach(expense => {
            totalExpenses += getAmount(expense);
        });

        getRecordSavings(record).forEach(saving => {
            totalSavings += getAmount(saving);
        });
    });

    incomeRecords.forEach(item => {
        totalIncome += getAmount(item.amount);
    });

    const remainingBalance =
        totalIncome -
        totalExpenses -
        totalSavings -
        emergencyBalance;

    document.getElementById("totalIncome").textContent =
        peso(totalIncome);

    document.getElementById("totalExpenses").textContent =
        peso(totalExpenses);

    document.getElementById("totalSavings").textContent =
        peso(totalSavings);

    document.getElementById("remainingBalance").textContent =
        peso(remainingBalance);

    document.getElementById("totalEmergencyFunds").textContent =
        peso(emergencyBalance);

    /* =====================================
       BUDGET BREAKDOWN - 50 / 30 / 20
    ===================================== */

    function normalizeCategory(value) {
        return String(value || "")
            .trim()
            .toLowerCase()
            .replace(/[_-]/g, " ")
            .replace(/\s+/g, " ");
    }

    function updateBudgetCard(prefix, recommended, actual) {

        const recommendedElement = document.getElementById(
            prefix + "Recommended"
        );

        const actualElement = document.getElementById(
            prefix + "Actual"
        );

        const progressElement = document.getElementById(
            prefix + "Progress"
        );

        const statusElement = document.getElementById(
            prefix + "Status"
        );

        if (
            !recommendedElement ||
            !actualElement ||
            !progressElement ||
            !statusElement
        ) return;

        recommendedElement.textContent = peso(recommended);
        actualElement.textContent = peso(actual);

        const percentage = recommended > 0
            ? (actual / recommended) * 100
            : 0;

        progressElement.style.width =
            Math.min(percentage, 100) + "%";

        if (totalIncome <= 0) {
            statusElement.textContent = "No income recorded yet.";
            return;
        }

        if (actual > recommended) {
            statusElement.textContent =
                peso(actual - recommended) +
                " over the recommended amount.";
        } else {
            statusElement.textContent =
                peso(recommended - actual) +
                " remaining in this budget.";
        }
    }

    function renderBudgetBreakdown() {

        let needsActual = 0;
        let wantsActual = 0;
        let unclassifiedActual = 0;

        records.forEach(({ record }) => {

            getRecordExpenses(record).forEach(expense => {

                const category = normalizeCategory(
                    getEntryName(expense, "Other")
                );

                const amount = getAmount(expense);

                if (amount <= 0) return;

                if (
                    category === "transportation" ||
                    category === "food" ||
                    category === "school expenses"
                ) {
                    needsActual += amount;

                } else if (
                    category === "personal" ||
                    category === "other"
                ) {
                    wantsActual += amount;

                } else {
                    unclassifiedActual += amount;
                }
            });
        });

        const needsRecommended = totalIncome * 0.50;
        const wantsRecommended = totalIncome * 0.30;
        const savingsRecommended = totalIncome * 0.20;

        updateBudgetCard(
            "needs",
            needsRecommended,
            needsActual
        );

        updateBudgetCard(
            "wants",
            wantsRecommended,
            wantsActual
        );

        const savingsRecommendedElement =
            document.getElementById("budgetSavingsRecommended");

        const savingsActualElement =
            document.getElementById("budgetSavingsActual");

        const savingsProgressElement =
            document.getElementById("budgetSavingsProgress");

        const savingsStatusElement =
            document.getElementById("budgetSavingsStatus");

        if (
            savingsRecommendedElement &&
            savingsActualElement &&
            savingsProgressElement &&
            savingsStatusElement
        ) {
            savingsRecommendedElement.textContent =
                peso(savingsRecommended);

            savingsActualElement.textContent =
                peso(totalSavings);

            const savingsPercentage = savingsRecommended > 0
                ? (totalSavings / savingsRecommended) * 100
                : 0;

            savingsProgressElement.style.width =
                Math.min(savingsPercentage, 100) + "%";

            if (totalIncome <= 0) {
                savingsStatusElement.textContent =
                    "No income recorded yet.";

            } else if (totalSavings > savingsRecommended) {
                savingsStatusElement.textContent =
                    peso(totalSavings - savingsRecommended) +
                    " above the recommended savings amount.";

            } else {
                savingsStatusElement.textContent =
                    peso(savingsRecommended - totalSavings) +
                    " remaining to reach the recommended savings amount.";
            }
        }

        const unclassifiedElement =
            document.getElementById("budgetUnclassified");

        if (unclassifiedElement) {

            if (unclassifiedActual > 0) {
                unclassifiedElement.textContent =
                    "Unclassified expense categories: " +
                    peso(unclassifiedActual) +
                    ". These are not included in Needs or Wants.";

            } else {
                unclassifiedElement.textContent = "";
            }
        }
    }

    /* =====================================
       MONTHLY DATA
    ===================================== */

    const monthlyData = {};

    function getMonthlyData(year, month) {

        const key =
            `${year}-${String(month + 1).padStart(2, "0")}`;

        if (!monthlyData[key]) {
            monthlyData[key] = {
                income: 0,
                expenses: 0,
                savings: 0
            };
        }

        return monthlyData[key];
    }

    records.forEach(({ date, record }) => {

        const parsedDate = getDate(date);

        if (!parsedDate) return;

        const data = getMonthlyData(
            parsedDate.getFullYear(),
            parsedDate.getMonth()
        );

        data.income += getRecordIncome(record);

        getRecordExpenses(record).forEach(expense => {
            data.expenses += getAmount(expense);
        });

        getRecordSavings(record).forEach(saving => {
            data.savings += getAmount(saving);
        });
    });

    incomeRecords.forEach(item => {

        const parsedDate = getDate(item.date);

        if (!parsedDate) return;

        const data = getMonthlyData(
            parsedDate.getFullYear(),
            parsedDate.getMonth()
        );

        data.income += getAmount(item.amount);
    });

    /* =====================================
       CASH FLOW CHART
    ===================================== */

    function renderCashFlowChart() {

        const now = new Date();
        const months = [];

        for (let i = 5; i >= 0; i--) {

            const date = new Date(
                now.getFullYear(),
                now.getMonth() - i,
                1
            );

            const key =
                `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

            const data = monthlyData[key] || {
                income: 0,
                expenses: 0
            };

            months.push({
                label: date.toLocaleDateString("en-US", {
                    month: "short"
                }),
                income: data.income,
                expenses: data.expenses
            });
        }

        document.getElementById("chartMonths").innerHTML =
            months.map(month =>
                `<span>${month.label}</span>`
            ).join("");

        const maxValue = Math.max(
            1,
            ...months.map(month =>
                Math.max(month.income, month.expenses)
            )
        );

        const left = 15;
        const right = 685;
        const top = 15;
        const bottom = 195;

        const width = right - left;
        const height = bottom - top;

        function getPoints(property) {

            return months.map((month, index) => ({
                x: left + (width / 5) * index,
                y: bottom - (month[property] / maxValue) * height
            }));
        }

        const incomePoints = getPoints("income");
        const expensePoints = getPoints("expenses");

        const toPolyline = points =>
            points.map(point =>
                `${point.x},${point.y}`
            ).join(" ");

        const toArea = points => {

            const first = points[0];
            const last = points[points.length - 1];

            return `M ${first.x} ${bottom}
                L ${points.map(point =>
                    `${point.x} ${point.y}`
                ).join(" ")}
                L ${last.x} ${bottom} Z`;
        };

        document.getElementById("incomeLine")
            .setAttribute("points", toPolyline(incomePoints));

        document.getElementById("expenseLine")
            .setAttribute("points", toPolyline(expensePoints));

        document.getElementById("incomeArea")
            .setAttribute("d", toArea(incomePoints));

        document.getElementById("expenseArea")
            .setAttribute("d", toArea(expensePoints));

        const gridLines = [];

        for (let i = 0; i <= 4; i++) {

            const y = top + (height / 4) * i;

            gridLines.push(`
                <line x1="${left}" y1="${y}"
                    x2="${right}" y2="${y}"
                    class="chart-grid-line"/>
            `);
        }

        document.getElementById("chartGridLines").innerHTML =
            gridLines.join("");

        function renderPoints(points, className) {

            return points.map(point => `
                <circle cx="${point.x}" cy="${point.y}"
                    r="4" class="${className}"/>
            `).join("");
        }

        document.getElementById("incomePoints").innerHTML =
            renderPoints(incomePoints, "income-point");

        document.getElementById("expensePoints").innerHTML =
            renderPoints(expensePoints, "expense-point");
    }

    /* =====================================
       SAVINGS PROGRESS CHART
    ===================================== */

    function renderSavingsChart() {

        const year = new Date().getFullYear();

        document.getElementById("savingsChartYear").textContent = year;

        const months = [
            "Jan", "Feb", "Mar", "Apr", "May", "Jun",
            "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
        ];

        const savingsByMonth = Array(12).fill(0);

        records.forEach(({ date, record }) => {

            const parsedDate = getDate(date);

            if (!parsedDate || parsedDate.getFullYear() !== year) {
                return;
            }

            getRecordSavings(record).forEach(saving => {
                savingsByMonth[parsedDate.getMonth()] +=
                    getAmount(saving);
            });
        });

        const maxSavings = Math.max(1, ...savingsByMonth);

        const bars = savingsByMonth.map((amount, index) => {

            const height = amount > 0
                ? Math.max(4, (amount / maxSavings) * 110)
                : 0;

            return `
                <div class="savings-month">
                    <div class="savings-bar-area">

                        ${amount > 0
                            ? `<span class="savings-bar-value">${peso(amount)}</span>`
                            : ""}

                        <div class="savings-bar"
                            style="height:${height}px"
                            title="${months[index]}: ${peso(amount)}">
                        </div>

                    </div>
                </div>
            `;
        }).join("");

        const labels = months.map(month =>
            `<span class="savings-month-label">${month}</span>`
        ).join("");

        document.getElementById("savingsProgressChart").innerHTML = `
            <div class="savings-bars-row">${bars}</div>
            <div class="savings-labels-row">${labels}</div>
        `;
    }

    /* =====================================
       SPENDING DONUT CHART
    ===================================== */

    function renderSpendingChart() {

        const now = new Date();
        const categories = {};

        records.forEach(({ date, record }) => {

            const parsedDate = getDate(date);

            if (
                !parsedDate ||
                parsedDate.getFullYear() !== now.getFullYear() ||
                parsedDate.getMonth() !== now.getMonth()
            ) return;

            getRecordExpenses(record).forEach(expense => {

                const category = getEntryName(expense, "Other");
                const amount = getAmount(expense);

                categories[category] =
                    (categories[category] || 0) + amount;
            });
        });

        const entries = Object.entries(categories)
            .filter(([, amount]) => amount > 0)
            .sort((a, b) => b[1] - a[1]);

        const total = entries.reduce(
            (sum, [, amount]) => sum + amount,
            0
        );

        document.getElementById("donutTotal").textContent =
            peso(total);

        const donut = document.getElementById("spendingDonut");
        const legend = document.getElementById("spendingBreakdown");

        const colors = [
            "#10b981", "#f43f5e", "#3b82f6", "#f59e0b",
            "#8b5cf6", "#06b6d4", "#ec4899", "#84cc16"
        ];

        if (total <= 0) {

            donut.style.background =
                "conic-gradient(#334155 0deg 360deg)";

            legend.innerHTML =
                `<p class="empty-message">No spending records yet.</p>`;

            return;
        }

        let currentDegree = 0;

        const gradients = entries.map(([category, amount], index) => {

            const percentage = (amount / total) * 360;

            const start = currentDegree;
            const end = currentDegree + percentage;

            currentDegree = end;

            return `${colors[index % colors.length]} ${start}deg ${end}deg`;
        });

        donut.style.background =
            `conic-gradient(${gradients.join(",")})`;

        legend.innerHTML = entries.map(([category, amount], index) => `
            <div class="donut-legend-item">

                <div class="donut-category">
                    <span class="donut-color"
                        style="background:${colors[index % colors.length]}">
                    </span>

                    <span class="donut-category-name">
                        ${escapeHTML(category)}
                    </span>
                </div>

                <span class="donut-value">
                    ${peso(amount)}
                </span>

            </div>
        `).join("");
    }

    /* =====================================
       RECENT TRANSACTIONS
       ORIGINAL BEHAVIOR PRESERVED
    ===================================== */

    function renderRecentTransactions() {

        const transactions = [];

        records.forEach(({ date, record }) => {

            const income = getRecordIncome(record);

            if (income > 0) {
                transactions.push({
                    type: "income",
                    name: "Income",
                    amount: income,
                    date
                });
            }

            getRecordExpenses(record).forEach(expense => {

                transactions.push({
                    type: "expense",
                    name: getEntryName(expense, "Expense"),
                    amount: getAmount(expense),
                    date: getEntryDate(expense, date)
                });
            });

            getRecordSavings(record).forEach(saving => {

                transactions.push({
                    type: "savings",
                    name: getEntryName(saving, "Savings"),
                    amount: getAmount(saving),
                    date: getEntryDate(saving, date)
                });
            });
        });

        const emergencyData = getStorage(EMERGENCY_KEY);

        if (
            emergencyData &&
            Array.isArray(emergencyData.contributions)
        ) {
            emergencyData.contributions.forEach(contribution => {

                transactions.push({
                    type: "savings",
                    name: "Emergency Fund Contribution",
                    amount: getAmount(contribution),
                    date: getEntryDate(contribution, "")
                });
            });
        }

        transactions.sort((a, b) =>
            new Date(b.date) - new Date(a.date)
        );

        /* Keep original behavior: show only one transaction */

        const recent = transactions.slice(0, 1);

        const container =
            document.getElementById("recentTransactions");

        if (recent.length === 0) {

            container.innerHTML = `
                <p class="empty-message">
                    No recent transactions to display yet.
                </p>
            `;

            return;
        }

        const icons = {
            income: "💰",
            expense: "💸",
            savings: "🐷"
        };

        container.innerHTML = recent.map(transaction => {

            const date = getDate(transaction.date);

            const formattedDate = date
                ? date.toLocaleDateString("en-PH", {
                    month: "short",
                    day: "numeric",
                    year: "numeric"
                })
                : transaction.date;

            const sign =
                transaction.type === "expense" ? "-" : "+";

            return `
                <div class="transaction-item">

                    <div class="transaction-left">

                        <div class="transaction-icon">
                            ${icons[transaction.type]}
                        </div>

                        <div class="transaction-details">
                            <h4>${escapeHTML(transaction.name)}</h4>
                            <p>${escapeHTML(String(formattedDate))}</p>
                        </div>

                    </div>

                    <span class="transaction-amount ${transaction.type}">
                        ${sign}${peso(transaction.amount)}
                    </span>

                </div>
            `;
        }).join("");
    }

    /* =====================================
       RECENT HISTORY MODAL
    ===================================== */

    const historyModal = document.getElementById("recentHistoryModal");
    const historyList = document.getElementById("recentHistoryList");
    const openHistoryButton = document.getElementById("openRecentHistory");
    const closeHistoryButton = document.getElementById("closeRecentHistory");

    function openHistoryModal() {
        renderAllHistory();

        historyModal.classList.add("show");
        historyModal.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
    }

    function closeHistoryModal() {
        historyModal.classList.remove("show");
        historyModal.setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";
    }

    openHistoryButton.addEventListener("click", openHistoryModal);
    closeHistoryButton.addEventListener("click", closeHistoryModal);

    historyModal.addEventListener("click", event => {
        if (event.target === historyModal) {
            closeHistoryModal();
        }
    });

    document.addEventListener("keydown", event => {
        if (
            event.key === "Escape" &&
            historyModal.classList.contains("show")
        ) {
            closeHistoryModal();
        }
    });

    function getExpenseDisplayName(expense) {
        if (typeof expense === "string") return expense;

        if (!expense || typeof expense !== "object") {
            return "Expense";
        }

        return expense.name ||
            expense.title ||
            expense.description ||
            expense.category ||
            "Expense";
    }

    function getExpenseCategory(expense) {
        if (typeof expense === "string") return "Uncategorized";

        if (!expense || typeof expense !== "object") {
            return "Uncategorized";
        }

        return expense.category || "Uncategorized";
    }

    function renderAllHistory() {

        const transactions = [];

        // Individual income records
        getIncomeHistory().forEach(item => {

            transactions.push({
                id: String(item.id),
                source: "income",
                name: (item.period || "Income") + " Income",
                category: item.period || "Income",
                amount: getAmount(item.amount),
                date: item.date
            });
        });

        // Daily allowance and expense records
        const currentHistory = convertHistory(
            getStorage(EXPENSE_KEY) || {}
        );

        Object.entries(currentHistory).forEach(([date, record]) => {

            if (!record) return;

            const dailyIncome = getAmount(
                record.budget ?? record.income ?? 0
            );

            if (dailyIncome > 0) {
                transactions.push({
                    id: "legacy-income-" + date,
                    source: "legacy-income",
                    name: "Daily Allowance / Income",
                    category: "Daily Allowance",
                    amount: dailyIncome,
                    date: date
                });
            }

            const expenses = Array.isArray(record.expenses)
                ? record.expenses
                : [];

            expenses.forEach((expense, index) => {

                transactions.push({
                    id: "expense-" + date + "-" + index,
                    source: "expense",
                    name: getExpenseDisplayName(expense),
                    category: getExpenseCategory(expense),
                    amount: getAmount(expense),
                    date: getEntryDate(expense, date),
                    recordDate: date,
                    index: index
                });
            });
        });

        transactions.sort((a, b) => {
            const dateDifference =
                new Date(b.date) - new Date(a.date);

            if (dateDifference !== 0) return dateDifference;

            return String(b.id).localeCompare(String(a.id));
        });

        if (!transactions.length) {
            historyList.innerHTML = `
                <p class="empty-message">
                    No income or expense records yet.
                </p>
            `;
            return;
        }

        historyList.innerHTML = transactions.map(item => `
            <div class="history-row">

                <div class="history-row-info">
                    <strong>${escapeHTML(item.name)}</strong>

                    <small>
                        Category: ${escapeHTML(item.category)}
                    </small>

                    <small>
                        Date: ${escapeHTML(formatDate(item.date))}
                    </small>
                </div>

                <span class="history-row-amount ${item.source === "expense" ? "expense" : "income"}">
                    ${item.source === "expense" ? "-" : "+"}${peso(item.amount)}
                </span>

                <button
                    type="button"
                    class="history-delete-btn"
                    data-source="${escapeHTML(item.source)}"
                    data-id="${escapeHTML(item.id)}"
                    data-date="${escapeHTML(item.recordDate || "")}"
                    data-index="${item.index ?? ""}">
                    Delete
                </button>

            </div>
        `).join("");
    }

    /* =====================================
       DELETE HISTORY RECORDS
    ===================================== */

    historyList.addEventListener("click", event => {

        const button = event.target.closest(".history-delete-btn");

        if (!button) return;

        const source = button.dataset.source;

        if (!confirm("Are you sure you want to delete this record?")) {
            return;
        }

        try {

            // Delete individual income
            if (source === "income") {

                const updatedIncome = getIncomeHistory().filter(item =>
                    String(item.id) !== String(button.dataset.id)
                );

                saveIncomeHistory(updatedIncome);
            }

            // Delete old daily allowance / income
            else if (source === "legacy-income") {

                const updatedHistory = convertHistory(
                    getStorage(EXPENSE_KEY) || {}
                );

                const date = button.dataset.id.replace(
                    "legacy-income-", ""
                );

                if (updatedHistory[date]) {
                    updatedHistory[date].budget = 0;

                    if ("income" in updatedHistory[date]) {
                        updatedHistory[date].income = 0;
                    }
                }

                localStorage.setItem(
                    EXPENSE_KEY,
                    JSON.stringify(updatedHistory)
                );
            }

            // Delete expense
            else if (source === "expense") {

                const updatedHistory = convertHistory(
                    getStorage(EXPENSE_KEY) || {}
                );

                const date = button.dataset.date;
                const index = Number(button.dataset.index);

                if (
                    !updatedHistory[date] ||
                    !Array.isArray(updatedHistory[date].expenses) ||
                    !Number.isInteger(index) ||
                    index < 0 ||
                    index >= updatedHistory[date].expenses.length
                ) {
                    alert("This expense record could not be found.");
                    return;
                }

                updatedHistory[date].expenses.splice(index, 1);

                localStorage.setItem(
                    EXPENSE_KEY,
                    JSON.stringify(updatedHistory)
                );
            }

            closeHistoryModal();

            // Refresh dashboard totals and charts
            window.location.reload();

        } catch (error) {
            console.error("History deletion error:", error);
            alert("Unable to delete this record. Please try again.");
        }
    });

    /* =====================================
       INITIALIZE DASHBOARD
    ===================================== */

    renderBudgetBreakdown();
    renderCashFlowChart();
    renderSavingsChart();
    renderSpendingChart();
    renderRecentTransactions();

});