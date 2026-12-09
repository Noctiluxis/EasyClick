(function (root) {
    "use strict";

    const CANDIDATE_SELECTOR = [
        "button",
        "input",
        "select",
        "textarea",
        "a[href]",
        "area[href]",
        "summary",
        "[role]",
        "[tabindex]",
        "[contenteditable]"
    ].join(",");

    const INTERACTIVE_ROLES = new Set([
        "button", "link", "checkbox", "radio", "switch", "textbox", "searchbox",
        "combobox", "listbox", "option", "slider", "spinbutton", "menuitem",
        "menuitemcheckbox", "menuitemradio", "tab", "treeitem"
    ]);

    const OBSERVED_ATTRIBUTES = [
        "class", "style", "hidden", "inert", "aria-hidden", "aria-disabled",
        "disabled", "href", "role", "tabindex", "contenteditable", "type"
    ];

    function createDetector(options) {
        const onTargetsChanged = options && typeof options.onTargetsChanged === "function"
            ? options.onTargetsChanged
            : null;
        const targets = new Map();
        let observer = null;
        let started = false;
        let stopped = false;
        let pending = false;
        let pendingNodes = new Set();

        function isElement(value) {
            return Boolean(value && value.nodeType === 1 && typeof value.matches === "function");
        }

        function hasDisabledAncestor(element) {
            for (let node = element; isElement(node); node = node.parentElement) {
                if (node.hasAttribute("disabled") ||
                    node.getAttribute("aria-disabled") === "true" ||
                    (typeof node.matches === "function" && node.matches(":disabled"))) {
                    return true;
                }
            }
            return false;
        }

        function isVisibleAndEligible(element) {
            if (!element.isConnected || hasDisabledAncestor(element)) return false;

            for (let node = element; isElement(node); node = node.parentElement) {
                if (node.hidden || node.hasAttribute("inert") ||
                    node.getAttribute("aria-hidden") === "true") return false;
            }

            try {
                const style = element.ownerDocument.defaultView.getComputedStyle(element);
                if (!style || style.display === "none" ||
                    style.visibility === "hidden" || style.visibility === "collapse") return false;

                // A zero-sized but explicitly scrollable control can still have rendered boxes.
                const rects = element.getClientRects();
                if (!rects || rects.length === 0) return false;
                let hasUsableRect = false;
                for (const rect of rects) {
                    if (rect.width > 0 && rect.height > 0) {
                        hasUsableRect = true;
                        break;
                    }
                }
                return hasUsableRect;
            } catch (_) {
                return false;
            }
        }

        function classify(element) {
            const tag = element.localName;
            if (tag === "button") return { kind: "button", source: "native" };
            if (tag === "input") {
                const type = (element.getAttribute("type") || "text").toLowerCase();
                if (type === "hidden") return null;
                return { kind: type, source: "native" };
            }
            if (tag === "select" || tag === "textarea") return { kind: tag, source: "native" };
            if ((tag === "a" || tag === "area") && element.hasAttribute("href")) {
                return { kind: "link", source: "native" };
            }
            if (tag === "summary") return { kind: "summary", source: "native" };

            const role = (element.getAttribute("role") || "").trim().toLowerCase().split(/\s+/)[0];
            if (INTERACTIVE_ROLES.has(role)) return { kind: role, source: "role" };

            if (element.hasAttribute("tabindex")) {
                const index = Number(element.getAttribute("tabindex"));
                if (Number.isInteger(index) && index >= 0) return { kind: "focusable", source: "tabindex" };
            }

            const editable = element.getAttribute("contenteditable");
            if (editable !== null && editable.toLowerCase() !== "false" &&
                (editable === "" || editable.toLowerCase() === "true" || editable.toLowerCase() === "plaintext-only")) {
                return { kind: "editable", source: "contenteditable" };
            }
            return null;
        }

        function updateElement(element) {
            if (!isElement(element)) return false;
            const previous = targets.get(element);
            const classification = classify(element);
            if (!classification || !isVisibleAndEligible(element)) {
                return targets.delete(element);
            }
            if (previous && previous.kind === classification.kind && previous.source === classification.source) {
                return false;
            }
            targets.set(element, { element, kind: classification.kind, source: classification.source });
            return true;
        }

        function visitSubtree(node, changed) {
            if (!isElement(node)) return;
            if (node.matches(CANDIDATE_SELECTOR) && updateElement(node)) changed.value = true;
            let candidates;
            try {
                candidates = node.querySelectorAll(CANDIDATE_SELECTOR);
            } catch (_) {
                return;
            }
            for (const candidate of candidates) {
                if (updateElement(candidate)) changed.value = true;
            }
            // Candidates that lost their identifying attribute must also be removed.
            for (const target of targets.keys()) {
                if (target === node || node.contains(target)) {
                    if (updateElement(target)) changed.value = true;
                }
            }
        }

        function notifyIfChanged(changed) {
            if (!changed || stopped || !onTargetsChanged) return;
            try {
                onTargetsChanged(Array.from(targets.values()));
            } catch (error) {
                // Consumer errors must not break observation.
                console.error("EasyClick detector callback failed:", error);
            }
        }

        function flush() {
            pending = false;
            if (stopped) return;
            const changed = { value: false };
            for (const node of pendingNodes) visitSubtree(node, changed);
            pendingNodes.clear();
            for (const element of targets.keys()) {
                if (!element.isConnected) {
                    targets.delete(element);
                    changed.value = true;
                }
            }
            notifyIfChanged(changed.value);
        }

        function schedule(node) {
            if (isElement(node)) pendingNodes.add(node);
            if (pending || stopped) return;
            pending = true;
            const view = root.document && root.document.defaultView;
            if (view && typeof view.requestAnimationFrame === "function") {
                view.requestAnimationFrame(flush);
            } else {
                Promise.resolve().then(flush);
            }
        }

        function start() {
            if (started || stopped) return;
            const doc = root.document;
            if (!doc || !doc.documentElement || typeof root.MutationObserver !== "function") return;
            started = true;
            observer = new root.MutationObserver((records) => {
                for (const record of records) {
                    if (record.type === "attributes") {
                        // Rechecking descendants handles inherited hidden/disabled states.
                        schedule(record.target);
                    } else {
                        for (const node of record.addedNodes) schedule(node);
                        for (const node of record.removedNodes) {
                            if (isElement(node)) schedule(node);
                        }
                    }
                }
            });
            observer.observe(doc.documentElement, {
                subtree: true,
                childList: true,
                attributes: true,
                attributeFilter: OBSERVED_ATTRIBUTES
            });
            schedule(doc.documentElement);
        }

        function getTargets() {
            return Array.from(targets.values());
        }

        function getTargetForElement(element) {
            return isElement(element) ? targets.get(element) || null : null;
        }

        function stop() {
            if (stopped) return;
            stopped = true;
            if (observer) observer.disconnect();
            observer = null;
            pending = false;
            pendingNodes.clear();
            targets.clear();
        }

        return { start, getTargets, getTargetForElement, stop };
    }

    root.createDetector = createDetector;
})(typeof globalThis !== "undefined" ? globalThis : this);
