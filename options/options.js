
const DEFAULT_SETTINGS = {
    enabled: true,
    sensitivity: 50,
    preventRepeatedClicks: true,
    highlightTargets: true
};

let easyClickSettings = { ...DEFAULT_SETTINGS };
let busy = false;
let ready = false;

const isExtension =
    window.location.protocol === "chrome-extension:" &&
    typeof chrome !== "undefined" &&
    Boolean(chrome.runtime?.id);

const $ = id => document.getElementById(id);

const enabled = $("enabled");
const sensitivity = $("sensitivity");
const highlightTargets = $("highlightTargets");
const preventRepeatedClicks = $("preventRepeatedClicks");
const restoreDefaults = $("restoreDefaults");

// Settings communication

function previewMessage(message) {
    let settings = { ...DEFAULT_SETTINGS };

    try {
        settings = {
            ...settings,
            ...JSON.parse(
                localStorage.getItem("easyClickSettings") || "{}"
            )
        };
    } catch (error) {
        console.warn("Unable to load preview settings:", error);
    }

    switch (message.type) {
        case "GET_SETTINGS":
            break;

        case "UPDATE_SETTINGS":
            settings = {
                ...settings,
                ...message.payload.settings
            };
            break;

        case "TOGGLE_ASSISTANCE":
            settings.enabled = message.payload.enabled;
            break;

        default:
            return {
                success: false,
                error: {
                    code: "UNKNOWN_MESSAGE",
                    message: "Unsupported message type."
                }
            };
    }

    if (message.type !== "GET_SETTINGS") {
        localStorage.setItem(
            "easyClickSettings",
            JSON.stringify(settings)
        );
    }

    return { success: true, settings };
}

async function sendMessage(message) {
    const response = isExtension
        ? await chrome.runtime.sendMessage(message)
        : previewMessage(message);

    if (!response?.success || !response.settings) {
        throw new Error(
            response?.error?.message ||
            "Unable to communicate with EasyClick."
        );
    }

    return response.settings;
}

function showFeedback(message = "", type = "") {
    $("feedback").textContent = message;
    $("feedback").className = type;
}

// Interface rendering

function updatePreview(value = easyClickSettings.sensitivity) {
    $("sensitivityValue").textContent = `${value}%`;

    const showAssistance =
        easyClickSettings.enabled &&
        easyClickSettings.highlightTargets;

    const size = showAssistance
        ? 24 + value * 0.8
        : 24;

    const targetArea = $("targetArea");

    targetArea.style.width = `${size}px`;
    targetArea.style.height = `${size}px`;

    targetArea.style.borderColor = showAssistance
        ? "#2563eb"
        : "transparent";

    targetArea.style.background = showAssistance
        ? "#eff6ff"
        : "transparent";
}

function updateInterface() {
    enabled.checked = easyClickSettings.enabled;
    sensitivity.value = easyClickSettings.sensitivity;

    highlightTargets.checked =
        easyClickSettings.highlightTargets;

    preventRepeatedClicks.checked =
        easyClickSettings.preventRepeatedClicks;

    $("statusText").textContent = !ready
        ? "EasyClick is unavailable"
        : easyClickSettings.enabled
            ? "EasyClick is active"
            : "EasyClick is disabled";

    $("statusText").style.color =
        ready && easyClickSettings.enabled
            ? "#15803d"
            : "#475569";

    enabled.disabled = busy || !ready;
    restoreDefaults.disabled = busy || !ready;

    const disableSettings =
        busy || !ready || !easyClickSettings.enabled;

    sensitivity.disabled = disableSettings;
    highlightTargets.disabled = disableSettings;
    preventRepeatedClicks.disabled = disableSettings;

    updatePreview();
}

async function saveSettings(message) {
    if (busy || !ready) return;

    busy = true;
    updateInterface();
    showFeedback("Saving settings...");

    try {
        easyClickSettings = await sendMessage(message);

        showFeedback(
            isExtension
                ? "Settings saved."
                : "Settings saved locally · Preview mode",
            "success"
        );
    } catch (error) {
        showFeedback(error.message, "error");
    } finally {
        busy = false;
        updateInterface();
    }
}

