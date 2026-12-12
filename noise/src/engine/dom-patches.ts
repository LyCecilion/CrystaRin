// SPDX-License-Identifier: GPL-3.0-only
import type { ContaminationLayer } from "./dom-contamination";
import type { ContaminationKind, DomRect } from "./dom-contamination-state";
import { patchFragment } from "./dom-patch-shader";
import { createInkRenderer, type DomRaster } from "./dom-raster";
import { noiseUnit, sliceOffsets, type SliceOffset } from "./dom-visuals";

export interface DomPatch {
	element: HTMLElement;
	kind: ContaminationKind;
	seed: number;
	rect: DomRect;
	width: number;
	height: number;
	dpr: number;
	clip: Float32Array;
	radii: number[];
	paper: number[];
	amount: number;
	heal: number;
	heat: number;
	hotX: number;
	hotY: number;
	raster: DomRaster | null;
}

export interface PatchRenderer {
	render(layer: ContaminationLayer, destination: WebGLFramebuffer | null, width: number, height: number, brightness: number): void;
	readonly uploads: number;
	readonly pixels: number;
	dispose(): void;
}

const vertex = `#version 300 es
uniform vec2 viewport, origin, size;
uniform vec4 clipBox;
uniform vec2 turn;
out vec2 local;
void main() {
	vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
	local = mix(clipBox.xy, clipBox.zw, corner);
	vec2 center = size * 0.5;
	vec2 pos = origin + center + mat2(turn.x, turn.y, -turn.y, turn.x) * (local - center);
	gl_Position = vec4(pos / viewport * vec2(2.,-2.) + vec2(-1.,1.), 0., 1.);
}`;

const palette = [0x44d8e6, 0xf35b98, 0xffd54a, 0xff2b4d, 0xb388ff].map(rgb =>
	[(rgb >> 16) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255]);

function grainBytes(): Uint8Array {
	const data = new Uint8Array(64 * 64 * 4);
	let seed = 0x9e3779b9;
	for (let i = 0; i < data.length; i += 4) {
		seed ^= seed << 13;
		seed ^= seed >>> 17;
		seed ^= seed << 5;
		const value = seed & 255;
		if (value <= 150) continue;
		data[i] = data[i + 1] = data[i + 2] = Math.round(value * 96 / 255);
		data[i + 3] = 96;
	}
	return data;
}

