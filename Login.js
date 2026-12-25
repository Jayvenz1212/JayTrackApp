
/* =====================================
   JAYTRACKS - LOGIN SYSTEM
===================================== */

const ACCOUNT_KEY = "jayTracksAccounts";
const SESSION_KEY = "jayTracksSession";
const REMEMBER_KEY = "jayTracksRememberedEmail";

// =====================================
// GET ACCOUNTS
// =====================================

function getAccounts() {
    try {
        const accounts = JSON.parse(
            localStorage.getItem(ACCOUNT_KEY) || "[]"
        );

        return Array.isArray(accounts) ? accounts : [];

    } catch (error) {
        console.error("Account loading error:", error);
        return [];
    }
}

// =====================================
// GET ELEMENTS
// =====================================

const loginSection = document.getElementById("loginSection");
const signupSection = document.getElementById("signupSection");

const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");

const loginMessage = document.getElementById("loginMessage");
const signupMessage = document.getElementById("signupMessage");

const signupPassword = document.getElementById("signupPassword");

// =====================================
// SHOW LOGIN
// =====================================

function showLogin() {
    loginSection.classList.remove("hidden");
    signupSection.classList.add("hidden");

    loginMessage.textContent = "";
    signupMessage.textContent = "";
}

// =====================================
// SHOW SIGNUP
// =====================================

function showSignup() {
    loginSection.classList.add("hidden");
    signupSection.classList.remove("hidden");

    loginMessage.textContent = "";
    signupMessage.textContent = "";
}

// =====================================
// SHOW / HIDE PASSWORD
// =====================================

function togglePassword(inputId, button) {

    const input = document.getElementById(inputId);

    if (input.type === "password") {
        input.type = "text";
        button.textContent = "Hide";
    } else {
        input.type = "password";
        button.textContent = "Show";
    }
}

// =====================================
// PASSWORD STRENGTH
// =====================================

signupPassword.addEventListener("input", function() {

    const password = this.value;

    const strengthFill = document.getElementById("strengthFill");
    const strengthText = document.getElementById("strengthText");

    let score = 0;

    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    const levels = [
        { width: "0%", text: "Password strength", color: "transparent" },
        { width: "20%", text: "Very weak", color: "#ef4444" },
        { width: "40%", text: "Weak", color: "#f97316" },
        { width: "60%", text: "Fair", color: "#eab308" },
        { width: "80%", text: "Good", color: "#84cc16" },
        { width: "100%", text: "Strong", color: "#4ade80" }
    ];

    const level = levels[score];

    strengthFill.style.width = level.width;
    strengthFill.style.background = level.color;
    strengthText.textContent = level.text;
});

// =====================================
// REMEMBER EMAIL
// =====================================

const rememberedEmail = localStorage.getItem(REMEMBER_KEY);

if (rememberedEmail) {
    document.getElementById("loginEmail").value = rememberedEmail;
    document.getElementById("rememberMe").checked = true;
}

// =====================================
// SIGN UP
// =====================================

signupForm.addEventListener("submit", function(e) {

    e.preventDefault();

    signupMessage.className = "message";
    signupMessage.textContent = "";

    const name = document.getElementById("signupName").value.trim();
    const email = document.getElementById("signupEmail").value.trim().toLowerCase();
    const password = signupPassword.value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    const accounts = getAccounts();

    if (!name) {
        signupMessage.textContent = "Please enter your name.";
        return;
    }

    if (accounts.some(account => account.email === email)) {
        signupMessage.textContent = "This email is already registered.";
        return;
    }

    if (password.length < 8) {
        signupMessage.textContent = "Password must have at least 8 characters.";
        return;
    }

    if (password !== confirmPassword) {
        signupMessage.textContent = "Passwords do not match.";
        return;
    }

    accounts.push({
        name: name,
        email: email,
        password: password
    });

    try {

        localStorage.setItem(ACCOUNT_KEY, JSON.stringify(accounts));

        signupMessage.className = "message success";
        signupMessage.textContent =
            "Account created successfully! You can now sign in.";

        signupForm.reset();

        document.getElementById("strengthFill").style.width = "0%";
        document.getElementById("strengthText").textContent =
            "Password strength";

        setTimeout(function() {
            showLogin();
            document.getElementById("loginEmail").value = email;
        }, 1000);

    } catch (error) {

        console.error("Account saving error:", error);
        signupMessage.textContent = "Unable to save your account.";

    }
});

// =====================================
// SIGN IN
// =====================================

loginForm.addEventListener("submit", function(e) {

    e.preventDefault();

    loginMessage.className = "message";
    loginMessage.textContent = "";

    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;
    const rememberMe = document.getElementById("rememberMe").checked;

    const accounts = getAccounts();

    const user = accounts.find(account =>
        account.email === email &&
        account.password === password
    );

    if (!user) {
        loginMessage.textContent = "Incorrect email or password.";
        return;
    }

    const session = JSON.stringify({
        name: user.name,
        email: user.email
    });

    try {

        // Clear previous sessions first
        localStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY);

        if (rememberMe) {

            localStorage.setItem(SESSION_KEY, session);
            localStorage.setItem(REMEMBER_KEY, email);

        } else {

            sessionStorage.setItem(SESSION_KEY, session);
            localStorage.removeItem(REMEMBER_KEY);

        }

        loginMessage.className = "message success";
        loginMessage.textContent = "Login successful! Redirecting...";

        setTimeout(function() {
            window.location.replace("Overview.html");
        }, 500);

    } catch (error) {

        console.error("Login session error:", error);
        loginMessage.textContent = "Unable to create your login session.";

    }

});

// =====================================
// FORGOT PASSWORD
// =====================================

function forgotPassword() {

    alert(
        "Password recovery is not available yet.\n\n" +
        "This feature will require a secure email-based " +
        "password reset system when JayTracks gets its database."
    );

}

// =====================================
// INITIALIZE LOGIN PAGE
// =====================================

// Always show Login when Login.html is opened.
// Do not automatically redirect existing sessions.

showLogin();
