
const $ = id => document.getElementById(id);

const TOTAL_TARGETS = 6;

const targetTitles = [
    "Advertisement",
    "Newsletter",
    "Cookie notice",
    "Notification",
    "Special offer",
    "Survey invitation"
];

let phase = "baseline";
let running = false;

let hits = 0;
let misses = 0;
let startTime = 0;
let elapsed = 0;
let timerInterval = null;

const results = {
    baseline: null,
    assisted: null
};

const arena = $("arena");

// Statistics

function getAccuracy() {
    const total = hits + misses;
    return total ? (hits / total) * 100 : 0;
}

function updateStats() {
    $("completed").textContent = `${hits}/${TOTAL_TARGETS}`;
    $("missed").textContent = misses;
    $("timer").textContent = `${elapsed.toFixed(1)}s`;

    $("accuracy").textContent = hits + misses
        ? `${Math.round(getAccuracy())}%`
        : "—";
}

function updateTimer() {
    elapsed = (performance.now() - startTime) / 1000;
    updateStats();
}

function resetStats() {
    hits = 0;
    misses = 0;
    elapsed = 0;

    clearInterval(timerInterval);
    updateStats();
}

// Create the six demonstration targets

function createTargets() {
    arena.replaceChildren();

    targetTitles.forEach((title, index) => {
        const card = document.createElement("article");
        card.className = "target-card";

        const heading = document.createElement("h3");
        heading.textContent = title;

        const description = document.createElement("p");
        description.textContent = "Close this pop-up";

        const button = document.createElement("button");

        button.type = "button";
        button.className = "close-target";
        button.textContent = "×";

        button.setAttribute(
            "aria-label",
            `Close ${title}, target ${index + 1}`
        );

        card.append(heading, description, button);

        button.addEventListener("click", event => {
            event.stopPropagation();

            if (!running || card.classList.contains("closed")) {
                return;
            }

            hits++;

            card.classList.add("closed");
            card.replaceChildren();

            const success = document.createElement("strong");
            success.textContent = "✓ Closed";

            card.append(success);

            updateStats();

            if (hits === TOTAL_TARGETS) {
                finishTest();
            } else if (event.detail === 0) {
                arena.querySelector(".close-target")?.focus();
            }
        });

        arena.append(card);
    });
}

// Record missed clicks inside the challenge area

arena.addEventListener("click", event => {
    if (!running) return;

    if (event.target.closest(".close-target")) return;

    misses++;
    updateStats();
});

// Test lifecycle

function startTest() {
    if (running) return;

    resetStats();
    createTargets();

    $("startTest").hidden = true;
    $("nextTest").hidden = true;
    $("testStatus").textContent = "";

    running = true;
    startTime = performance.now();

    timerInterval = setInterval(updateTimer, 100);
}

function finishTest() {
    updateTimer();

    running = false;
    clearInterval(timerInterval);

    results[phase] = {
        time: elapsed,
        misses,
        hits,
        accuracy: getAccuracy()
    };

    $("testStatus").textContent =
        `Challenge complete! All ${TOTAL_TARGETS} targets closed.`;

    if (phase === "baseline") {
        $("step1").className = "step done";
        $("nextTest").hidden = false;
        $("nextTest").focus();
    } else {
        $("step2").className = "step done";
        $("step3").className = "step active";

        showResults();
    }
}

// Prepare the assisted test

function prepareAssistedTest() {
    phase = "assisted";

    $("step2").className = "step active";

    $("testLabel").textContent = "TEST 02";
    $("testTitle").textContent = "With EasyClick";

    $("instructions").textContent =
        "Enable EasyClick using the extension popup. " +
        "Then repeat the same challenge.";

    $("modeLabel").textContent = "ASSISTED";
    $("modeLabel").className = "mode assisted";

    $("startTest").textContent = "Start assisted test";
    $("startTest").hidden = false;
    $("nextTest").hidden = true;
    $("testStatus").textContent = "";

    resetStats();

    showPlaceholder(
        "Ready for round two.",
        "Enable EasyClick before starting the challenge."
    );

    $("startTest").focus();
}

function showPlaceholder(title, description) {
    const placeholder = document.createElement("div");
    placeholder.className = "placeholder";

    const heading = document.createElement("h3");
    heading.textContent = title;

    const text = document.createElement("p");
    text.textContent = description;

    placeholder.append(heading, text);
    arena.replaceChildren(placeholder);
}

// Results calculations

function describeChange(value, positive, negative) {
    if (Math.abs(value) < 0.5) return "No change";

    return `${Math.round(Math.abs(value))}% ${
        value > 0 ? positive : negative
    }`;
}

function showResults() {
    const baseline = results.baseline;
    const assisted = results.assisted;

    const timeChange = baseline.time > 0
        ? ((baseline.time - assisted.time) / baseline.time) * 100
        : 0;

    $("timeImprovement").textContent =
        describeChange(timeChange, "less time", "more time");

    if (baseline.misses === 0) {
        $("missImprovement").textContent =
            assisted.misses === 0
                ? "No change"
                : `${assisted.misses} more`;
    } else {
        const missChange =
            ((baseline.misses - assisted.misses) /
                baseline.misses) * 100;

        $("missImprovement").textContent =
            describeChange(missChange, "fewer", "more");
    }

    const accuracyChange =
        assisted.accuracy - baseline.accuracy;

    const roundedChange = Math.round(accuracyChange);

    $("accuracyImprovement").textContent =
        `${roundedChange > 0 ? "+" : ""}${roundedChange} pp`;

    const rows = [
        [
            "Completion time",
            `${baseline.time.toFixed(1)}s`,
            `${assisted.time.toFixed(1)}s`
        ],
        [
            "Targets completed",
            `${baseline.hits}/${TOTAL_TARGETS}`,
            `${assisted.hits}/${TOTAL_TARGETS}`
        ],
        [
            "Missed clicks",
            baseline.misses,
            assisted.misses
        ],
        [
            "Selection rate",
            `${Math.round(baseline.accuracy)}%`,
            `${Math.round(assisted.accuracy)}%`
        ]
    ];

    const body = $("resultsBody");
    body.replaceChildren();

    rows.forEach(row => {
        const tr = document.createElement("tr");

        row.forEach(value => {
            const td = document.createElement("td");
            td.textContent = value;
            tr.append(td);
        });

        body.append(tr);
    });

    $("resultsCard").hidden = false;
    $("restart").focus({ preventScroll: true });
    $("resultsCard").scrollIntoView({ block: "start" });
}

// Restart the entire comparison

function restartDemo() {
    phase = "baseline";
    running = false;

    results.baseline = null;
    results.assisted = null;

    resetStats();

    $("step1").className = "step active";
    $("step2").className = "step";
    $("step3").className = "step";

    $("testLabel").textContent = "TEST 01";
    $("testTitle").textContent = "Without EasyClick";

    $("instructions").textContent =
        "Disable EasyClick using the extension popup. " +
        "Then start the challenge.";

    $("modeLabel").textContent = "UNASSISTED";
    $("modeLabel").className = "mode";

    $("startTest").textContent = "Start baseline test";
    $("startTest").hidden = false;
    $("nextTest").hidden = true;
    $("resultsCard").hidden = true;
    $("testStatus").textContent = "";

    showPlaceholder(
        "Ready when you are.",
        "Start the challenge to reveal the targets."
    );

    $("startTest").focus({ preventScroll: true });
    $("testCard").scrollIntoView({ block: "start" });
}

// Event listeners

$("startTest").addEventListener("click", startTest);
$("nextTest").addEventListener("click", prepareAssistedTest);
$("restart").addEventListener("click", restartDemo);
