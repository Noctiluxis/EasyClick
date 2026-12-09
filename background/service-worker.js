const DEFAULT_SETTINGS = {
    enabled: true,
    sensitivity: 50,
    preventRepeatedClicks: true,
    highlightTargets: true
};

const SETTING_KEYS = Object.keys(DEFAULT_SETTINGS);

function createError(code, message) {
    return { success: false, error: { code, message } };
}

function validateSettings(settings) {
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
        return "Settings must be an object containing enabled, sensitivity, preventRepeatedClicks, and highlightTargets.";
    }

    const keys = Object.keys(settings);
    if (keys.length === 0) {
        return "Settings update must include at least one setting.";
    }

    const unknownKeys = keys.filter((key) => !SETTING_KEYS.includes(key));
    if (unknownKeys.length > 0) {
        return `Unknown setting key(s): ${unknownKeys.join(", ")}. Allowed keys are: ${SETTING_KEYS.join(", ")}.`;
    }

    for (const key of keys) {
        const value = settings[key];
        if (key === "sensitivity") {
            if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100) {
                return "sensitivity must be a finite number between 0 and 100 inclusive.";
            }
        } else if (typeof value !== "boolean") {
            return `${key} must be a boolean.`;
        }
    }

    return null;
}

async function readSettings() {
    const stored = await chrome.storage.sync.get("settings");

    if (!Object.prototype.hasOwnProperty.call(stored, "settings")) {
        return {
            error: createError(
                "SETTINGS_MISSING",
                "Settings have not been initialized. Reinstall or reload the extension to initialize defaults."
            )
        };
    }

    const settings = stored.settings;
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
        return {
            error: createError(
                "INVALID_STORED_SETTINGS",
                "Stored settings are malformed; expected a settings object with enabled, sensitivity, preventRepeatedClicks, and highlightTargets."
            )
        };
    }

    const invalidReason = validateSettings(settings);
    if (invalidReason || SETTING_KEYS.some((key) => !Object.prototype.hasOwnProperty.call(settings, key))) {
        return {
            error: createError(
                "INVALID_STORED_SETTINGS",
                invalidReason || "Stored settings are incomplete; all four settings are required."
            )
        };
    }

    return { settings: Object.fromEntries(SETTING_KEYS.map((key) => [key, settings[key]])) };
}

async function handleMessage(message) {
    if (!message || typeof message !== "object" || Array.isArray(message) || typeof message.type !== "string") {
        return createError("INVALID_REQUEST", "Request must be an object with a string type.");
    }

    if (message.type === "GET_SETTINGS") {
        if (Object.keys(message).some((key) => key !== "type")) {
            return createError("INVALID_REQUEST", "GET_SETTINGS expects only { type: \"GET_SETTINGS\" }.");
        }

        const result = await readSettings();
        return result.error || { success: true, settings: result.settings };
    }

    if (message.type === "UPDATE_SETTINGS") {
        if (Object.keys(message).some((key) => key !== "type" && key !== "payload") ||
            !message.payload || typeof message.payload !== "object" || Array.isArray(message.payload) ||
            Object.keys(message.payload).some((key) => key !== "settings") ||
            !Object.prototype.hasOwnProperty.call(message.payload, "settings")) {
            return createError("INVALID_REQUEST", "UPDATE_SETTINGS expects { type: \"UPDATE_SETTINGS\", payload: { settings: <partial settings object> } }.");
        }

        const invalidReason = validateSettings(message.payload.settings);
        if (invalidReason) {
            return createError("INVALID_SETTINGS", invalidReason);
        }

        const current = await readSettings();
        if (current.error) return current.error;

        const updated = { ...current.settings, ...message.payload.settings };
        await chrome.storage.sync.set({ settings: updated });
        return { success: true, settings: updated };
    }

    if (message.type === "TOGGLE_ASSISTANCE") {
        if (Object.keys(message).some((key) => key !== "type" && key !== "payload") ||
            !message.payload || typeof message.payload !== "object" || Array.isArray(message.payload) ||
            Object.keys(message.payload).some((key) => key !== "enabled") ||
            !Object.prototype.hasOwnProperty.call(message.payload, "enabled") ||
            typeof message.payload.enabled !== "boolean") {
            return createError("INVALID_REQUEST", "TOGGLE_ASSISTANCE expects { type: \"TOGGLE_ASSISTANCE\", payload: { enabled: <boolean> } }.");
        }

        const current = await readSettings();
        if (current.error) return current.error;

        const updated = { ...current.settings, enabled: message.payload.enabled };
        await chrome.storage.sync.set({ settings: updated });
        return { success: true, settings: updated };
    }

    return createError("UNKNOWN_MESSAGE_TYPE", `Unknown message type "${message.type}". Expected GET_SETTINGS, UPDATE_SETTINGS, or TOGGLE_ASSISTANCE.`);
}

chrome.runtime.onInstalled.addListener(async () => {
    try {
        const stored = await chrome.storage.sync.get("settings");
        if (!Object.prototype.hasOwnProperty.call(stored, "settings")) {
            await chrome.storage.sync.set({ settings: { ...DEFAULT_SETTINGS } });
        }
    } catch (error) {
        console.error("EasyClick could not initialize settings:", error);
    }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    handleMessage(message)
        .then(sendResponse)
        .catch((error) => {
            console.error("EasyClick settings request failed:", error);
            sendResponse(createError("STORAGE_ERROR", "Could not read or save settings. Check Chrome storage availability and try again."));
        });
    return true;
});
