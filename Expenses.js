
/* =====================================
   JAYTRACKS - EXPENSES JAVASCRIPT
===================================== */

document.addEventListener("DOMContentLoaded", () => {

    const SESSION_KEY = "jayTracksSession";
    const EXPENSE_KEY = "jayTracksDailyHistory";

    /* =====================================
       ELEMENTS
    ===================================== */

    const expenseForm = document.getElementById("expenseForm");
    const expenseName = document.getElementById("expenseName");
    const expenseCategory = document.getElementById("expenseCategory");
    const expenseAmount = document.getElementById("expenseAmount");
    const expenseDate = document.getElementById("expenseDate");
    const expenseNote = document.getElementById("expenseNote");

    const expenseMessage = document.getElementById("expenseMessage");

    const todayExpenses = document.getElementById("todayExpenses");
    const monthlyExpenses = document.getElementById("monthlyExpenses");
    const totalRecords = document.getElementById("totalRecords");

    const historyDate = document.getElementById("historyDate");
    const filteredTotal = document.getElementById("filteredTotal");
    const expenseHistory = document.getElementById("expenseHistory");

    const saveExpenseBtn = document.getElementById("saveExpenseBtn");

    /* =====================================
       CURRENCY FORMAT
    ===================================== */

    function peso(amount) {
        return "₱" + Number(amount || 0).toLocaleString("en-PH", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function getAmount(value) {

        if (typeof value === "number") {
            return value;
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

    /* =====================================
       DATE HELPERS
    ===================================== */

    function getTodayKey() {

        const now = new Date();

        return (
            now.getFullYear() + "-" +
            String(now.getMonth() + 1).padStart(2, "0") + "-" +
            String(now.getDate()).padStart(2, "0")
        );
    }

    function formatDate(dateString) {

        if (!dateString) return "";

        const date = new Date(dateString + "T00:00:00");

        if (isNaN(date.getTime())) return dateString;

        return date.toLocaleDateString("en-PH", {
            month: "short",
            day: "numeric",
            year: "numeric"
        });
    }

    /* =====================================
       STORAGE
    ===================================== */

    function loadHistory() {

        try {

            const saved = localStorage.getItem(EXPENSE_KEY);

            if (saved) {
                return convertHistory(JSON.parse(saved));
            }

            const sessionSaved = sessionStorage.getItem(EXPENSE_KEY);

            if (sessionSaved) {
                return convertHistory(JSON.parse(sessionSaved));
            }

        } catch (error) {
            console.error("Expense loading error:", error);
        }

        return {};
    }

    function convertHistory(data) {

        if (!Array.isArray(data)) {
            return data && typeof data === "object" ? data : {};
        }

        const converted = {};

        data.forEach(record => {

            const date = record.date || record.createdAt;

            if (date) {
                converted[date] = record;
            }

        });

        return converted;
    }

    let history = loadHistory();

    function saveHistory() {

        try {

            localStorage.setItem(
                EXPENSE_KEY,
                JSON.stringify(history)
            );

            return true;

        } catch (error) {

            console.error("Expense saving error:", error);

            return false;
        }
    }

    function getRecord(date) {

        if (!history[date]) {

            history[date] = {
                budget: 0,
                expenses: [],
                savings: []
            };

        }

        if (!Array.isArray(history[date].expenses)) {
            history[date].expenses = [];
        }

        if (!Array.isArray(history[date].savings)) {
            history[date].savings = [];
        }

        return history[date];
    }

    /* =====================================
       USER SESSION
    ===================================== */

    function getStorage(key) {

        try {

            const local = localStorage.getItem(key);

            if (local) return JSON.parse(local);

            const session = sessionStorage.getItem(key);

            if (session) return JSON.parse(session);

        } catch (error) {

            console.error("Session loading error:", error);

        }

        return null;
    }

    const session = getStorage(SESSION_KEY);

    if (!session) {
        window.location.href = "Login.html";
        return;
    }

    const user = session.user || session;

    document.getElementById("sidebarUserName").textContent =
        user.name || user.fullName || user.username || "User";

    /* =====================================
       SIDEBAR
    ===================================== */

    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebarOverlay");
    const menuBtn = document.getElementById("menuBtn");
    const closeBtn = document.getElementById("closeSidebar");
    const logoutBtn = document.getElementById("logoutBtn");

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

    logoutBtn.addEventListener("click", () => {

        localStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY);

        window.location.href = "Login.html";

    });

    /* =====================================
       CURRENT DATE
    ===================================== */

    document.getElementById("currentDate").textContent =
        new Date().toLocaleDateString("en-PH", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric"
        });

    expenseDate.value = getTodayKey();

    /* =====================================
       GET EXPENSE DATA
    ===================================== */

    function getAllExpenses() {

        const expenses = [];

        Object.entries(history).forEach(([date, record]) => {

            if (!record || !Array.isArray(record.expenses)) {
                return;
            }

            record.expenses.forEach((expense, index) => {

                expenses.push({
                    ...expense,
                    amount: getAmount(expense),
                    date: expense.date || date,
                    recordDate: date,
                    index
                });

            });

        });

        return expenses;
    }

    /* =====================================
       SUMMARY
    ===================================== */

    function renderSummary() {

        const expenses = getAllExpenses();

        const today = getTodayKey();

        const now = new Date();

        const currentMonth =
            now.getFullYear() + "-" +
            String(now.getMonth() + 1).padStart(2, "0");

        const todayTotal = expenses
            .filter(expense => expense.recordDate === today)
            .reduce((sum, expense) => sum + expense.amount, 0);

        const monthTotal = expenses
            .filter(expense => expense.recordDate.startsWith(currentMonth))
            .reduce((sum, expense) => sum + expense.amount, 0);

        todayExpenses.textContent = peso(todayTotal);

        monthlyExpenses.textContent = peso(monthTotal);

        totalRecords.textContent = expenses.length;

    }

    /* =====================================
       ADD EXPENSE
    ===================================== */

    expenseForm.addEventListener("submit", event => {

        event.preventDefault();

        const name = expenseName.value.trim();
        const category = expenseCategory.value;
        const amount = Number(expenseAmount.value);
        const date = expenseDate.value;
        const note = expenseNote.value.trim();

        if (!name || !category || !date ||
            !Number.isFinite(amount) || amount <= 0) {

            expenseMessage.textContent =
                "Please complete all required fields.";

            expenseMessage.style.color = "#f87171";

            return;
        }

        saveExpenseBtn.disabled = true;
        saveExpenseBtn.textContent = "Saving...";

        const record = getRecord(date);

        const newExpense = {
            id: Date.now().toString(),
            name,
            category,
            amount,
            date,
            note,
            createdAt: new Date().toISOString()
        };

        record.expenses.push(newExpense);

        if (!saveHistory()) {

            record.expenses.pop();

            expenseMessage.textContent =
                "Unable to save expense. Please try again.";

            expenseMessage.style.color = "#f87171";

            saveExpenseBtn.disabled = false;
            saveExpenseBtn.textContent = "Save Expense";

            return;
        }

        expenseForm.reset();
        expenseDate.value = getTodayKey();

        expenseMessage.textContent =
            "Expense saved successfully!";

        expenseMessage.style.color = "#4ade80";

        saveExpenseBtn.disabled = false;
        saveExpenseBtn.textContent = "Save Expense";

        renderSummary();
        renderHistory();

    });

    /* =====================================
       EXPENSE HISTORY
    ===================================== */

    function renderHistory() {

        const expenses = getAllExpenses();

        const selectedDate = historyDate.value;

        const filteredExpenses = expenses
            .filter(expense => {

                return !selectedDate ||
                    expense.recordDate === selectedDate;

            })
            .sort((a, b) => {

                return new Date(b.createdAt || b.date) -
                    new Date(a.createdAt || a.date);

            });

        const total = filteredExpenses.reduce(
            (sum, expense) => sum + expense.amount,
            0
        );

        filteredTotal.textContent = peso(total);

        if (filteredExpenses.length === 0) {

            expenseHistory.innerHTML = `
                <p class="empty-message">
                    No expenses recorded yet.
                </p>
            `;

            return;
        }

        const icons = {
            Food: "🍔",
            Transportation: "🚌",
            "School Expenses": "🎓",
            Bills: "🧾",
            Personal: "👤",
            Shopping: "🛍️",
            Other: "📦"
        };

        expenseHistory.innerHTML = filteredExpenses.map(expense => {

            return `
                <div class="expense-item">

                    <div class="expense-left">

                        <div class="expense-icon">
                            ${icons[expense.category] || "💸"}
                        </div>

                        <div class="expense-details">

                            <h3>${escapeHTML(expense.name || "Expense")}</h3>

                            <p>
                                ${escapeHTML(expense.category || "Other")}
                                • ${formatDate(expense.recordDate)}
                            </p>

                            ${expense.note ? `
                                <p>${escapeHTML(expense.note)}</p>
                            ` : ""}

                        </div>

                    </div>

                    <div class="expense-right">

                        <span class="expense-amount">
                            -${peso(expense.amount)}
                        </span>

                        <button
                            type="button"
                            class="delete-expense-btn"
                            data-date="${expense.recordDate}"
                            data-index="${expense.index}"
                            aria-label="Delete expense"
                            title="Delete expense"
                        >
                            ✕
                        </button>

                    </div>

                </div>
            `;

        }).join("");

    }

    /* =====================================
       DELETE EXPENSE
    ===================================== */

    expenseHistory.addEventListener("click", event => {

        const button = event.target.closest(".delete-expense-btn");

        if (!button) return;

        const date = button.dataset.date;
        const index = Number(button.dataset.index);

        if (!history[date] ||
            !Array.isArray(history[date].expenses)) {
            return;
        }

        const deletedExpense = history[date].expenses[index];

        if (!deletedExpense) return;

        history[date].expenses.splice(index, 1);

        if (!saveHistory()) {

            history[date].expenses.splice(index, 0, deletedExpense);

            alert("Unable to delete expense. Please try again.");

            return;
        }

        renderSummary();
        renderHistory();

    });

    /* =====================================
       FILTER BY DATE
    ===================================== */

    historyDate.addEventListener("change", renderHistory);

    /* =====================================
       HTML SECURITY
    ===================================== */

    function escapeHTML(value) {

        return String(value).replace(/[&<>"']/g, character => ({

            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"

        })[character]);

    }

    /* =====================================
       INITIALIZE
    ===================================== */

    renderSummary();
    renderHistory();

});
