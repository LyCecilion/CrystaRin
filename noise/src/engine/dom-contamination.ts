// SPDX-License-Identifier: GPL-3.0-only
import type { AreaFrame, Stage } from "./types";
import {
	createContaminationState, resetContamination, sampleDomCoverage, updateContamination,
	type ContaminationKind, type ContaminationState, type DomCoverage, type DomRect,
} from "./dom-contamination-state";
import { healingProgress, impulseAt } from "./dom-visuals";
import type { DomPatch } from "./dom-patches";
import { type DomGeometry, watchDomGeometry } from "./dom-geometry";

interface Target {
	element: HTMLElement;
	kind: ContaminationKind;
	seed: number;
	state: ContaminationState;
	rect: DomRect;
	visible: DomRect;
	coverage: DomCoverage;
	patch: DomCoverage;
	transferred: number;
	paint: DomPatch | null;
	inkDirty: boolean;
	/** Last covered level, retained while the reconstruction wipe advances. */
	hold: number;
	/** Song seconds since the last touch, used to drive the reconstruction. */
	quiet: number;
	heal: number;
	burst: number;
	contact: boolean;
}

interface DomPointer { x: number; y: number; present: boolean; strength: number; allowed?: boolean }

const cards = ".post-card-wrapper, #left-sidebar .card-base, #right-sidebar .card-base, #category-bar, #top-row, footer";
const texts = ".post-card-title, .post-card-content .description, .post-meta, .post-card-bottom-tags a, #category-bar a, #top-row a, #left-sidebar .text-center, #right-sidebar .text-center, footer p";
const images = ".post-card-wrapper img, img.profile-avatar-image, .profile-avatar-image img";
const emptyBounds = (): DomCoverage => ({ fraction: 0, left: 0, top: 0, width: 0, height: 0 });
const rect = (): DomRect => ({ left: 0, top: 0, width: 0, height: 0 });
const fadeStart = 69;
const fadeEnd = 69.6;

function clamp01(value: number): number {
	return Math.max(0, Math.min(1, value));
}

let colorContext: CanvasRenderingContext2D | null = null;
const colorCache = new Map<string, [number, number, number, number] | null>();

/** Resolve any CSS colour (rgb, oklch, color-mix…) to premultiplied-friendly RGBA. */
function colorTuple(value: string): [number, number, number, number] | null {
	const cached = colorCache.get(value);
	if (cached !== undefined) return cached;
	if (!colorContext) {
		const canvas = document.createElement("canvas");
		canvas.width = canvas.height = 1;
		colorContext = canvas.getContext("2d", { willReadFrequently: true });
	}
	if (!colorContext) return null;
	colorContext.fillStyle = "#010203";
	colorContext.fillStyle = value;
	if (colorContext.fillStyle === "#010203") {
		colorCache.set(value, null);
		return null;
	}
	colorContext.clearRect(0, 0, 1, 1);
	colorContext.fillRect(0, 0, 1, 1);
	const data = colorContext.getImageData(0, 0, 1, 1).data;
	const tuple: [number, number, number, number] = [data[0], data[1], data[2], data[3] / 255];
	colorCache.set(value, tuple);
	return tuple;
}

/**
 * Composite every ancestor background into one opaque paper colour. Text patches
 * paint this behind the rasterized glyphs so the intact sentence cannot show
 * through; semi-transparent cards are resolved instead of copied verbatim.
 */
function backdropColor(element: HTMLElement): number[] {
	const layers: [number, number, number, number][] = [];
	for (let node: HTMLElement | null = element; node; node = node.parentElement) {
		const color = colorTuple(getComputedStyle(node).backgroundColor);
		if (color && color[3] > 0.001) layers.push(color);
	}
	let red = 16;
	let green = 16;
	let blue = 24;
	let alpha = 1;
	for (let index = layers.length - 1; index >= 0; index--) {
		const [topR, topG, topB, topA] = layers[index];
		const outA = topA + alpha * (1 - topA);
		red = outA > 0 ? (topR * topA + red * alpha * (1 - topA)) / outA : red;
		green = outA > 0 ? (topG * topA + green * alpha * (1 - topA)) / outA : green;
		blue = outA > 0 ? (topB * topA + blue * alpha * (1 - topA)) / outA : blue;
		alpha = outA;
	}
	return [Math.round(red) / 255, Math.round(green) / 255, Math.round(blue) / 255];
}

