# EasyClick — Agent Instructions

## 1. Project Overview

EasyClick is an accessibility-focused Chrome extension designed to make website interactions easier for people who experience hand tremors, reduced motor control, or difficulty with precise mouse movements.

**Tagline:** Make precision optional, not a requirement for using the internet.

The core concept is to identify interactive webpage elements and improve their effective clickable areas without unnecessarily changing the website's visual appearance.

The project is being developed for the Brunel Winter Agentic Hackathon 2026.

## 2. Technology Stack

- JavaScript (Vanilla)
- HTML5
- CSS3
- Chrome Extensions Manifest V3
- Chrome Storage API
- Chrome Runtime Messaging API

Avoid introducing frameworks, libraries, build tools, databases, or backend servers unless explicitly agreed upon by the developers.

The initial prototype should remain lightweight and runnable locally in Chrome.

## 3. Planned Project Structure

```text
EasyClick/
├── AGENTS.md
├── manifest.json
├── background/
│   └── service-worker.js
├── content/
│   ├── detector.js
│   ├── click-assistance.js
│   └── styles.css
├── popup/
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
├── options/
│   ├── options.html
│   ├── options.css
│   └── options.js
├── demo/
│   ├── index.html
│   ├── demo.css
│   └── demo.js
├── assets/
├── README.md
└── .gitignore
```

This structure is the intended architecture. Do not create every file automatically without considering the current development task.

## 4. Feature Requirements

The planned features are:

1. Interactive Element Detection
   - Identify buttons, links, checkboxes, form controls and other relevant interactive elements.
   - Avoid treating arbitrary webpage content as clickable targets.

2. Click Assistance
   - Improve the effective clickable area of detected targets.
   - Resolve slightly inaccurate clicks to the most appropriate intended target.
   - Preserve normal website behaviour wherever possible.

3. Adjustable Sensitivity
   - Allow users to configure the degree of click assistance.
   - Sensitivity should initially range from 0 to 100.

4. Repeated Click Protection
   - Prevent accidental repeated activations where appropriate.
   - Never interfere unnecessarily with legitimate repeated interactions.

5. Target Highlighting
   - Optionally highlight detected interactive elements.
   - Highlighting must be configurable.

6. Extension Controls
   - Provide a simple popup for enabling or disabling assistance.
   - Provide settings for configuring assistance.

7. Demonstration
   - Build a controlled demonstration website comparing interaction with and without EasyClick.
   - Demonstrate missed clicks, successful interactions and completion times.

## 5. Settings Contract

Use the following initial settings structure:

```javascript
const easyClickSettings = {
    enabled: true,
    sensitivity: 50,
    preventRepeatedClicks: true,
    highlightTargets: true
};
```

Persist settings using `chrome.storage.sync`.

Keep settings consistent across the popup, options page and content scripts.

Do not introduce alternative setting names or incompatible structures without agreement.

## 6. Component Responsibilities

### Background Service Worker

File: `background/service-worker.js`

Responsibilities:
- Handle extension-level messages.
- Coordinate settings retrieval and updates.
- Communicate with content scripts where necessary.
- Manage extension lifecycle events.

### Content Script

Files:
- `content/detector.js`
- `content/click-assistance.js`
- `content/styles.css`

Responsibilities:
- Detect interactive webpage elements.
- Determine suitable click targets.
- Implement click assistance.
- Manage optional visual highlighting.
- Preserve normal webpage functionality.

Keep detection logic separate from click-assistance logic.

### Popup Interface

Files:
- `popup/popup.html`
- `popup/popup.css`
- `popup/popup.js`

Responsibilities:
- Provide a simple extension interface.
- Allow users to enable or disable assistance.
- Display relevant settings or status information.

The popup must communicate with the background service worker rather than directly manipulating webpage elements.

### Options Interface

Files:
- `options/options.html`
- `options/options.css`
- `options/options.js`

Responsibilities:
- Allow users to configure sensitivity and other preferences.
- Persist settings consistently.

