// SPDX-License-Identifier: GPL-3.0-only

// Both rectangles are normalized, top row first. Rendering into a texture (not
// the screen) puts the top of the ink at framebuffer y=0, ready for sampling.
const vertexSource = `#version 300 es
layout(location=0) in vec4 destination;
layout(location=1) in vec4 source;
out vec2 uv;
void main() {
	vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
	gl_Position = vec4((destination.xy + corner * destination.zw) * 2.0 - 1.0, 0.0, 1.0);
	uv = source.xy + corner * source.zw;
}`;
const fragmentSource = `#version 300 es
precision highp float;
uniform sampler2D atlas;
in vec2 uv;
out vec4 color;
void main() { color = texture(atlas, uv); }`;

interface GlyphCompositor {
	draw(texture: WebGLTexture, width: number, height: number, atlas: WebGLTexture, instances: Float32Array): void;
	dispose(): void;
}

/** A single streaming instance buffer and FBO serve every text target. */
export function createGlyphCompositor(gl: WebGL2RenderingContext): GlyphCompositor {
	const program = gl.createProgram();
	const vao = gl.createVertexArray();
	const buffer = gl.createBuffer();
	const fbo = gl.createFramebuffer();
	function dispose(): void {
		gl.deleteFramebuffer(fbo);
		gl.deleteBuffer(buffer);
		gl.deleteVertexArray(vao);
		gl.deleteProgram(program);
	}
	function attach(program: WebGLProgram, type: number, source: string): void {
		const shader = gl.createShader(type);
		if (!shader) throw new Error("Cannot allocate glyph shader.");
		try {
			gl.shaderSource(shader, source);
			gl.compileShader(shader);
			if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
				throw new Error(`Cannot compile glyph shader: ${gl.getShaderInfoLog(shader)}`);
			}
			gl.attachShader(program, shader);
		} finally {
			gl.deleteShader(shader);
		}
	}
	try {
		if (!program || !vao || !buffer || !fbo) throw new Error("Cannot allocate glyph compositor.");
		attach(program, gl.VERTEX_SHADER, vertexSource);
		attach(program, gl.FRAGMENT_SHADER, fragmentSource);
		gl.linkProgram(program);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
			throw new Error(`Cannot link glyph program: ${gl.getProgramInfoLog(program)}`);
		}
		gl.bindVertexArray(vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
		for (let index = 0; index < 2; index++) {
			gl.enableVertexAttribArray(index);
			gl.vertexAttribPointer(index, 4, gl.FLOAT, false, 32, index * 16);
			gl.vertexAttribDivisor(index, 1);
		}
		gl.bindVertexArray(null);
	} catch (error) {
		dispose();
		throw error;
	}
	return {
		draw(texture, width, height, atlas, instances): void {
			gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
			gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
			gl.viewport(0, 0, width, height);
			gl.disable(gl.SCISSOR_TEST);
			gl.colorMask(true, true, true, true);
			gl.clearBufferfv(gl.COLOR, 0, transparent);
			gl.enable(gl.BLEND);
			gl.blendEquation(gl.FUNC_ADD);
			gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
			gl.useProgram(program);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, atlas);
			gl.bindVertexArray(vao);
			gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
			gl.bufferData(gl.ARRAY_BUFFER, instances, gl.STREAM_DRAW);
			gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, instances.length / 8);
			gl.bindVertexArray(null);
			gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0);
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			gl.disable(gl.BLEND);
		},
		dispose,
	};
}

const transparent = new Float32Array(4);
