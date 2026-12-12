// SPDX-License-Identifier: GPL-3.0-only
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const bundle = await build({
	stdin: {
		contents: `export { createGpuMasks } from "./src/engine/phira-gpu-masks";
			export { createPhiraMasks } from "./src/engine/phira-masks";
			export { loadPhiraAssets } from "./src/engine/phira-material";`,
		resolveDir: fileURLToPath(new URL("../", import.meta.url)),
	},
	bundle: true, write: false, format: "iife", globalName: "maskRegression",
	loader: { ".png": "dataurl", ".frag": "text" },
});
const browser = await chromium.launch({
	executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
	headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
try {
	const page = await browser.newPage();
	await page.setContent("<!doctype html><title>Noise mask GPU regression</title>");
	await page.addScriptTag({ content: bundle.outputFiles[0].text });
	const { frames, failures } = await page.evaluate(async () => {
		const { createGpuMasks, createPhiraMasks, loadPhiraAssets } = maskRegression;
		const gl = document.createElement("canvas").getContext("webgl2");
		if (!gl) throw new Error("Mask regression requires WebGL 2");
		const fbo = gl.createFramebuffer();
		if (!fbo) throw new Error("Cannot allocate mask readback framebuffer");
		const failures = [];
		let frames = 0;
		function compare(label, width, actual, expected) {
			if (actual.length !== expected.length) throw new Error(`${label}: expected ${expected.length} bytes, got ${actual.length}`);
			const counts = [0, 0, 0, 0];
			let first = -1, maxDelta = 0;
			for (let i = 0; i < expected.length; i++) {
				if (actual[i] === expected[i]) continue;
				if (first < 0) first = i;
				counts[i % 4]++;
				maxDelta = Math.max(maxDelta, Math.abs(actual[i] - expected[i]));
			}
			if (first < 0) return;
			const p = Math.floor(first / 4);
			failures.push(`${label}: mismatched RGBA counts [${counts}], max delta ${maxDelta}; first at (${p % width},${Math.floor(p / width)}) ${"RGBA"[first % 4]}: GPU ${actual[first]}, CPU ${expected[first]}`);
		}
		function exercise(displacement, run) {
			const gpu = createGpuMasks(gl, displacement);
			try {
				run((label, areas, time = 0, stage = full, width = 320, height = 192, dpr = 1) => {
					// A fresh oracle cannot accidentally share a stale geometry/time cache with the GPU path.
					const expected = createPhiraMasks(displacement).render(width, height, dpr, stage, areas, time);
					const result = gpu.render(width, height, dpr, stage, areas, time);
					if (result.width !== expected.width || result.height !== expected.height) {
						throw new Error(`${label}: GPU ${result.width}x${result.height}, CPU ${expected.width}x${expected.height}`);
					}
					gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fbo);
					gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, result.effect, 0);
					if (gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error(`${label}: incomplete mask framebuffer`);
					// Both the native CPU upload and WebGL readback use bottom-up rows.
					const pixels = new Uint8Array(expected.rgba.length);
					gl.readPixels(0, 0, result.width, result.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
					gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
					const error = gl.getError();
					if (error !== gl.NO_ERROR) throw new Error(`${label}: GL error 0x${error.toString(16)}`);
					compare(`${label} effect`, result.width, pixels, expected.rgba);
					compare(`${label} aux`, result.width, result.aux, expected.aux);
					frames++;
					return pixels;
				});
			} finally {
				gpu.dispose();
			}
		}
		const full = { left: 0, top: 0, width: 320, height: 192 };
		const area = (extra = {}) => ({ cx: 160, cy: 96, width: 320, height: 192, rotation: 0, phase: "active", opacity: 1, subtract: false, ...extra });
		try {
			// Isolate byte rounding and separable edge/glow propagation from displacement.
			exercise({ width: 1, height: 1, pixels: new Uint8Array([128, 128, 128, 255]) }, (check) => {
				check("initial empty", []);
				for (const phase of ["active", "ready", "disabled"]) {
					const normal = area({ phase, opacity: 0.5 });
					const inverse = area({ phase, subtract: true, opacity: 0.375 });
					check(`${phase} half + tenth`, [normal, area({ phase, opacity: 0.1 })]);
					for (let n = 1; n <= 3; n++) check(`${phase} subtract x${n}`, Array(n).fill(inverse));
					check(`${phase} hole`, [area({ phase }), area({ phase, width: 80, subtract: true })]);
				}
				// Every R8 input value, separated by dark texels so each contributes an exterior edge.
				const ramp = Array.from({ length: 256 }, (_, i) => area({ cx: 2 + 12 * (i % 16), cy: 2 + 12 * Math.floor(i / 16), width: 3, height: 3, opacity: i / 255 }));
				check("R8 ramp", ramp);
				check("inclusive endpoints and half-open clip", [area({ cx: 40, cy: 32, width: 80, height: 64 })], 0,
					{ left: 18, top: 10, width: 68, height: 52 });
				check("all four borders", [area({ width: 16 }), area({ height: 12, opacity: 0.5 })]);
			});
			const { block } = await loadPhiraAssets();
			exercise(block, (check) => {
				const moving = area({ cx: 94, cy: 68, width: 127, height: 79, rotation: 0.37, opacity: 0.63 });
				const areas = [moving, area({ cx: 102, width: 42, height: 54, subtract: true }),
					area({ phase: "ready", cx: 110, width: 180, opacity: 0.4, rotation: -0.52 }),
					area({ phase: "disabled", subtract: true, height: 42, opacity: 0.29 }),
					area({ phase: "ready", subtract: true, width: 68, opacity: 0.85 })];
				const first = check("mixed phases", areas);
				const next = check("time only", areas, 99.125);
				if (!next.some((v, i) => i % 4 === 0 && v !== first[i])) throw new Error("Displacement did not animate");
				check("repeat frame", areas, 99.125);
				moving.phase = "ready";
				check("in-place phase change", areas, 99.125);
				moving.phase = "active";
				moving.rotation = Math.PI / 2;
				moving.cx = 23;
				check("in-place movement", areas, 99.125);
				check("seek backwards", areas, 4.375);
				check("stage only", areas, 4.375, { left: 19, top: 13, width: 261, height: 154 });
				const crop = { left: -24.5, top: -8, width: 382, height: 216 };
				check("fractional DPR crop", areas, 73.25, crop, 333, 199, 1.25);
				check("clear mixed frame", [], 73.25, crop, 333, 199, 1.25);
				const desktop = { left: 0, top: 0, width: 2048, height: 1162 };
				check("desktop density and long edges", [area({ cx: 1024, cy: 581, width: 1300, height: 720, rotation: 0.35 }),
					area({ cx: 800, cy: 520, width: 275, height: 880, subtract: true })], 75.125, desktop, 2048, 1162, 1.25);
				check("minimum grid", [area()], 0, { left: 0, top: 0, width: 1, height: 1 }, 1, 1);
				check("restore after resize", areas, 0);
				check("clear again", []);
			});
		} finally {
			gl.deleteFramebuffer(fbo);
		}
		return { frames, failures };
	});
	assert.equal(failures.length, 0, failures.join("\n"));
	console.log(`Noise masks: ${frames} GPU frames matched CPU effect and aux byte-for-byte`);
} finally {
	await browser.close();
}
