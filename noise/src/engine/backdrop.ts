// SPDX-License-Identifier: GPL-3.0-only
export interface Backdrop {
	wavesPaused: boolean;
	typingPaused: boolean;
	cssPaused: boolean;
	frozen: boolean;
}
export const performanceBackdrop: Backdrop = { wavesPaused: true, typingPaused: true, cssPaused: false, frozen: false };

/** Only the music takeover owns these pauses. Exit restores the live blog. */
export function applyBackdrop(viewport: HTMLElement, state?: typeof performanceBackdrop): void {
	viewport.toggleAttribute("data-noise-pause-css", !!state?.cssPaused);
	for (const element of viewport.querySelectorAll("#header-waves canvas, .typewriter")) {
		const paused = !!(element.matches(".typewriter") ? state?.typingPaused : state?.wavesPaused);
		if (element.hasAttribute("data-animation-paused") === paused) continue;
		element.toggleAttribute("data-animation-paused", paused);
		element.dispatchEvent(new Event("animation-pause-change"));
	}
}