function remember(target: Target, left: number, top: number, width: number, height: number): void {
	const patch = target.patch;
	left = Math.max(0, left);
	top = Math.max(0, top);
	const right = Math.min(1, left + width);
	const bottom = Math.min(1, top + height);
	if (right <= left || bottom <= top) return;
	if (patch.width && patch.height) {
		const oldRight = patch.left + patch.width;
		const oldBottom = patch.top + patch.height;
		patch.left = Math.min(left, patch.left);
		patch.top = Math.min(top, patch.top);
		patch.width = Math.max(right, oldRight) - patch.left;
		patch.height = Math.max(bottom, oldBottom) - patch.top;
	} else {
		patch.left = left;
		patch.top = top;
		patch.width = right - left;
		patch.height = bottom - top;
	}
}


function heatAt(pointer: DomPointer | undefined, box: DomRect): number {
	if (!pointer?.present || pointer.allowed === false || !(pointer.strength > 0) || !(box.width > 0 && box.height > 0)) return 0;
	const x = Math.max(box.left, Math.min(pointer.x, box.left + box.width));
	const y = Math.max(box.top, Math.min(pointer.y, box.top + box.height));
	const distance = Math.hypot(pointer.x - x, pointer.y - y);
	const reach = Math.max(160, Math.max(box.width, box.height) * 0.55);
	return Math.max(0, 1 - distance / reach) * Math.min(1, pointer.strength);
}

function updatePatch(target: Target, paint: DomPatch): boolean {
	const full = target.rect;
	const visible = target.visible;
	const left = Math.max(target.patch.left * full.width, visible.left - full.left);
	const top = Math.max(target.patch.top * full.height, visible.top - full.top);
	const right = Math.min((target.patch.left + target.patch.width) * full.width, visible.left + visible.width - full.left);
	const bottom = Math.min((target.patch.top + target.patch.height) * full.height, visible.top + visible.height - full.top);
	// The wipe moves the whole patch's top edge down, revealing the intact source.
	const wipe = Math.min(bottom, Math.max(top, target.heal * full.height));
	if (right <= left || bottom <= wipe) return false;
	paint.clip[0] = left;
	paint.clip[1] = wipe;
	paint.clip[2] = right;
	paint.clip[3] = bottom;
	return true;
}

export interface ContaminationLayer {
	patches: DomPatch[];
	time: number;
	opacity: number;
}

interface DomContamination {
	readonly layer: ContaminationLayer;
	/** Returns false after retirement or when there is no drawable source. */
	prepare(songTime: number): boolean;
	infectPath(fromX: number, fromY: number, toX: number, toY: number, strength: number): void;
	sample(areas: readonly AreaFrame[], stage: Stage, songTime: number, playing: boolean, pointer?: DomPointer): void;
	reset(): void;
	dispose(): void;
}

