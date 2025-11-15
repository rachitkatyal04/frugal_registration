const form = document.getElementById("regForm");
const submitBtn = document.getElementById("submitBtn");

const fields = {
    firstName: document.getElementById("firstName"),
    lastName: document.getElementById("lastName"),
    email: document.getElementById("email"),
    phone: document.getElementById("phone"),
    country: document.getElementById("country"),
    state: document.getElementById("state"),
    city: document.getElementById("city"),
    password: document.getElementById("password"),
    confirmPassword: document.getElementById("confirmPassword"),
    tnc: document.getElementById("tnc")
};

const strengthBox = document.getElementById("strength");
const topError = document.getElementById("top-error");
const successMsg = document.getElementById("successMsg");
const genderInputs = Array.from(document.querySelectorAll('input[name=\"gender\"]'));

const disposableDomains = ["tempmail.com", "10minutemail.com", "tempmail.net"];

// dependent dropdowns
const mapping = {
    india: {
        haryana: ["Rohtak", "Gurgaon", "Hisar"],
        karnataka: ["Bengaluru", "Hubli"]
    },
    usa: {
        texas: ["Dallas", "Austin"],
        california: ["Los Angeles", "San Diego"]
    }
};

// populate states
fields.country.addEventListener("change", function () {
    fields.state.innerHTML = `<option value="">Select State</option>`;
    fields.city.innerHTML = `<option value="">Select City</option>`;

    const selected = this.value;

    if (mapping[selected]) {
        Object.keys(mapping[selected]).forEach(st => {
            fields.state.innerHTML += `<option value="${st}">${st}</option>`;
        });
    }
    // Prefill phone prefix based on country selection
    if (!fields.phone.value) {
        if (selected === "india") fields.phone.value = "+91 ";
        if (selected === "usa") fields.phone.value = "+1 ";
    }
    validateForm();
});

// populate cities
fields.state.addEventListener("change", function () {
    fields.city.innerHTML = `<option value="">Select City</option>`;
    const c = fields.country.value;
    const s = this.value;

    if (mapping[c] && mapping[c][s]) {
        mapping[c][s].forEach(city => {
            fields.city.innerHTML += `<option>${city}</option>`;
        });
    }
    validateForm();
});

// gender validation
genderInputs.forEach(g => g.addEventListener("change", () => { validateGender(); validateForm(); }));

// email validation
fields.email.addEventListener("input", () => {
    const val = fields.email.value;
    const domain = val.split("@")[1];
    if (domain && disposableDomains.includes(domain.toLowerCase())) {
        showError(fields.email, "Disposable emails not allowed");
    } else clearError(fields.email);

    validateForm();
});

// phone number validation (country based)
fields.phone.addEventListener("input", () => {
    const val = fields.phone.value;
    if (fields.country.value === "india" && val && !val.startsWith("+91")) {
        showError(fields.phone, "Phone must start with +91 for India");
    } else if (fields.country.value === "usa" && val && !val.startsWith("+1")) {
        showError(fields.phone, "Phone must start with +1 for USA");
    } else clearError(fields.phone);

    validateForm();
});

// password strength
// initialize strength meter UI container
if (strengthBox) {
    strengthBox.innerHTML = `<div class="track"><div class="bar"></div></div><span class="label" aria-live="polite">Strength</span>`;
}

fields.password.addEventListener("input", () => {
    const val = fields.password.value;
    const bar = strengthBox.querySelector(".bar");
    const label = strengthBox.querySelector(".label");
    const score = passwordScore(val);

    strengthBox.classList.remove("strength-weak", "strength-medium", "strength-strong");
    if (score <= 1) {
        strengthBox.classList.add("strength-weak");
        if (label) label.textContent = "Weak";
    } else if (score === 2) {
        strengthBox.classList.add("strength-medium");
        if (label) label.textContent = "Medium";
    } else {
        strengthBox.classList.add("strength-strong");
        if (label) label.textContent = "Strong";
    }

    // ensure bar exists
    if (bar) {
        // width is controlled via class; no-op here
    }

    validateForm();
});

// confirm password validation
fields.confirmPassword.addEventListener("input", () => {
    if (fields.password.value !== fields.confirmPassword.value) {
        showError(fields.confirmPassword, "Passwords do not match");
    } else clearError(fields.confirmPassword);

    validateForm();
});

