// SPDX-License-Identifier: GPL-3.0-only
// WebGL 2 counterpart to the native mask reference in phira-masks.ts.
import { centered, createMaskSource, displacementTime, glowWeights } from "./phira-masks";
import type { PhiraImage } from "./phira-types";
import type { AreaFrame, Stage } from "./types";

interface MaskFrame {
	width: number;
	height: number;
	effect: WebGLTexture;
	aux: Uint8Array;
}
export interface GpuMasks {
	render(width: number, height: number, dpr: number, stage: Stage, areas: readonly AreaFrame[], time: number): MaskFrame;
	dispose(): void;
}

const vertex = `#version 300 es
void main() {
	vec2 xy = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
	gl_Position = vec4(xy * 2.0 - 1.0, 0.0, 1.0);
}`;

const warp = `#version 300 es
precision highp float;
uniform highp sampler2D sourceMask;
uniform highp sampler2D displacement;
uniform float dt;
out vec4 result;
float field(vec2 st) {
	ivec2 size = textureSize(displacement, 0);
	vec2 mirrored = mod(st, 2.0);
	mirrored = min(mirrored, 2.0 - mirrored);
	ivec2 p = min(ivec2(mirrored * vec2(size)), size - 1);
	return texelFetch(displacement, p, 0).r * 0.70703125;
}
void main() {
	ivec2 size = textureSize(sourceMask, 0);
	vec2 uv = gl_FragCoord.xy / vec2(size);
	vec2 st = uv * vec2(2.13, 1.02);
	float a = field(st + vec2(dt));
	float b = field(st + vec2(-dt, dt));
	vec2 warped = uv + vec2(a - b, a + b) * 0.1;
	ivec2 p = clamp(ivec2(warped * vec2(size)), ivec2(0), size - 1);
	float activeMask = texelFetch(sourceMask, p, 0).r;
	result = vec4(activeMask, 0.0, 0.0, activeMask);
}`;

// Alpha carries the previous maximum until the final pass restores Disabled.
// Quantize each ring before adding the next, not just once at the end.
const expand = `#version 300 es
precision highp float;
uniform highp sampler2D sourceMask;
uniform highp sampler2D previous;
uniform float weight;
uniform bool firstRing;
uniform bool lastRing;
out vec4 result;
void main() {
	ivec2 p = ivec2(gl_FragCoord.xy);
	ivec2 limit = textureSize(previous, 0) - 1;
	vec4 value = texelFetch(previous, p, 0);
	float peak = value.a;
	for (int y = -1; y <= 1; ++y) for (int x = -1; x <= 1; ++x) {
		if (x == 0 && y == 0) continue;
		ivec2 q = clamp(p + ivec2(x, y), ivec2(0), limit);
		peak = max(peak, texelFetch(previous, q, 0).a);
	}
	float delta = round((peak - value.a) * 255.0) / 255.0;
	float glow = value.b + weight * ((1.0 - value.r) * delta);
	result = vec4(value.r, firstRing ? delta : value.g, floor(glow * 255.0 + 0.5) / 255.0,
		lastRing ? texelFetch(sourceMask, p, 0).a : peak);
}`;

