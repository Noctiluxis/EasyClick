
const DEFAULT_SETTINGS = {
    enabled: true,
    sensitivity: 50,
    preventRepeatedClicks: true,
    highlightTargets: true
};

let easyClickSettings = { ...DEFAULT_SETTINGS };
let busy = false;
let ready = false;

// Detect whether we are running inside the extension.
const isExtension =
    window.location.protocol === "chrome-extension:" &&
    typeof chrome !== "undefined" &&
    Boolean(chrome.runtime?.id);

// DOM elements
const enabled = document.getElementById("enabled");
const sensitivity = document.getElementById("sensitivity");
const sensitivityValue = document.getElementById("sensitivityValue");
const highlightTargets = document.getElementById("highlightTargets");
const preventRepeatedClicks = document.getElementById("preventRepeatedClicks");
const statusText = document.getElementById("statusText");
const targetArea = document.getElementById("targetArea");
const feedback = document.getElementById("feedback");

// Display feedback
function showFeedback(message = "", type = "") {
    feedback.textContent = message;
    feedback.className = type;
}

// Localhost preview communication
function previewMessage(message) {
    let settings = { ...DEFAULT_SETTINGS };

    try {
        const saved = JSON.parse(
            localStorage.getItem("easyClickSettings") || "{}"
        );

        settings = { ...settings, ...saved };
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

    return {
        success: true,
        settings
    };
}

// Shared communication function
async function sendMessage(message) {
    const response = isExtension
        ? await chrome.runtime.sendMessage(message)
        : previewMessage(message);

    if (!response?.success) {
        throw new Error(
            response?.error?.message ||
            "Unable to communicate with EasyClick."
        );
    }

    if (!response.settings) {
        throw new Error("Invalid settings response.");
    }

    return response.settings;
}

// Update the visual sensitivity preview
function updatePreview(value = easyClickSettings.sensitivity) {
    sensitivityValue.textContent = `${value}%`;

    const showAssistance =
        easyClickSettings.enabled &&
        easyClickSettings.highlightTargets;

    const size = showAssistance
        ? 24 + value * 0.8
        : 24;

    targetArea.style.width = `${size}px`;
    targetArea.style.height = `${size}px`;

    targetArea.style.borderColor = showAssistance
        ? "#2563eb"
        : "transparent";

    targetArea.style.background = showAssistance
        ? "#eff6ff"
        : "transparent";
}

// Render current settings
function updateInterface() {
    enabled.checked = easyClickSettings.enabled;
    sensitivity.value = easyClickSettings.sensitivity;

    highlightTargets.checked =
        easyClickSettings.highlightTargets;

    preventRepeatedClicks.checked =
        easyClickSettings.preventRepeatedClicks;

    statusText.textContent = !ready
        ? "EasyClick is unavailable"
        : easyClickSettings.enabled
            ? "EasyClick is active"
            : "EasyClick is disabled";

    statusText.style.color =
        ready && easyClickSettings.enabled
            ? "#15803d"
            : "#475569";

    enabled.disabled = busy || !ready;

    const disableSettings =
        busy || !ready || !easyClickSettings.enabled;

    sensitivity.disabled = disableSettings;
    highlightTargets.disabled = disableSettings;
    preventRepeatedClicks.disabled = disableSettings;

    updatePreview();
}

// Save settings using the agreed messaging contract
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
        console.error("EasyClick:", error);
    } finally {
        busy = false;
        updateInterface();
    }
}

// Main enable/disable toggle
enabled.addEventListener("change", () => {
    saveSettings({
        type: "TOGGLE_ASSISTANCE",
        payload: {
            enabled: enabled.checked
        }
    });
});

// Update preview while dragging
sensitivity.addEventListener("input", () => {
    updatePreview(Number(sensitivity.value));
});

// Save sensitivity when adjustment finishes
sensitivity.addEventListener("change", () => {
    saveSettings({
        type: "UPDATE_SETTINGS",
        payload: {
            settings: {
                sensitivity: Number(sensitivity.value)
            }
        }
    });
});

// Highlight targets
highlightTargets.addEventListener("change", () => {
    saveSettings({
        type: "UPDATE_SETTINGS",
        payload: {
            settings: {
                highlightTargets: highlightTargets.checked
            }
        }
    });
});

// Repeated-click protection
preventRepeatedClicks.addEventListener("change", () => {
    saveSettings({
        type: "UPDATE_SETTINGS",
        payload: {
            settings: {
                preventRepeatedClicks:
                    preventRepeatedClicks.checked
            }
        }
    });
});

// Load settings when the popup opens
async function initialise() {
    busy = true;
    updateInterface();
    showFeedback("Loading settings...");

    try {
        easyClickSettings = await sendMessage({
            type: "GET_SETTINGS"
        });

        ready = true;

        showFeedback(
            isExtension
                ? ""
                : "Localhost preview mode"
        );
    } catch (error) {
        ready = false;
        showFeedback(error.message, "error");
        console.error("EasyClick:", error);
    } finally {
        busy = false;
        updateInterface();
    }
}

initialise();