/** Follow the live elements; only source ink, never screen coordinates, is cached. */
export function mountDomContamination(): DomContamination {
	const layer: ContaminationLayer = { patches: [], time: 0, opacity: 1 };
	let viewport: HTMLElement | null = null;
	let geometry: DomGeometry | null = null;
	const targets: Target[] = [];
	let previousTime: number | null = null;

	function removePaint(target: Target): void {
		target.paint?.raster?.dispose();
		target.paint = null;
		target.hold = 0;
		target.quiet = 0;
		target.heal = 0;
		target.burst = 0;
		target.contact = false;
		target.patch.width = target.patch.height = 0;
		target.element.removeAttribute("data-noise-dom-state");
	}

	function reset(): void {
		geometry?.dispose();
		geometry = null;
		layer.patches.length = 0;
		viewport = null;
		previousTime = null;
		for (const target of targets) {
			removePaint(target);
			resetContamination(target.state);
		}
		targets.length = 0;
	}

	function createPaint(target: Target): DomPatch {
		const { element, kind, rect, seed } = target;
		const style = getComputedStyle(element);
		const radius = (value: string): number => Math.min(rect.width / 2, rect.height / 2,
			parseFloat(value) * (value.includes("%") ? Math.min(rect.width, rect.height) / 100 : 1));
		target.inkDirty = false;
		return {
			element, kind, rect, seed, width: rect.width, height: rect.height, dpr: devicePixelRatio,
			raster: null, clip: new Float32Array(4), amount: 0, heat: 0, heal: 0, hotX: 0, hotY: 0,
			paper: kind === "text" ? backdropColor(element) : [0, 0, 0],
			radii: [radius(style.borderTopLeftRadius), radius(style.borderTopRightRadius),
				radius(style.borderBottomRightRadius), radius(style.borderBottomLeftRadius)],
		};
	}

	function discover(source: HTMLElement): void {
		reset();
		viewport = source;
		let seed = 1;
		const add = (selector: string, kind: ContaminationKind): void => {
			for (const element of source.querySelectorAll<HTMLElement>(selector)) {
				if (element.closest("[data-noise-ui]")) continue;
				targets.push({
					element, kind,
					seed: ((seed++ * 2654435761) >>> 0),
					state: createContaminationState(),
					rect: rect(), visible: rect(),
					coverage: emptyBounds(), patch: emptyBounds(),
					transferred: 0, paint: null, inkDirty: false,
					hold: 0, quiet: 0, heal: 0, burst: 0, contact: false,
				});
			}
		};
		add(cards, "card");
		add(images, "image");
		add(texts, "text");
		geometry = watchDomGeometry(source, targets);
	}

	// Measure once BEFORE sweeping all coalesced pointer segments and before any paint writes.
	function prepare(songTime: number): boolean {
		// Retire the complete adapter, not just its opacity. A backwards seek will
		// discover the live source again; late frames do not even query the DOM.
		if (songTime >= fadeEnd) {
			if (viewport) reset();
			return false;
		}
		const source = document.querySelector<HTMLElement>("[data-noise-native-viewport]");
		if (!source) { if (viewport) reset(); return false; }
		if (source !== viewport) discover(source);
		geometry?.refresh();
		const progress = clamp01((songTime - fadeStart) / (fadeEnd - fadeStart));
		layer.opacity = 1 - progress * progress * (3 - 2 * progress);
		return true;
	}

	function infectPath(fromX: number, fromY: number, toX: number, toY: number, strength: number): void {
		if (!(strength > 0)) return;
		const dx = toX - fromX;
		const dy = toY - fromY;
		for (const target of targets) {
			const box = target.visible;
			if (!box.width || !box.height) continue;
			let enter = 0;
			let leave = 1;
			if (dx === 0) { if (fromX < box.left || fromX > box.left + box.width) continue; }
			else {
				const a = (box.left - fromX) / dx;
				const b = (box.left + box.width - fromX) / dx;
				enter = Math.max(enter, Math.min(a, b)); leave = Math.min(leave, Math.max(a, b));
			}
			if (dy === 0) { if (fromY < box.top || fromY > box.top + box.height) continue; }
			else {
				const a = (box.top - fromY) / dy;
				const b = (box.top + box.height - fromY) / dy;
				enter = Math.max(enter, Math.min(a, b)); leave = Math.min(leave, Math.max(a, b));
			}
			if (leave < enter) continue;
			const x1 = fromX + dx * enter;
			const y1 = fromY + dy * enter;
			const x2 = fromX + dx * leave;
			const y2 = fromY + dy * leave;
			const full = target.rect;
			const left = Math.max(box.left, Math.min(x1, x2) - 8);
			const top = Math.max(box.top, Math.min(y1, y2) - 8);
			const right = Math.min(box.left + box.width, Math.max(x1, x2) + 8);
			const bottom = Math.min(box.top + box.height, Math.max(y1, y2) + 8);
			remember(target, (left - full.left) / full.width, (top - full.top) / full.height,
				(right - left) / full.width, (bottom - top) / full.height);
			target.transferred = Math.max(target.transferred, strength);
		}
	}

	function sample(
		areas: readonly AreaFrame[],
		stage: Stage,
		songTime: number,
		playing: boolean,
		pointer?: DomPointer,
	): void {
		if (!viewport) return;
		layer.time = songTime;
		layer.patches.length = 0;
		const delta = playing && previousTime !== null ? Math.max(0, songTime - previousTime) : 0;
		previousTime = songTime;
		const pulse = impulseAt(songTime);
		for (const target of targets) {
			const full = target.rect;
			const visible = target.visible;
			const coverage = target.coverage;
			sampleDomCoverage(coverage, areas, stage, visible);
			const contact = coverage.fraction > 0 || target.transferred > 0;
			if (coverage.fraction > 0 && full.width && full.height) {
				remember(target,
					(visible.left - full.left + coverage.left * visible.width) / full.width,
					(visible.top - full.top + coverage.top * visible.height) / full.height,
					coverage.width * visible.width / full.width,
					coverage.height * visible.height / full.height);
				coverage.fraction *= visible.width * visible.height / (full.width * full.height);
			}
			updateContamination(target.state, target.kind, coverage.fraction, target.transferred, songTime, delta);
			target.transferred = 0;
			const level = target.state.strength;
			const heat = heatAt(pointer, visible);
			if (contact) {
				target.quiet = 0;
				target.heal = 0;
				// The last covered frame is what the afterglow has to preserve; taking
				// a historical maximum would make the effect jump after a fade-out.
				target.hold = level;
				if (!target.contact) target.burst = 0.85;
			} else {
				target.quiet += delta;
				target.heal = healingProgress(target.quiet);
			}
			target.contact = contact;
			target.burst = Math.max(0, target.burst - delta * 5);
			// Direct contact tracks the field; after it leaves, the held peak is
			// what the reconstruction wipe erases over the next few seconds.
			const base = contact ? level : Math.max(level, target.hold * (1 - target.heal));
			const visual = Math.min(1, base * (1 + pulse * 0.7) + target.burst * 0.3);
			if (visual < 0.002 || target.heal >= 0.999) {
				if (target.paint) removePaint(target);
				continue;
			}
			if (!full.width || !full.height || !visible.width || !visible.height) {
				target.element.removeAttribute("data-noise-dom-state");
				continue;
			}
			let paint = target.paint;
			if (!paint || target.inkDirty || paint.width !== full.width || paint.height !== full.height || paint.dpr !== devicePixelRatio) {
				paint?.raster?.dispose();
				target.paint = paint = createPaint(target);
			}
			if (!updatePatch(target, paint)) continue;
			paint.amount = Math.round(clamp01(visual) * 255) / 255;
			paint.heat = heat;
			paint.heal = target.heal;
			paint.hotX = pointer?.present ? Math.max(0, Math.min(pointer.x - full.left, full.width)) : full.width / 2;
			paint.hotY = pointer?.present ? Math.max(0, Math.min(pointer.y - full.top, full.height)) : full.height / 2;
			layer.patches.push(paint);
			const state = coverage.fraction > 0 ? "covered" : target.heal > 0 ? "healing" : "residual";
			if (target.element.dataset.noiseDomState !== state) target.element.dataset.noiseDomState = state;
		}
	}

	return { layer, prepare, infectPath, sample, reset, dispose: reset };
}
