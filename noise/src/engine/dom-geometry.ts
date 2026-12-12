// SPDX-License-Identifier: GPL-3.0-only
import type { DomRect } from "./dom-contamination-state";

interface GeometryTarget {
	element: HTMLElement;
	rect: DomRect;
	visible: DomRect;
	inkDirty: boolean;
}

interface Clip {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

export interface DomGeometry {
	refresh(): void;
	dispose(): void;
}

/** The source is inert. Only its geometry, never the sibling paint tree, invalidates this snapshot. */
export function watchDomGeometry(source: HTMLElement, targets: readonly GeometryTarget[]): DomGeometry {
	let dirty = true;
	let treeChanged = true;
	let animations: Animation[] = [];
	const invalidate = (): void => { dirty = true; };
	const sizes = new ResizeObserver(invalidate);
	const watched = new Set<Element>();
	const clips = new Map<HTMLElement, Clip>();
	const screen = { left: 0, top: 0, right: 0, bottom: 0 };

	function observeTree(): void {
		sizes.disconnect();
		watched.clear();
		watched.add(source);
		for (const target of targets) {
			if (!source.contains(target.element)) continue;
			for (let node: HTMLElement | null = target.element; node && !watched.has(node); node = node.parentElement) {
				watched.add(node);
			}
		}
		for (const node of watched) sizes.observe(node, { box: "border-box" });
		treeChanged = false;
	}

	function changed(records: MutationRecord[]): void {
		if (!records.length) return;
		for (const record of records) {
			if (record.attributeName === "data-noise-dom-state") continue;
			const key = record.attributeName;
			if (!key || key === "style" || key === "class" || key === "dir" || key === "src" || key === "srcset") {
				const node = record.target;
				for (const target of targets) {
					if (target.inkDirty) continue;
					if (target.element.contains(node) || node.contains(target.element)) target.inkDirty = true;
				}
			}
			if (record.type === "childList") treeChanged = true;
			dirty = true;
		}
	}
	const mutations = new MutationObserver(changed);
	const subtree = { attributes: true, childList: true, characterData: true, subtree: true };
	mutations.observe(source, subtree);
	mutations.observe(document.head, subtree);
	for (let parent = source.parentElement; parent; parent = parent.parentElement) {
		mutations.observe(parent, { attributes: true });
	}
	const events = new AbortController();
	const { signal } = events;
	// Capture before native takeover mirrors window.scrollY and requests paint synchronously.
	window.addEventListener("scroll", invalidate, { signal, capture: true, passive: true });
	window.addEventListener("resize", invalidate, { signal, capture: true });
	document.fonts.addEventListener("loadingdone", () => {
		for (const target of targets) if (!(target.element instanceof HTMLImageElement)) target.inkDirty = true;
		invalidate();
	}, { signal });
	document.head.addEventListener("load", invalidate, { signal, capture: true });
	source.addEventListener("transitionrun", invalidate, { signal, capture: true });
	source.addEventListener("animationstart", invalidate, { signal, capture: true });

	// Siblings share the intersection of their entire ancestor chain. Non-clipping
	// ancestors need neither a layout read nor a new rectangle.
	function clipFor(node: HTMLElement | null): Clip {
		if (!node || node === source) return screen;
		const cached = clips.get(node);
		if (cached) return cached;
		let clip = clipFor(node.parentElement);
		const style = getComputedStyle(node);
		const x = style.overflowX !== "visible";
		const y = style.overflowY !== "visible";
		if (x || y) {
			const bounds = node.getBoundingClientRect();
			clip = {
				left: x ? Math.max(clip.left, bounds.left) : clip.left,
				top: y ? Math.max(clip.top, bounds.top) : clip.top,
				right: x ? Math.min(clip.right, bounds.right) : clip.right,
				bottom: y ? Math.min(clip.bottom, bounds.bottom) : clip.bottom,
			};
		}
		clips.set(node, clip);
		return clip;
	}

	function refresh(): void {
		// A synchronous seek/paint can precede MutationObserver delivery.
		changed(mutations.takeRecords());
		if (!dirty && !animations.length) return;
		if (treeChanged) observeTree();
		// Transforms and opacity transitions do not trigger ResizeObserver. Include
		// their final frame, but ignore looping decorations outside target ancestry.
		if (dirty) {
			animations = source.getAnimations({ subtree: true }).filter(animation => {
				const effect = animation.effect;
				return effect instanceof KeyframeEffect && effect.target && watched.has(effect.target);
			});
		}
		if (animations.length) animations = animations.filter(animation => animation.playState === "running");
		dirty = false;
		clips.clear();
		screen.right = innerWidth;
		screen.bottom = innerHeight;
		for (const { element, rect, visible } of targets) {
			if (!watched.has(element) || !element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) {
				visible.width = visible.height = 0;
				continue;
			}
			const bounds = element.getBoundingClientRect();
			rect.left = bounds.left;
			rect.top = bounds.top;
			rect.width = bounds.width;
			rect.height = bounds.height;
			const clip = clipFor(element.parentElement);
			visible.left = Math.max(clip.left, bounds.left);
			visible.top = Math.max(clip.top, bounds.top);
			visible.width = Math.max(0, Math.min(clip.right, bounds.right) - visible.left);
			visible.height = Math.max(0, Math.min(clip.bottom, bounds.bottom) - visible.top);
		}
	}

	return {
		refresh,
		dispose() {
			events.abort();
			mutations.disconnect();
			sizes.disconnect();
		},
	};
}