/** Draw directly into the live scene. Only the 600ms group fade needs a separate target. */
export function createPatchRenderer(gl: WebGL2RenderingContext): PatchRenderer {
	const ink = createInkRenderer(gl);
	const vao = gl.createVertexArray();
	const grain = gl.createTexture();
	const programs: WebGLProgram[] = [];
	let fade: WebGLFramebuffer | null = null;
	let faded: WebGLTexture | null = null;
	let fadeWidth = 0;
	let fadeHeight = 0;
	function releaseFade(): void {
		gl.deleteTexture(faded);
		gl.deleteFramebuffer(fade);
		fade = faded = null;
		fadeWidth = fadeHeight = 0;
	}
	function dispose(): void {
		ink.dispose();
		gl.deleteVertexArray(vao);
		gl.deleteTexture(grain);
		releaseFade();
		for (const program of programs) gl.deleteProgram(program);
	}
	function link(vs: string, fs: string): WebGLProgram {
		const program = gl.createProgram();
		if (!program) throw new Error("Cannot allocate pollution program");
		programs.push(program);
		for (const source of [vs, fs]) {
			const shader = gl.createShader(source === vs ? gl.VERTEX_SHADER : gl.FRAGMENT_SHADER);
			if (!shader) throw new Error("Cannot allocate pollution shader");
			gl.shaderSource(shader, source);
			gl.compileShader(shader);
			gl.attachShader(program, shader);
			gl.deleteShader(shader);
			if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`Pollution shader: ${gl.getShaderInfoLog(shader)}`);
		}
		gl.linkProgram(program);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`Pollution: ${gl.getProgramInfoLog(program)}`);
		return program;
	}
	try {
		if (!grain || !vao) throw new Error("Cannot allocate pollution geometry");
		const program = link(vertex, patchFragment);
		const u: Record<string, WebGLUniformLocation | null> = {};
		for (const key of ["viewport", "origin", "size", "clipBox", "turn", "kind", "amount", "heat", "hotspot", "heal", "bar", "paper", "colorA", "colorB", "radii", "bands", "ink", "grain", "sceneOpacity"]) {
			u[key] = gl.getUniformLocation(program, key);
		}
		gl.useProgram(program);
		gl.uniform1i(u.ink, 0);
		gl.uniform1i(u.grain, 1);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, grain);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, grainBytes());
		gl.activeTexture(gl.TEXTURE0);
		const composite = link(`#version 300 es
		void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}`,
		`#version 300 es
		precision highp float;
		uniform highp sampler2D layer;
		uniform float opacity;
		out vec4 color;
		void main(){color=texelFetch(layer,ivec2(gl_FragCoord.xy),0)*opacity;}`);
		const opacity = gl.getUniformLocation(composite, "opacity");
		const offsets: SliceOffset[] = [];
		const bands = new Float32Array(12);
		let uploads = 0;
		let pixels = 0;
		return {
			get uploads() { return uploads; },
			get pixels() { return pixels; },
			dispose,
			render(layer, destination, width, height, brightness) {
				uploads = pixels = 0;
				if (fade && (layer.opacity >= 1 || !layer.patches.length)) releaseFade();
				if (!layer.patches.length) return;
				const tick = Math.floor(layer.time * 15);
				const glyphTick = Math.floor(layer.time * 10);
				for (const p of layer.patches) {
					if (p.kind === "card") continue;
					p.raster ??= ink.create(p.element, p.kind, p.width, p.height);
					const count = p.raster.update(p.amount, p.heal, glyphTick, p.seed);
					if (count) { uploads++; pixels += count; }
				}
				const w = gl.drawingBufferWidth;
				const h = gl.drawingBufferHeight;
				gl.viewport(0, 0, w, h);
				gl.bindVertexArray(vao);
				gl.enable(gl.BLEND);
				gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
				gl.activeTexture(gl.TEXTURE0);
				if (layer.opacity < 1) {
					if (fadeWidth !== w || fadeHeight !== h) {
						fade ??= gl.createFramebuffer();
						faded ??= gl.createTexture();
						if (!fade || !faded) throw new Error("Cannot allocate pollution fade");
						gl.bindTexture(gl.TEXTURE_2D, faded);
						gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
						gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
						gl.bindFramebuffer(gl.FRAMEBUFFER, fade);
						gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, faded, 0);
						if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("Incomplete pollution fade");
						fadeWidth = w; fadeHeight = h;
					}
					gl.bindFramebuffer(gl.FRAMEBUFFER, fade);
					gl.clearColor(0, 0, 0, 0);
					gl.clear(gl.COLOR_BUFFER_BIT);
				} else gl.bindFramebuffer(gl.FRAMEBUFFER, destination);
				gl.useProgram(program);
				gl.uniform2f(u.viewport, width, height);
				gl.uniform1f(u.sceneOpacity, brightness);
				gl.uniform1f(u.bar, (layer.time * 0.28) % 1);
				gl.activeTexture(gl.TEXTURE1);
				gl.bindTexture(gl.TEXTURE_2D, grain);
				gl.activeTexture(gl.TEXTURE0);
				for (const p of layer.patches) {
					gl.uniform2f(u.origin, p.rect.left, p.rect.top);
					gl.uniform2f(u.size, p.width, p.height);
					gl.uniform4fv(u.clipBox, p.clip);
					gl.uniform4fv(u.radii, p.radii);
					gl.uniform1f(u.amount, p.amount);
					gl.uniform1f(u.heat, p.heat);
					gl.uniform1f(u.heal, p.heal);
					gl.uniform2f(u.hotspot, p.hotX, p.hotY);
					if (p.kind === "card") {
						const i = (p.seed + tick) % palette.length;
						const angle = (noiseUnit(p.seed, tick, 3) * 2 - 1) * Math.PI / 200 * p.amount;
						const scale = 1 + p.amount * 0.014;
						gl.uniform2f(u.turn, Math.cos(angle) * scale, Math.sin(angle) * scale);
						gl.uniform1i(u.kind, 0);
						gl.uniform3fv(u.colorA, palette[i]);
						gl.uniform3fv(u.colorB, palette[(i + 2) % palette.length]);
						gl.bindTexture(gl.TEXTURE_2D, grain);
					} else {
						gl.uniform2f(u.turn, 1, 0);
						gl.uniform1i(u.kind, p.kind === "text" ? 1 : 2);
						gl.uniform3fv(u.paper, p.paper);
						sliceOffsets(3, p.kind, p.amount, p.heat, tick, p.seed, offsets);
						for (let i = 0; i < 3; i++) {
							const band = offsets[i];
							bands[i * 4] = band.x; bands[i * 4 + 1] = band.y;
							bands[i * 4 + 2] = band.scaleX; bands[i * 4 + 3] = band.scaleY;
						}
						gl.uniform4fv(u.bands, bands);
						gl.bindTexture(gl.TEXTURE_2D, p.raster!.texture);
					}
					gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
				}
				if (layer.opacity < 1) {
					gl.bindFramebuffer(gl.FRAMEBUFFER, destination);
					gl.useProgram(composite);
					gl.uniform1f(opacity, layer.opacity);
					gl.bindTexture(gl.TEXTURE_2D, faded);
					gl.drawArrays(gl.TRIANGLES, 0, 3);
				}
			},
		};
	} catch (error) {
		dispose();
		throw error;
	}
}
