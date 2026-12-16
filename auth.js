
const ADMIN_EMAIL = "admin@parksmart.com";
const ADMIN_PASSWORD = "Admin@123";

let currentMode = "user";

const userModeTab = document.getElementById("userModeTab");
const adminModeTab = document.getElementById("adminModeTab");
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const loginHeading = document.getElementById("loginHeading");
const loginDescription = document.getElementById("loginDescription");
const loginButton = document.getElementById("loginButton");
const goToSignup = document.getElementById("goToSignup");
const goToLogin = document.getElementById("goToLogin");
const modeTabs = document.querySelector(".auth-tabs");

function showAuthMessage(message, type) {
    const element = document.getElementById("authMessage");
    if (!element) return;
    element.textContent = message;
    element.className = "auth-message " + type;
}

function showLoginForm() {
    if (!loginForm || !signupForm) return;
    loginForm.style.display = "block";
    signupForm.style.display = "none";
    if (modeTabs) modeTabs.style.display = "flex";
    showAuthMessage("", "");
}

function showSignupForm() {
    if (currentMode !== "user" || !loginForm || !signupForm) return;
    loginForm.style.display = "none";
    signupForm.style.display = "block";
    if (modeTabs) modeTabs.style.display = "none";
    showAuthMessage("", "");
}

function switchMode(mode) {
    currentMode = mode;
    showLoginForm();

    if (userModeTab) userModeTab.classList.toggle("active", mode === "user");
    if (adminModeTab) adminModeTab.classList.toggle("active", mode === "admin");

    const showSignup = document.getElementById("showSignup");
    if (showSignup) {
        showSignup.style.display = mode === "admin" ? "none" : "block";
    }

    if (loginHeading) {
        loginHeading.textContent = mode === "admin" ? "Admin Login" : "Welcome Back!";
    }

    if (loginDescription) {
        loginDescription.textContent = mode === "admin"
            ? "Authorized administrators only."
            : "Login to manage your parking.";
    }

    if (loginButton) {
        loginButton.textContent = mode === "admin"
            ? "Access Admin Dashboard"
            : "Login to ParkSmart";
    }
}

if (userModeTab) userModeTab.addEventListener("click", () => switchMode("user"));
if (adminModeTab) adminModeTab.addEventListener("click", () => switchMode("admin"));
if (goToSignup) goToSignup.addEventListener("click", e => {
    e.preventDefault();
    showSignupForm();
});
if (goToLogin) goToLogin.addEventListener("click", e => {
    e.preventDefault();
    showLoginForm();
});

function getRegisteredUsers() {
    return JSON.parse(localStorage.getItem("parkSmartUsers") || "[]");
}

function saveRegisteredUsers(users) {
    localStorage.setItem("parkSmartUsers", JSON.stringify(users));
}

const signupFormElement = document.getElementById("signupFormElement");

if (signupFormElement) {
    signupFormElement.addEventListener("submit", function(e) {
        e.preventDefault();

        const name = document.getElementById("signupName").value.trim();
        const email = document.getElementById("signupEmail").value.trim().toLowerCase();
        const password = document.getElementById("signupPassword").value;

        if (!name || !email || !password) {
            showAuthMessage("Please fill in all fields.", "error");
            return;
        }

        if (email === ADMIN_EMAIL) {
            showAuthMessage("This email is reserved for admin.", "error");
            return;
        }

        const users = getRegisteredUsers();

        if (users.some(user => user.email === email)) {
            showAuthMessage("Account already exists!", "error");
            return;
        }

        users.push({
            id: email,
            name,
            email,
            password,
            role: "user"
        });

        saveRegisteredUsers(users);
        this.reset();
        showLoginForm();

        const loginEmail = document.getElementById("loginEmail");
        if (loginEmail) loginEmail.value = email;

        showAuthMessage("Account created successfully! Please login.", "success");
    });
}

const loginFormElement = document.getElementById("loginFormElement");

if (loginFormElement) {
    loginFormElement.addEventListener("submit", function(e) {
        e.preventDefault();

        const email = document.getElementById("loginEmail").value.trim().toLowerCase();
        const password = document.getElementById("loginPassword").value;

        if (currentMode === "admin") {
            if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
                localStorage.setItem("parkSmartCurrentUser", JSON.stringify({
                    id: "parksmart-admin",
                    name: "Administrator",
                    email,
                    role: "admin"
                }));

                window.location.href = "admin.html";
            } else {
                showAuthMessage("Invalid admin email or password!", "error");
            }
            return;
        }

        const users = getRegisteredUsers();
        const user = users.find(item =>
            item.email === email &&
            item.password === password &&
            item.role === "user"
        );

        if (!user) {
            showAuthMessage("Invalid email or password!", "error");
            return;
        }

        if (!user.id) {
            user.id = user.email;
            saveRegisteredUsers(users);
        }

        localStorage.setItem("parkSmartCurrentUser", JSON.stringify({
            id: user.id,
            name: user.name,
            email: user.email,
            role: "user"
        }));

        window.location.href = "index.html";
    });
}

function requireAuth(requiredRole) {
    const currentUser = JSON.parse(
        localStorage.getItem("parkSmartCurrentUser") || "null"
    );

    if (!currentUser) {
        window.location.href = "login.html";
        return false;
    }

    if (currentUser.role !== requiredRole) {
        window.location.href = currentUser.role === "admin"
            ? "admin.html"
            : "index.html";
        return false;
    }

    return true;
}

function logout() {
    localStorage.removeItem("parkSmartCurrentUser");
    window.location.href = "login.html";
}

if (loginForm && signupForm) {
    switchMode("user");
}
