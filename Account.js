
/* =====================================
   JAYTRACKS - MANAGE ACCOUNT
===================================== */

document.addEventListener("DOMContentLoaded", () => {

    const SESSION_KEY = "jayTracksSession";
    const ACCOUNTS_KEY = "jayTracksAccounts";
    const REMEMBERED_EMAIL_KEY = "jayTracksRememberedEmail";
    const PERSONAL_KEY = "jayTracksPersonalSettings";
    const LANGUAGE_KEY = "jayTracksLanguageSettings";

    const $ = id => document.getElementById(id);

    /* =====================================
       SESSION
    ===================================== */

    function getSession() {
        try {
            const saved =
                localStorage.getItem(SESSION_KEY) ||
                sessionStorage.getItem(SESSION_KEY);

            return saved ? JSON.parse(saved) : null;
        } catch (error) {
            return null;
        }
    }

    let session = getSession();

    if (!session || !session.email) {
        window.location.href = "Login.html";
        return;
    }

    function getAccounts() {
        try {
            const accounts = JSON.parse(
                localStorage.getItem(ACCOUNTS_KEY) || "[]"
            );

            return Array.isArray(accounts) ? accounts : [];
        } catch (error) {
            return [];
        }
    }

    function saveAccounts(accounts) {
        localStorage.setItem(
            ACCOUNTS_KEY,
            JSON.stringify(accounts)
        );
    }

    function updateSession(updatedSession) {
        if (localStorage.getItem(SESSION_KEY)) {
            localStorage.setItem(
                SESSION_KEY,
                JSON.stringify(updatedSession)
            );
        } else {
            sessionStorage.setItem(
                SESSION_KEY,
                JSON.stringify(updatedSession)
            );
        }

        session = updatedSession;
    }

    function getCurrentAccount() {
        return getAccounts().find(account =>
            String(account.email).toLowerCase() ===
            String(session.email).toLowerCase()
        );
    }

    let currentAccount = getCurrentAccount();

    /* =====================================
       MESSAGE FUNCTION
    ===================================== */

    function showMessage(element, message, success) {
        if (!element) return;

        element.textContent = message;

        element.className = success
            ? "message success-message"
            : "message error-message";
    }

    /* =====================================
       ACCOUNT INFORMATION
    ===================================== */

    function getInitials(name) {
        return (name || "U").trim().charAt(0).toUpperCase();
    }

    function loadAccountInformation() {

        currentAccount = getCurrentAccount();

        const name =
            currentAccount?.name ||
            session.name ||
            "User";

        const username =
            currentAccount?.username || "";

        const email =
            currentAccount?.email ||
            session.email;

        $("accountName").value = name;
        $("accountUsername").value = username;
        $("accountEmail").value = email;

        $("sidebarUserName").textContent = name;
        $("userAvatar").textContent = getInitials(name);
    }

    loadAccountInformation();

    /* =====================================
       CURRENT DATE
    ===================================== */

    $("currentDate").textContent =
        new Date().toLocaleDateString("en-PH", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric"
        });

    /* =====================================
       UPDATE ACCOUNT INFO
    ===================================== */

    $("profileForm").addEventListener("submit", event => {

        event.preventDefault();

        const name = $("accountName").value.trim();
        const username = $("accountUsername").value.trim();
        const email = $("accountEmail").value.trim().toLowerCase();

        const message = $("profileMessage");

        if (!name || !email) {
            showMessage(
                message,
                "Please complete your display name and email.",
                false
            );
            return;
        }

        const accounts = getAccounts();

        const oldEmail = String(session.email).toLowerCase();

        const accountIndex = accounts.findIndex(account =>
            String(account.email).toLowerCase() === oldEmail
        );

        if (accountIndex === -1) {
            showMessage(
                message,
                "Your account record could not be found.",
                false
            );
            return;
        }

        const duplicateEmail = accounts.some((account, index) =>
            index !== accountIndex &&
            String(account.email).toLowerCase() === email
        );

        if (duplicateEmail) {
            showMessage(
                message,
                "This email address is already registered.",
                false
            );
            return;
        }

        accounts[accountIndex].name = name;
        accounts[accountIndex].username = username;
        accounts[accountIndex].email = email;

        saveAccounts(accounts);

        updateSession({
            ...session,
            name,
            username,
            email
        });

        if (localStorage.getItem(REMEMBERED_EMAIL_KEY)) {
            localStorage.setItem(REMEMBERED_EMAIL_KEY, email);
        }

        loadAccountInformation();

        showMessage(
            message,
            "Account information updated successfully!",
            true
        );

    });

    /* =====================================
       CHANGE PASSWORD FORM
    ===================================== */

    const passwordForm = $("passwordForm");

    $("togglePasswordForm").addEventListener("click", () => {
        passwordForm.classList.toggle("hidden");

        $("togglePasswordForm").textContent =
            passwordForm.classList.contains("hidden")
                ? "Change"
                : "Close";
    });

    $("cancelPassword").addEventListener("click", () => {
        passwordForm.reset();
        passwordForm.classList.add("hidden");

        $("togglePasswordForm").textContent = "Change";

        $("passwordMessage").textContent = "";
    });

    /* =====================================
       UPDATE PASSWORD
    ===================================== */

    passwordForm.addEventListener("submit", event => {

        event.preventDefault();

        currentAccount = getCurrentAccount();

        const currentPassword = $("currentPassword").value;
        const newPassword = $("newPassword").value;
        const confirmPassword = $("confirmPassword").value;

        const message = $("passwordMessage");

        if (!currentAccount) {
            showMessage(
                message,
                "Account record not found.",
                false
            );
            return;
        }

        if (currentAccount.password !== currentPassword) {
            showMessage(
                message,
                "Your current password is incorrect.",
                false
            );
            return;
        }

        if (newPassword.length < 6) {
            showMessage(
                message,
                "Password must contain at least 6 characters.",
                false
            );
            return;
        }

        if (newPassword !== confirmPassword) {
            showMessage(
                message,
                "Your new passwords do not match.",
                false
            );
            return;
        }

        if (newPassword === currentPassword) {
            showMessage(
                message,
                "Please choose a different password.",
                false
            );
            return;
        }

        const accounts = getAccounts();

        const accountIndex = accounts.findIndex(account =>
            String(account.email).toLowerCase() ===
            String(session.email).toLowerCase()
        );

        if (accountIndex === -1) {
            showMessage(
                message,
                "Account record not found.",
                false
            );
            return;
        }

        accounts[accountIndex].password = newPassword;

        saveAccounts(accounts);

        passwordForm.reset();
        passwordForm.classList.add("hidden");

        $("togglePasswordForm").textContent = "Change";

        showMessage(
            message,
            "Password updated successfully!",
            true
        );

    });

    /* =====================================
       PERSONAL INFORMATION
    ===================================== */

    function loadPersonalInformation() {

        let personal = {};

        try {
            personal = JSON.parse(
                localStorage.getItem(PERSONAL_KEY) || "{}"
            );
        } catch (error) {
            personal = {};
        }

        $("ageGroup").value = personal.ageGroup || "";
        $("birthday").value = personal.birthday || "";
        $("accountLocation").value = personal.location || "";
        $("gender").value = personal.gender || "";
    }

    loadPersonalInformation();

    /* =====================================
       SAVE PERSONAL INFORMATION
    ===================================== */

    $("savePersonalBtn").addEventListener("click", () => {

        const birthday = $("birthday").value;

        // Prevent future birthdays.
        if (birthday && new Date(birthday + "T00:00:00") > new Date()) {
            showMessage(
                $("personalMessage"),
                "Birthday cannot be in the future.",
                false
            );
            return;
        }

        const personal = {
            ageGroup: $("ageGroup").value,
            birthday,
            location: $("accountLocation").value,
            gender: $("gender").value
        };

        localStorage.setItem(
            PERSONAL_KEY,
            JSON.stringify(personal)
        );

        showMessage(
            $("personalMessage"),
            "Personal information saved successfully!",
            true
        );

    });

    /* =====================================
       SAVE GENDER
    ===================================== */

    $("saveGenderBtn").addEventListener("click", () => {

        let personal = {};

        try {
            personal = JSON.parse(
                localStorage.getItem(PERSONAL_KEY) || "{}"
            );
        } catch (error) {
            personal = {};
        }

        personal.gender = $("gender").value;

        localStorage.setItem(
            PERSONAL_KEY,
            JSON.stringify(personal)
        );

        showMessage(
            $("genderMessage"),
            "Gender preference saved.",
            true
        );

    });

    /* =====================================
       LANGUAGE SETTINGS
    ===================================== */

    function loadLanguageSettings() {

        let settings = {};

        try {
            settings = JSON.parse(
                localStorage.getItem(LANGUAGE_KEY) || "{}"
            );
        } catch (error) {
            settings = {};
        }

        $("language").value =
            settings.language || "English (United States)";

        $("autoTranslations").checked =
            settings.autoTranslations === true;
    }

    loadLanguageSettings();

    /* =====================================
       SAVE LANGUAGE SETTINGS
    ===================================== */

    $("saveLanguageBtn").addEventListener("click", () => {

        const settings = {
            language: $("language").value,
            autoTranslations: $("autoTranslations").checked
        };

        localStorage.setItem(
            LANGUAGE_KEY,
            JSON.stringify(settings)
        );

        showMessage(
            $("languageMessage"),
            "Language settings saved successfully!",
            true
        );

    });

    /* =====================================
       DELETE ACCOUNT
    ===================================== */

    $("deleteAccountBtn").addEventListener("click", () => {

        if (!confirm(
            "Are you sure you want to delete your JayTracks account?"
        )) {
            return;
        }

        if (!confirm(
            "This permanently removes your login account from this browser. Continue?"
        )) {
            return;
        }

        const accounts = getAccounts();

        const updatedAccounts = accounts.filter(account =>
            String(account.email).toLowerCase() !==
            String(session.email).toLowerCase()
        );

        if (updatedAccounts.length === accounts.length) {
            showMessage(
                $("deleteMessage"),
                "Your account record could not be found.",
                false
            );
            return;
        }

        saveAccounts(updatedAccounts);

        localStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY);

        const rememberedEmail =
            localStorage.getItem(REMEMBERED_EMAIL_KEY);

        if (
            rememberedEmail &&
            rememberedEmail.toLowerCase() ===
            String(session.email).toLowerCase()
        ) {
            localStorage.removeItem(REMEMBERED_EMAIL_KEY);
        }

        // Remove this account's local personal preferences.
        localStorage.removeItem(PERSONAL_KEY);
        localStorage.removeItem(LANGUAGE_KEY);

        alert("Your JayTracks account has been deleted.");

        window.location.href = "Login.html";

    });

    /* =====================================
       SIDEBAR
    ===================================== */

    const sidebar = $("sidebar");
    const overlay = $("sidebarOverlay");

    function closeSidebar() {
        sidebar.classList.remove("open");
        overlay.classList.remove("show");
        document.body.classList.remove("menu-open");
    }

    $("menuBtn").addEventListener("click", () => {
        sidebar.classList.add("open");
        overlay.classList.add("show");
        document.body.classList.add("menu-open");
    });

    $("closeSidebar").addEventListener("click", closeSidebar);
    overlay.addEventListener("click", closeSidebar);

    /* =====================================
       LOGOUT
    ===================================== */

    $("logoutBtn").addEventListener("click", () => {

        if (!confirm("Are you sure you want to log out?")) {
            return;
        }

        localStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY);

        window.location.href = "Login.html";

    });

});
