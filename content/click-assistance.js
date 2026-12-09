(function () {
    "use strict";

    const DEFAULT_SETTINGS = {
        enabled: true,
        sensitivity: 50,
        preventRepeatedClicks: true,
        highlightTargets: true
    };
    const MAX_RADIUS = 48;
    let settings = { ...DEFAULT_SETTINGS };
    let targets = [];
    let detector = null;

    function applyHighlighting() {
        for (const target of targets) {
            target.element.classList.toggle(
                "easyclick-target-highlight",
                settings.enabled && settings.highlightTargets
            );
        }
    }

    function isInteractiveAtPoint(event) {
        const path = typeof event.composedPath === "function"
            ? event.composedPath()
            : [event.target];
        return path.some((node) => detector && detector.getTargetForElement(node));
    }

    function distanceToRect(x, y, rect) {
        const dx = Math.max(rect.left - x, 0, x - rect.right);
        const dy = Math.max(rect.top - y, 0, y - rect.bottom);
        return Math.hypot(dx, dy);
    }

    function handleClick(event) {
        if (!settings.enabled || settings.sensitivity <= 0 ||
            event.defaultPrevented || event.button !== 0 ||
            event.detail === 0 || event.isTrusted === false ||
            isInteractiveAtPoint(event)) return;

        const radius = MAX_RADIUS * settings.sensitivity / 100;
        const candidates = targets.filter((target) => {
            if (target.kind !== "button" || target.source !== "native") return false;
            const element = target.element;
            if (!element.isConnected || element.disabled ||
                element.closest("[inert], [aria-hidden='true']")) return false;
            return Array.from(element.getClientRects()).some(
                (rect) => distanceToRect(event.clientX, event.clientY, rect) <= radius
            );
        });

        // Never guess when nearby controls compete for the missed click.
        if (candidates.length !== 1) return;

        event.preventDefault();
        event.stopImmediatePropagation();
        candidates[0].element.click();
    }

    function updateSettings(nextSettings) {
        if (!nextSettings || typeof nextSettings !== "object") return;
        const sensitivity = Number(nextSettings.sensitivity ?? settings.sensitivity);
        settings = {
            ...settings,
            ...nextSettings,
            sensitivity: Number.isFinite(sensitivity)
                ? Math.max(0, Math.min(100, sensitivity))
                : DEFAULT_SETTINGS.sensitivity
        };
        applyHighlighting();
    }

    if (!window.createDetector || !document.documentElement) return;
    detector = window.createDetector({
        onTargetsChanged(nextTargets) {
            for (const target of targets) {
                if (!nextTargets.some((next) => next.element === target.element)) {
                    target.element.classList.remove("easyclick-target-highlight");
                }
            }
            targets = nextTargets;
            applyHighlighting();
        }
    });
    detector.start();
    document.addEventListener("click", handleClick, true);

    chrome.storage.sync.get("settings", (stored) => {
        if (chrome.runtime.lastError) return;
        if (stored.settings) updateSettings(stored.settings);
    });
    chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName === "sync" && changes.settings) {
            updateSettings(changes.settings.newValue);
        }
    });
})();