// checkbox validation
fields.tnc.addEventListener("change", () => {
    if (!fields.tnc.checked) showError(fields.tnc, "You must accept Terms & Conditions");
    else clearError(fields.tnc);
    validateForm();
});

function showError(input, msg) {
    const parent = input.parentElement;
    parent.querySelector("small").textContent = msg;
    parent.classList.remove("is-valid");
    parent.classList.add("has-error");
}

function clearError(input) {
    const parent = input.parentElement;
    parent.querySelector("small").textContent = "";
    parent.classList.remove("has-error");
    if (input.value) parent.classList.add("is-valid");
}

// required fields: add live required validation
const requiredFields = [
    fields.firstName,
    fields.lastName,
    fields.email,
    fields.phone,
    fields.country,
    fields.state,
    fields.city,
    fields.password,
    fields.confirmPassword
];

requiredFields.forEach(f => {
    const eventName = f.tagName === "SELECT" ? "change" : "input";
    f.addEventListener(eventName, () => {
        if (!isFilled(f)) showError(f, "This field is required");
        else clearError(f);
        validateForm();
    });
    f.addEventListener("blur", () => {
        if (!isFilled(f)) showError(f, "This field is required");
    });
});

function isFilled(el) {
    const value = (el.value || "").trim();
    return value !== "";
}

function validateGender() {
    const container = document.querySelector(".gender-box").parentElement;
    const small = container.querySelector("small");
    const anySelected = genderInputs.some(g => g.checked);
    if (!anySelected) {
        small.textContent = "Please select at least one option";
        container.classList.add("has-error");
        container.classList.remove("is-valid");
        return false;
    }
    small.textContent = "";
    container.classList.remove("has-error");
    container.classList.add("is-valid");
    return true;
}

// final form validation
function validateForm() {
    let valid = true;

    requiredFields.forEach(f => {
        if (!f.value) valid = false;
        if (f.parentElement.querySelector("small").textContent !== "") valid = false;
    });

    if (!validateGender()) valid = false;
    if (!fields.tnc.checked) valid = false;

    submitBtn.disabled = !valid;
}

// submit handler
form.addEventListener("submit", e => {
    e.preventDefault();

    // If disabled, show an inline summary and focus the first error/empty field
    if (submitBtn.disabled) {
        // show required errors
        requiredFields.forEach(f => { if (!isFilled(f)) showError(f, "This field is required"); });
        if (!fields.tnc.checked) showError(fields.tnc, "You must accept Terms & Conditions");
        topError.textContent = "Please fill all required fields correctly before submitting.";
        topError.classList.remove("hidden");
        const firstError = document.querySelector(".field.has-error input, .field.has-error select") 
            || document.querySelector(".field input:invalid, .field select:invalid")
            || document.querySelector(".field input:not([type='checkbox']), .field select");
        if (firstError) firstError.focus();
        return;
    }

    topError.classList.add("hidden");
    successMsg.classList.remove("hidden");

    form.reset();
    submitBtn.disabled = true;
    strengthBox.classList.remove("strength-weak", "strength-medium", "strength-strong");
    const label = strengthBox.querySelector(".label");
    if (label) label.textContent = "Strength";
    // remove validation state classes
    document.querySelectorAll(".field").forEach(f => f.classList.remove("is-valid", "has-error"));
});

// focus/filled helpers for nicer UI states
Object.values(fields).forEach(node => {
    if (!(node instanceof HTMLElement) || node.id === "tnc") return;
    node.addEventListener("focus", () => node.parentElement.classList.add("is-focused"));
    node.addEventListener("blur", () => node.parentElement.classList.remove("is-focused"));
    node.addEventListener("input", () => {
        if (node.value) node.parentElement.classList.add("is-valid");
        else node.parentElement.classList.remove("is-valid");
    });
});

// simple password scoring (length + character variety)
function passwordScore(pw) {
    if (!pw) return 0;
    let score = 0;
    if (pw.length >= 6) score++;
    if (pw.length >= 10) score++;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
    if (/\d/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    // Map to 0..3
    if (score <= 1) return 1;
    if (score <= 3) return 2;
    return 3;
}
