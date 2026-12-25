// SPDX-License-Identifier: AGPL-3.0-or-later
// The widget's toolbar in the look of Nextcloud: there, a white box with a thin border is a text field.

const CSS = `
.freecadviewernc-host .fcstd-ui .fcstd-toolbar button:not(.active) {
	background: var(--color-primary-element-light);
	color: var(--color-primary-element-light-text);
	border-color: transparent;
	font-weight: bold;
}
.freecadviewernc-host .fcstd-ui .fcstd-toolbar button:not(:disabled):hover { border-color: var(--color-primary-element); }
.freecadviewernc-host .fcstd-ui .fcstd-toolbar button:disabled { opacity: 0.5; cursor: default; }
/* Nextcloud's styles take the arrow off drop-down lists */
.freecadviewernc-host .fcstd-ui .fcstd-toolbar select { appearance: auto; }
`

/** @param {HTMLElement} host element the widget is mounted in; the rules go away with it */
export function styleToolbar(host) {
	const style = document.createElement('style')
	style.textContent = CSS
	host.append(style)
}