export function createGpuMasks(gl: WebGL2RenderingContext, displacement: PhiraImage): GpuMasks {
	const source = createMaskSource(false);
	const textures: WebGLTexture[] = [];
	const programs: WebGLProgram[] = [];
	const buffers: WebGLFramebuffer[] = [];
	const vao = gl.createVertexArray();
	function dispose(): void {
		for (const buffer of buffers) gl.deleteFramebuffer(buffer);
		for (const texture of textures) gl.deleteTexture(texture);
		for (const program of programs) gl.deleteProgram(program);
		gl.deleteVertexArray(vao);
	}
	function program(fragment: string): WebGLProgram {
		const p = gl.createProgram();
		if (!p) throw new Error("Cannot allocate mask program");
		programs.push(p);
		for (const code of [vertex, fragment]) {
			const shader = gl.createShader(code === vertex ? gl.VERTEX_SHADER : gl.FRAGMENT_SHADER);
			if (!shader) throw new Error("Cannot allocate mask shader");
			gl.shaderSource(shader, code);
			gl.compileShader(shader);
			gl.attachShader(p, shader);
			gl.deleteShader(shader);
			if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`Mask shader: ${gl.getShaderInfoLog(shader)}`);
		}
		gl.linkProgram(p);
		if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`Mask program: ${gl.getProgramInfoLog(p)}`);
		gl.useProgram(p);
		gl.uniform1i(gl.getUniformLocation(p, "sourceMask"), 0);
		return p;
	}
	function texture(filter: number): WebGLTexture {
		const t = gl.createTexture();
		if (!t) throw new Error("Cannot allocate mask texture");
		textures.push(t);
		gl.bindTexture(gl.TEXTURE_2D, t);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		return t;
	}
	try {
		if (!vao) throw new Error("Cannot allocate mask vertex array");
		const deform = program(warp);
		const dt = gl.getUniformLocation(deform, "dt");
		gl.uniform1i(gl.getUniformLocation(deform, "displacement"), 1);
		const dilate = program(expand);
		gl.uniform1i(gl.getUniformLocation(dilate, "previous"), 1);
		const weight = gl.getUniformLocation(dilate, "weight");
		const first = gl.getUniformLocation(dilate, "firstRing");
		const last = gl.getUniformLocation(dilate, "lastRing");
		gl.activeTexture(gl.TEXTURE0);
		const field = texture(gl.NEAREST);
		// Bake the native mediump rounding and PNG row flip once. R32F is sampled
		// with texelFetch only; all render targets are core WebGL 2 RGBA8.
		const { width, height, pixels } = displacement;
		const values = new Float32Array(width * height);
		for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
			values[y * width + x] = centered[pixels[((height - 1 - y) * width + x) * 4]];
		}
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, width, height, 0, gl.RED, gl.FLOAT, values);
		const input = texture(gl.LINEAR);
		const targets = [texture(gl.LINEAR), texture(gl.LINEAR)];
		for (const target of targets) {
			const buffer = gl.createFramebuffer();
			if (!buffer) throw new Error("Cannot allocate mask framebuffer");
			buffers.push(buffer);
			gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
			gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0);
		}
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		const frame: MaskFrame = { width: 0, height: 0, effect: input, aux: new Uint8Array(0) };
		let lastTime = Number.NaN;
		return { dispose, render(viewWidth, viewHeight, dpr, stage, areas, time) {
			const src = source(viewWidth, viewHeight, dpr, stage, areas);
			if (!src.changed && (src.uniform >= 0 || time === lastTime)) return frame;
			lastTime = time;
			const w = src.width;
			const h = src.height;
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, input);
			if (src.changed) {
				gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
				gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
				if (frame.width !== w || frame.height !== h) {
					frame.width = w;
					frame.height = h;
					frame.aux = src.aux;
					gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src.rgba);
					for (let i = 0; i < targets.length; i++) {
						gl.bindTexture(gl.TEXTURE_2D, targets[i]);
						gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
						gl.bindFramebuffer(gl.FRAMEBUFFER, buffers[i]);
						if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("Incomplete mask framebuffer");
					}
					gl.bindTexture(gl.TEXTURE_2D, input);
				} else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, src.rgba);
			}
			if (src.uniform >= 0) {
				frame.effect = input;
				return frame;
			}
			gl.disable(gl.BLEND);
			gl.viewport(0, 0, w, h);
			gl.bindVertexArray(vao);
			gl.useProgram(deform);
			gl.activeTexture(gl.TEXTURE1);
			gl.bindTexture(gl.TEXTURE_2D, field);
			gl.uniform1f(dt, displacementTime(time));
			gl.bindFramebuffer(gl.FRAMEBUFFER, buffers[0]);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			gl.useProgram(dilate);
			for (let i = 0; i < glowWeights.length; i++) {
				gl.bindTexture(gl.TEXTURE_2D, targets[i & 1]);
				gl.bindFramebuffer(gl.FRAMEBUFFER, buffers[(i + 1) & 1]);
				gl.uniform1f(weight, glowWeights[i]);
				gl.uniform1i(first, Number(i === 0));
				gl.uniform1i(last, Number(i === glowWeights.length - 1));
				gl.drawArrays(gl.TRIANGLES, 0, 3);
			}
			frame.effect = targets[glowWeights.length & 1];
			return frame;
		} };
	} catch (error) {
		dispose();
		throw error;
	}
}
