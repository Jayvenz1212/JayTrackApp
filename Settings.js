
/* =====================================
   JAYTRACKS - SETTINGS JAVASCRIPT
===================================== */

document.addEventListener("DOMContentLoaded", () => {

    const SESSION_KEY = "jayTracksSession";
    const EXPENSE_KEY = "jayTracksDailyHistory";
    const EMERGENCY_KEY = "jayTracksEmergencyFund";
    const SETTINGS_KEY = "jayTracksSettings";

    /* =====================================
       ELEMENTS
    ===================================== */

    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebarOverlay");
    const menuBtn = document.getElementById("menuBtn");
    const closeBtn = document.getElementById("closeSidebar");
    const logoutBtn = document.getElementById("logoutBtn");

    const confirmDelete = document.getElementById("confirmDelete");
    const welcomeMessage = document.getElementById("welcomeMessage");
    const saveSettingsBtn = document.getElementById("saveSettingsBtn");

    const settingsMessage = document.getElementById("settingsMessage");
    const backupMessage = document.getElementById("backupMessage");
    const dangerMessage = document.getElementById("dangerMessage");

    const exportBtn = document.getElementById("exportBtn");
    const importBtn = document.getElementById("importBtn");
    const importFile = document.getElementById("importFile");
    const clearDataBtn = document.getElementById("clearDataBtn");

    /* =====================================
       STORAGE HELPERS
    ===================================== */

    function getStorage(key) {

        try {

            const local = localStorage.getItem(key);

            if (local) {
                return JSON.parse(local);
            }

            const session = sessionStorage.getItem(key);

            if (session) {
                return JSON.parse(session);
            }

        } catch (error) {

            console.error("Storage reading error:", error);

        }

        return null;
    }

    function loadSettings() {

        try {

            const saved = localStorage.getItem(SETTINGS_KEY);

            if (saved) {
                return JSON.parse(saved);
            }

        } catch (error) {

            console.error("Settings loading error:", error);

        }

        return {
            confirmBeforeDelete: true,
            showWelcomeMessage: true
        };
    }

    let appSettings = loadSettings();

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
        user.name ||
        user.fullName ||
        user.username ||
        "User";

    const userEmail =
        user.email ||
        user.emailAddress ||
        "No email available";

    document.getElementById("sidebarUserName").textContent =
        userName;

    document.getElementById("accountName").textContent =
        userName;

    document.getElementById("accountEmail").textContent =
        userEmail;

    /* =====================================
       SIDEBAR
    ===================================== */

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

    /* =====================================
       LOAD PREFERENCES
    ===================================== */

    confirmDelete.checked =
        appSettings.confirmBeforeDelete !== false;

    welcomeMessage.checked =
        appSettings.showWelcomeMessage !== false;

    /* =====================================
       SAVE PREFERENCES
    ===================================== */

    saveSettingsBtn.addEventListener("click", () => {

        appSettings = {
            confirmBeforeDelete: confirmDelete.checked,
            showWelcomeMessage: welcomeMessage.checked
        };

        try {

            localStorage.setItem(
                SETTINGS_KEY,
                JSON.stringify(appSettings)
            );

            settingsMessage.textContent =
                "Your preferences have been saved successfully.";

            settingsMessage.style.color = "#4ade80";

        } catch (error) {

            console.error("Settings saving error:", error);

            settingsMessage.textContent =
                "Unable to save your preferences.";

            settingsMessage.style.color = "#f87171";

        }

    });

    /* =====================================
       EXPORT BACKUP
    ===================================== */

    exportBtn.addEventListener("click", () => {

        try {

            const backup = {
                app: "JayTracks",
                version: "1.0",
                exportedAt: new Date().toISOString(),

                data: {
                    expenses: getStorage(EXPENSE_KEY) || {},
                    emergencyFund: getStorage(EMERGENCY_KEY) || null,
                    settings: loadSettings()
                }
            };

            const json = JSON.stringify(backup, null, 2);

            const blob = new Blob(
                [json],
                { type: "application/json" }
            );

            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");

            const date = new Date().toISOString().slice(0, 10);

            link.href = url;
            link.download = `JayTracks-Backup-${date}.json`;

            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(url);

            backupMessage.textContent =
                "Your backup has been downloaded successfully.";

            backupMessage.style.color = "#4ade80";

        } catch (error) {

            console.error("Backup export error:", error);

            backupMessage.textContent =
                "Unable to export your data.";

            backupMessage.style.color = "#f87171";

        }

    });

    /* =====================================
       IMPORT BACKUP - OPEN FILE
    ===================================== */

    importBtn.addEventListener("click", () => {

        importFile.click();

    });

    /* =====================================
       IMPORT BACKUP - READ FILE
    ===================================== */

    importFile.addEventListener("change", async () => {

        const file = importFile.files[0];

        if (!file) return;

        try {

            const content = await file.text();

            const backup = JSON.parse(content);

            if (
                backup.app !== "JayTracks" ||
                !backup.data ||
                typeof backup.data !== "object"
            ) {

                throw new Error("Invalid JayTracks backup file.");

            }

            if (
                !Object.prototype.hasOwnProperty.call(
                    backup.data,
                    "expenses"
                ) ||
                !Object.prototype.hasOwnProperty.call(
                    backup.data,
                    "emergencyFund"
                ) ||
                !Object.prototype.hasOwnProperty.call(
                    backup.data,
                    "settings"
                )
            ) {

                throw new Error("Backup is missing required data.");

            }

            if (
                backup.data.expenses === null ||
                typeof backup.data.expenses !== "object"
            ) {

                throw new Error("Invalid expense backup data.");

            }

            const confirmed = confirm(
                "Import this backup?\n\n" +
                "Your current expense history, emergency fund, " +
                "and preferences will be replaced."
            );

            if (!confirmed) {
                importFile.value = "";
                return;
            }

            localStorage.setItem(
                EXPENSE_KEY,
                JSON.stringify(backup.data.expenses)
            );

            if (backup.data.emergencyFund === null) {

                localStorage.removeItem(EMERGENCY_KEY);

            } else {

                localStorage.setItem(
                    EMERGENCY_KEY,
                    JSON.stringify(backup.data.emergencyFund)
                );

            }

            localStorage.setItem(
                SETTINGS_KEY,
                JSON.stringify(backup.data.settings)
            );

            backupMessage.textContent =
                "Backup restored successfully. Reloading JayTracks...";

            backupMessage.style.color = "#4ade80";

            setTimeout(() => {
                window.location.reload();
            }, 1000);

        } catch (error) {

            console.error("Backup import error:", error);

            backupMessage.textContent =
                "Import failed. Please select a valid JayTracks backup.";

            backupMessage.style.color = "#f87171";

        }

        importFile.value = "";

    });

    /* =====================================
       CLEAR FINANCIAL DATA
    ===================================== */

    clearDataBtn.addEventListener("click", () => {

        const confirmed = confirm(
            "Are you sure you want to clear your financial data?\n\n" +
            "This will permanently delete:\n" +
            "• All saved expense and income history\n" +
            "• Emergency fund information\n\n" +
            "Your login account will NOT be deleted.\n\n" +
            "Make sure you have exported a backup if you need one."
        );

        if (!confirmed) return;

        const secondConfirmation = confirm(
            "Final confirmation:\n\n" +
            "Your financial records on this device will be deleted. Continue?"
        );

        if (!secondConfirmation) return;

        try {

            localStorage.removeItem(EXPENSE_KEY);
            localStorage.removeItem(EMERGENCY_KEY);

            dangerMessage.textContent =
                "Financial data cleared successfully.";

            dangerMessage.style.color = "#4ade80";

        } catch (error) {

            console.error("Data clearing error:", error);

            dangerMessage.textContent =
                "Unable to clear your financial data.";

            dangerMessage.style.color = "#f87171";

        }

    });

});
