
# EasyClick — Agent Instructions

## 1. Project Overview

EasyClick is an accessibility-focused Chrome extension designed to make website interactions easier for people who experience hand tremors, reduced motor control, or difficulty with precise mouse movements.

**Tagline:** Make precision optional, not a requirement for using the internet.

The project improves the effective clickable areas of suitable webpage targets without unnecessarily changing the website's visual appearance.

The project was developed for the Brunel Winter Agentic Hackathon 2026.

## 2. Technology Stack

- JavaScript (Vanilla)
- HTML5
- CSS3
- Chrome Extensions Manifest V3
- Chrome Storage API
- Chrome Runtime Messaging API

Avoid introducing frameworks, libraries, build tools, databases or backend servers unless explicitly agreed upon by the developers.

The extension should remain lightweight and runnable locally in Chrome.

## 3. Project Structure

```text
EasyClick/
├── AGENTS.md
├── README.md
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
└── .gitignore
```

Inspect the actual repository before assuming that this structure or every listed file remains unchanged.

## 4. Current Implementation Status

### Implemented

1. **Interactive Element Detection**
   - Detects native buttons, links, form controls and other relevant interactive elements.
   - Excludes many hidden, disabled and otherwise unsuitable elements.
   - Uses mutation observation to track webpage changes.

2. **Click Assistance**
   - Identifies eligible nearby native buttons.
   - Calculates distance between the click position and candidate target boundaries.
   - Redirects the click when exactly one eligible candidate is found.
   - Avoids guessing when multiple candidates compete.

3. **Adjustable Sensitivity**
   - Supports a sensitivity value from 0 to 100.
   - Uses sensitivity to determine the maximum click-assistance radius.
   - The current maximum radius is 48 CSS pixels.

4. **Target Highlighting**
   - Optionally highlights detected interactive targets.
   - Highlighting follows the enabled and highlightTargets settings.

5. **Extension Controls**
   - Provides popup controls for enabling and disabling assistance.
   - Supports configurable settings through the extension interfaces.

6. **Persistent Settings**
   - Stores settings using chrome.storage.sync.
   - Uses the background service worker to coordinate settings updates.

7. **Demonstration Website**
   - Provides a controlled comparison between ordinary and assisted clicking.
   - Allows users to test inaccurate clicks against small interactive targets.

### Not Implemented or Not Fully Verified

- `preventRepeatedClicks` exists in the settings structure but repeated-click protection is not implemented in the click-assistance engine.
- Click redirection is currently limited to eligible native buttons.
- Universal website compatibility has not been established.
- Accessibility benefits have not been validated through formal user testing.
- Gemini API integration is not currently implemented.

Never describe these outstanding capabilities as completed.

## 5. Settings Contract

Use the existing settings structure:

```javascript
const easyClickSettings = {
    enabled: true,
    sensitivity: 50,
    preventRepeatedClicks: true,
    highlightTargets: true
};
```

Persist settings using `chrome.storage.sync`.

Keep settings consistent across the popup, options page, background service worker and content scripts.

Important: the presence of `preventRepeatedClicks` in this object does not mean its functionality is implemented.

Do not introduce alternative setting names or incompatible structures without agreement.

## 6. Component Responsibilities

### Background Service Worker

File: `background/service-worker.js`

Responsibilities:

- Handle extension-level messages.
- Coordinate settings retrieval and updates.
- Validate settings.
- Persist settings.
- Manage extension lifecycle events.

### Content Scripts

Files:

- `content/detector.js`
- `content/click-assistance.js`
- `content/styles.css`

Responsibilities:

- Detect interactive webpage elements.
- Maintain the current target collection.
- Determine suitable nearby click targets.
- Implement click assistance.
- Manage optional visual highlighting.
- Preserve normal website functionality wherever possible.

Keep detection logic separate from click-assistance logic.

### Popup Interface

Files:

- `popup/popup.html`
- `popup/popup.css`
- `popup/popup.js`

Responsibilities:

- Provide the extension popup interface.
- Allow users to enable or disable assistance.
- Display and update relevant settings.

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
- Demonstrate inaccurate clicking.
- Compare ordinary and assisted interaction outcomes.

The demo currently relies on manually selecting extension mode. Do not claim that it independently verifies the extension state.

## 7. Communication Contract

Use consistent message names:

- `GET_SETTINGS`
- `UPDATE_SETTINGS`
- `TOGGLE_ASSISTANCE`

Expected message structures:

```text
GET_SETTINGS:
Request: { type: 'GET_SETTINGS' }
Success: { success: true, settings: EasyClickSettings }

UPDATE_SETTINGS:
Request: {
  type: 'UPDATE_SETTINGS',
  payload: { settings: Partial<EasyClickSettings> }
}
Success: { success: true, settings: EasyClickSettings }

TOGGLE_ASSISTANCE:
Request: {
  type: 'TOGGLE_ASSISTANCE',
  payload: { enabled: boolean }
}
Success: { success: true, settings: EasyClickSettings }

Errors:
{
  success: false,
  error: {
    code: string,
    message: string
  }
}
```

Successful responses must return the complete current settings object.

Partial updates must preserve unspecified settings.

Avoid unnecessary direct dependencies between components.

## 8. Engineering Principles

- Prefer readable, maintainable JavaScript.
- Use meaningful variable and function names.
- Keep modules focused on one responsibility.
- Avoid unnecessary abstractions.
- Validate external settings and messages.
- Handle missing elements and invalid settings safely.
- Consider performance when observing or processing webpage elements.
- Avoid excessive DOM operations.
- Preserve existing website functionality.
- Use comments to explain non-obvious decisions.
- Treat accessibility as a core requirement.

## 9. Testing and Validation

Before changing code:

1. Inspect the existing implementation.
2. Understand the relevant files and their dependencies.
3. Identify which features are already working.
4. Avoid duplicating existing functionality.

Useful validation commands:

```powershell
node --check .\background\service-worker.js
node --check .\content\detector.js
node --check .\content\click-assistance.js
node --check .\popup\popup.js
node --check .\options\options.js
node --check .\demo\demo.js
```

Run applicable checks after modifying JavaScript files.

For browser testing:

1. Reload the extension from `chrome://extensions`.
2. Refresh the target webpage.
3. Check the extension popup.
4. Test both enabled and disabled states.
5. Test different sensitivity values.
6. Inspect browser console errors.
7. Test ambiguous and inaccurate clicks.

The demo can be served locally using:

```powershell
py -m http.server 8000 --directory .
```

Open:

`http://127.0.0.1:8000/demo/index.html`

## 10. Important Technical Limitations

Chrome extensions cannot directly stabilise the operating-system mouse cursor through ordinary content scripts.

EasyClick operates at webpage level.

Synthetic clicks are not equivalent to genuine trusted user input. Some websites may reject them or behave differently.

Therefore:

- Never claim universal website compatibility.
- Never assume synthetic clicks behave identically to genuine user input.
- Avoid redirecting ambiguous clicks.
- Consider overlapping elements.
- Avoid interfering with scrolling, dragging, text selection and keyboard interaction.
- Do not suppress legitimate repeated actions without careful implementation and testing.

## 11. Team Responsibilities

### Core Engine Development

Responsible for:

- `manifest.json`
- `background/`
- `content/`
- Core extension logic.
- Integration and debugging.

### Frontend Development

Responsible for:

- `popup/`
- Popup visual design and user experience.
- Frontend implementation.

### Shared Responsibilities

- Options interface.
- Demonstration website.
- Documentation.
- Integration and testing decisions.

Do not independently modify another developer's files without agreement.

Coordinate changes to shared files, particularly `manifest.json`.

## 12. Git and Collaboration Rules

- `main` is the stable integration branch.
- Core engine development has used `feature/core-engine`.
- Frontend development has used the `frontend` branch.
- Inspect the current branch and working tree before making changes.
- Coordinate changes to shared files.
- Review changes before merging.
- Do not overwrite another developer's work.
- Do not use destructive Git commands to discard work.
- Do not commit, push, merge or delete branches unless explicitly instructed.

## 13. Agent Behaviour Rules

When working on EasyClick:

1. Inspect the existing implementation before proposing changes.
2. Understand relevant files and their dependencies.
3. Explain the intended approach before substantial changes.
4. Prefer small, incremental implementations.
5. Do not rewrite working code unnecessarily.
6. Do not introduce dependencies without approval.
7. Do not modify files outside the requested scope.
8. Do not modify another developer's files without agreement.
9. Report files changed and explain important implementation decisions.
10. Identify limitations and potential regressions honestly.

The developer wants to understand the code, not merely receive generated solutions. Explain important engineering decisions and trade-offs when implementing features.

**Most importantly: Do not sacrifice reliability, accessibility or maintainability for the sake of adding more features.**