function updateSettings(settings) {
    return saveSettings({
        type: "UPDATE_SETTINGS",
        payload: { settings }
    });
}

// Settings event listeners

enabled.addEventListener("change", () => {
    saveSettings({
        type: "TOGGLE_ASSISTANCE",
        payload: {
            enabled: enabled.checked
        }
    });
});

sensitivity.addEventListener("input", () => {
    updatePreview(Number(sensitivity.value));
});

sensitivity.addEventListener("change", () => {
    updateSettings({
        sensitivity: Number(sensitivity.value)
    });
});

highlightTargets.addEventListener("change", () => {
    updateSettings({
        highlightTargets: highlightTargets.checked
    });
});

preventRepeatedClicks.addEventListener("change", () => {
    updateSettings({
        preventRepeatedClicks: preventRepeatedClicks.checked
    });
});

restoreDefaults.addEventListener("click", () => {
    updateSettings({ ...DEFAULT_SETTINGS });
});

// Practice area

let hits = 0;
let misses = 0;

const TOTAL_TARGETS = 6;

const popupTitles = [
    "Special offer",
    "Newsletter",
    "Advertisement",
    "Notification",
    "Welcome message",
    "Survey invitation"
];

function updateStats() {
    $("hits").textContent = `${hits}/${TOTAL_TARGETS}`;
    $("misses").textContent = misses;

    const total = hits + misses;

    $("accuracy").textContent = total
        ? `${Math.round(hits / total * 100)}%`
        : "—";

    if (hits === TOTAL_TARGETS) {
        $("practiceStatus").textContent =
            "Practice complete! All targets closed.";
    }
}

function createPractice() {
    hits = 0;
    misses = 0;

    $("practiceStatus").textContent = "";

    const area = $("practiceArea");
    area.replaceChildren();

    popupTitles.forEach((title, index) => {
        const popup = document.createElement("div");
        popup.className = "mini-popup";

        const heading = document.createElement("strong");
        heading.textContent = title;

        const description = document.createElement("small");
        description.textContent = "Practice pop-up";

        const close = document.createElement("button");
        close.className = "close-target";
        close.textContent = "×";
        close.type = "button";

        close.setAttribute(
            "aria-label",
            `Close ${title}, target ${index + 1}`
        );

        popup.append(heading, description, close);

        close.addEventListener("click", event => {
            event.stopPropagation();

            if (popup.classList.contains("closed")) return;

            hits++;

            popup.classList.add("closed");
            popup.replaceChildren();

            const completed = document.createElement("strong");
            completed.textContent = "✓ Closed";

            popup.append(completed);
            updateStats();

            const nextTarget =
                area.querySelector(".close-target");

            if (event.detail === 0) {
                (nextTarget || $("resetPractice")).focus();
            }
        });

        area.append(popup);
    });

    updateStats();
}

$("practiceArea").addEventListener("click", event => {
    if (hits === TOTAL_TARGETS) return;

    if (event.target.closest(".closed")) return;

    misses++;
    updateStats();
});

$("resetPractice").addEventListener("click", createPractice);

// Synchronise settings between open pages

async function refreshSettings() {
    if (busy) return;

    busy = true;
    updateInterface();

    try {
        easyClickSettings = await sendMessage({
            type: "GET_SETTINGS"
        });

        ready = true;

        showFeedback(
            isExtension ? "" : "Localhost preview mode"
        );
    } catch (error) {
        ready = false;
        showFeedback(error.message, "error");
    } finally {
        busy = false;
        updateInterface();
    }
}

window.addEventListener("focus", refreshSettings);

window.addEventListener("storage", event => {
    if (!isExtension &&
        event.key === "easyClickSettings") {
        refreshSettings();
    }
});

// Initialise

createPractice();
refreshSettings();