### Demo Website

Files:
- `demo/index.html`
- `demo/demo.css`
- `demo/demo.js`

Responsibilities:
- Provide controlled interaction scenarios.
- Demonstrate the accessibility problem.
- Compare interaction outcomes with and without assistance.

## 7. Team Responsibilities

### Core Engine Developer

Responsible for:
- `manifest.json`
- `background/`
- `content/`
- Core extension logic.
- Integration and debugging.

### Frontend Developer

Responsible for:
- `popup/`
- Popup visual design and user experience.
- Frontend implementation.

### Shared Responsibilities

The options interface, demo website, documentation and integration decisions should be coordinated between developers.

Do not independently modify files owned by another developer without agreement.

In particular, changes to `manifest.json` must be coordinated because it affects the entire extension.

## 8. Communication Contract

Use consistent message names between extension components:

- `TOGGLE_ASSISTANCE`
- `UPDATE_SETTINGS`
- `GET_SETTINGS`

Keep message structures predictable and document their expected payloads and responses.

The messaging contract is:

```text
GET_SETTINGS:
Request: { type: 'GET_SETTINGS' }
Success: { success: true, settings: EasyClickSettings }

UPDATE_SETTINGS:
Request: { type: 'UPDATE_SETTINGS', payload: { settings: Partial<EasyClickSettings> } }
Success: { success: true, settings: EasyClickSettings }

TOGGLE_ASSISTANCE:
Request: { type: 'TOGGLE_ASSISTANCE', payload: { enabled: boolean } }
Success: { success: true, settings: EasyClickSettings }

Errors:
{ success: false, error: { code: string, message: string } }
```

Successful responses must always return the complete current settings object. Partial updates must preserve unspecified settings.

Avoid unnecessary direct dependencies between components.

## 9. Engineering Principles

- Prefer readable, maintainable JavaScript.
- Use meaningful variable and function names.
- Keep individual modules focused on one responsibility.
- Avoid unnecessary abstractions.
- Handle missing elements and invalid settings safely.
- Consider performance when observing or processing webpage elements.
- Avoid excessive DOM operations.
- Preserve existing website functionality.
- Use comments to explain non-obvious decisions, not every line of code.

Accessibility is a core requirement, not an optional enhancement.

## 10. Important Technical Limitations

Chrome extensions cannot directly stabilise the operating-system mouse cursor through ordinary content scripts.

EasyClick operates at webpage level.

Synthetic events may not be accepted by every website because browsers distinguish trusted user input from programmatically generated events.

Therefore:
- Do not claim universal website compatibility.
- Do not assume synthetic clicks behave identically to genuine user input.
- Test against controlled demonstration scenarios first.
- Consider overlapping elements and ambiguous click targets.
- Avoid interfering with scrolling, dragging, text selection, keyboard interaction or legitimate repeated actions.

## 11. Git and Collaboration Rules

- `main` is the stable integration branch.
- Core engine development uses `feature/core-engine`.
- Frontend development uses `feature/frontend`.
- Coordinate changes to shared files.
- Review changes before merging.
- Do not commit directly to `main`.
- Do not commit, push, merge or delete branches unless explicitly instructed.
- Do not overwrite another developer's work.

## 12. Agent Behaviour Rules

When working on EasyClick:

1. Inspect the existing implementation before proposing changes.
2. Understand the relevant files and their dependencies.
3. Explain the intended approach before making substantial changes.
4. Prefer small, incremental implementations.
5. Do not rewrite working code unnecessarily.
6. Do not introduce dependencies without approval.
7. Do not modify files outside the scope of the requested task.
8. Do not modify another developer's files without agreement.
9. Report files changed and explain important implementation decisions.
10. Identify limitations and potential regressions honestly.

The developer wants to understand the code, not merely receive generated solutions. Explain important engineering decisions and trade-offs when implementing features.

**Most importantly:** Do not sacrifice reliability, accessibility or maintainability for the sake of adding more features.
