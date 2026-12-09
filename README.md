
# EasyClick

**Make precision optional, not a requirement for using the internet.**

EasyClick is an accessibility-focused Chrome extension designed to make interacting with websites easier for people who experience hand tremors, reduced motor control, or difficulty with precise mouse movements.

It aims to make small interactive targets easier to activate by allowing users to click near a target instead of requiring pixel-perfect accuracy.

## The Problem

Many websites contain small buttons, links and other interactive elements that require precise mouse movements.

For people with hand tremors or reduced motor control, accurately positioning a cursor over these elements can be difficult. A click that misses a target by only a few pixels may fail completely.

EasyClick explores a browser-level solution to this problem by improving the effective clickable area of suitable targets.

## Features

### Implemented

- **Interactive element detection:** Identifies interactive elements on webpages, including native buttons, links and form controls.
- **Click assistance:** Redirects slightly inaccurate clicks towards a nearby eligible button when there is one unambiguous candidate.
- **Adjustable sensitivity:** Allows users to control how forgiving the click-assistance radius is.
- **Enable/disable control:** Users can switch click assistance on or off through the extension popup.
- **Target highlighting:** Provides optional visual highlighting of detected interactive targets.
- **Persistent settings:** Saves user preferences using Chrome Storage Sync.
- **Demonstration website:** Includes a controlled environment for comparing ordinary clicking with EasyClick-assisted clicking.

### Not yet implemented

- Protection against accidental repeated clicks.
- Broader click redirection support for different types of interactive elements.

These are potential future improvements and should not be considered completed features.

## Technology Stack

- JavaScript (Vanilla)
- HTML5
- CSS3
- Chrome Extensions Manifest V3
- Chrome Storage API
- Chrome Runtime Messaging API

No external frameworks or runtime dependencies are required.

## Installation

EasyClick is currently distributed as an unpacked Chrome extension.

1. Clone or download this repository.
2. Open Google Chrome.
3. Navigate to `chrome://extensions`.
4. Enable **Developer mode**.
5. Select **Load unpacked**.
6. Select the EasyClick project folder containing `manifest.json`.
7. Pin EasyClick to the Chrome toolbar for convenient access.

The extension may request permission to operate on websites. Allow the required site access through Chrome's extension permissions.

## Usage

1. Open a website after installing EasyClick.
2. Click the pinned EasyClick extension icon.
3. Enable or disable click assistance using the popup.
4. Adjust sensitivity using the available settings.
5. Optionally enable target highlighting.

When assistance is enabled, EasyClick checks whether a click outside an eligible button is sufficiently close to that button.

It redirects the click only when exactly one eligible nearby target is identified. When the intended target is ambiguous, EasyClick does not guess.

## Running the Demonstration

The repository includes a demonstration website in the `demo/` directory.

On Windows PowerShell, navigate to the project directory and run:

```powershell
py -m http.server 8000 --directory .
```

Then open:

http://127.0.0.1:8000/demo/index.html

The demonstration provides small interactive targets that can be tested with and without EasyClick.

For a fair comparison:

- Test ordinary clicking with EasyClick disabled.
- Test assisted clicking with EasyClick enabled.
- Experiment with different sensitivity settings.
- Compare how accurately the targets need to be clicked.

The demonstration is a controlled prototype. Extension mode is selected manually and is not independently verified by the demonstration page.

## Technical Limitations

EasyClick operates at webpage level. It does not stabilise the operating-system mouse cursor.

Click redirection currently focuses on eligible native buttons and requires an unambiguous nearby target.

The extension uses programmatically generated clicks to activate redirected targets. Browsers distinguish these from genuine user input, and some websites may reject synthetic clicks or behave differently.

EasyClick therefore cannot guarantee compatibility with every website.

The extension also avoids redirecting clicks when:
- The click already lands on an interactive element.
- No eligible target is sufficiently close.
- Multiple eligible targets compete for the same click.
- The event is not a suitable trusted mouse click.

Further testing with different websites and users is necessary before making broader accessibility claims.

## AI and Development Tools Disclosure

AI tools were used to assist with project planning, implementation, debugging and documentation.

The development team reviewed and tested the resulting implementation, including browser-based testing of the click-assistance behaviour.

The project uses conventional JavaScript and Chrome Extension APIs. A Gemini API integration is not currently implemented in this version.

## Project Status

The core Chrome extension prototype has been implemented and tested in a controlled browser demonstration.

The main demonstrated capabilities are interactive target detection, click redirection, sensitivity adjustment and user-controlled activation.

Further development is needed to improve compatibility, expand target support and validate accessibility benefits with real users.

## Team

Developed for the **Brunel Winter Agentic Hackathon 2026**.
