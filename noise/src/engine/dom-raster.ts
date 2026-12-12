// SPDX-License-Identifier: GPL-3.0-only
import { corruptGlyph, GLYPHS, glyphAmount } from "./dom-visuals";
import { createGlyphCompositor } from "./glyph-compositor";

interface Glyph {
	text: string;
	x: number;
	y: number;
	width: number;
	font: string;
	color: string;
	direction: CanvasDirection;
	index: number;
}

export interface DomRaster {
	readonly texture: WebGLTexture;
	/** Returns only pixels transferred from CPU rasters, not GPU compositions. */
	update(amount: number, heal: number, glyphTick: number, seed: number): number;
	dispose(): void;
}

export interface InkRenderer {
	create(element: HTMLElement, kind: "text" | "image", width: number, height: number): DomRaster;
	dispose(): void;
}

/** Read the real, already-wrapped text once, without inserting measurement clones.
 * Range positions preserve inline styles, explicit breaks and original line widths. */
function measureGlyphs(element: HTMLElement, context: CanvasRenderingContext2D): Glyph[] {
	const box = element.getBoundingClientRect();
	const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
	const range = document.createRange();
	const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
	const glyphs: Glyph[] = [];
	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		const parent = node.parentElement;
		if (!parent?.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
		const style = getComputedStyle(parent);
		const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
		context.font = font;
		const ascent = context.measureText("Mg").fontBoundingBoxAscent;
		for (const part of segmenter.segment(node.textContent ?? "")) {
			if (!part.segment.trim()) continue;
			range.setStart(node, part.index);
			range.setEnd(node, part.index + part.segment.length);
			const bounds = range.getBoundingClientRect();
			if (!(bounds.width > 0 && bounds.height > 0)) continue;
			let text = part.segment;
			if (style.textTransform === "uppercase") text = text.toLocaleUpperCase();
			else if (style.textTransform === "lowercase") text = text.toLocaleLowerCase();
			else if (style.textTransform === "capitalize" && (part.index === 0 || /\s/u.test(node.textContent?.[part.index - 1] ?? ""))) text = text.toLocaleUpperCase();
			glyphs.push({
				text, x: bounds.left - box.left, y: bounds.top - box.top + ascent,
				width: bounds.width, font, color: style.color,
				direction: style.direction === "rtl" ? "rtl" : "ltr", index: glyphs.length,
			});
		}
	}
	return glyphs;
}

function position(value: string, free: number): number {
	if (value === "left" || value === "top") return 0;
	if (value === "right" || value === "bottom") return free;
	if (value === "center") return free / 2;
	// Computed positions contain percentages, pixels, or a calc of the two.
	let offset = 0;
	for (const term of value.replace(/\s+/g, "").matchAll(/([+-]?\d*\.?\d+)(%|px)/g)) {
		offset += Number(term[1]) * (term[2] === "%" ? free / 100 : 1);
	}
	return offset;
}

function paintImage(context: CanvasRenderingContext2D, image: HTMLImageElement, width: number, height: number): boolean {
	if (!image.complete || !image.naturalWidth || !image.naturalHeight) return false;
	const style = getComputedStyle(image);
	let scaleX = width / image.naturalWidth;
	let scaleY = height / image.naturalHeight;
	if (style.objectFit !== "fill") {
		const fit = style.objectFit === "cover" ? Math.max(scaleX, scaleY) : Math.min(scaleX, scaleY);
		scaleX = scaleY = style.objectFit === "none" ? 1 : style.objectFit === "scale-down" ? Math.min(1, fit) : fit;
	}
	const drawWidth = image.naturalWidth * scaleX;
	const drawHeight = image.naturalHeight * scaleY;
	const terms = style.objectPosition.match(/calc\([^)]*\)|[^\s]+/g) ?? ["50%", "50%"];
	let x = terms[0];
	let y = terms[1] ?? "50%";
	if (terms.length >= 3) {
		// Edge-offset syntax, e.g. right 12px bottom 8px.
		for (let index = 0; index < terms.length; index++) {
			const edge = terms[index];
			if (!["left", "right", "top", "bottom"].includes(edge)) continue;
			const offset = /^(?:calc\(|[\d.+-])/.test(terms[index + 1] ?? "") ? terms[++index] : "0px";
			const value = edge === "right" || edge === "bottom" ? `calc(100% - ${offset})` : offset;
			if (edge === "left" || edge === "right") x = value;
			else y = value;
		}
	}
	context.drawImage(image, position(x, width - drawWidth), position(y, height - drawHeight), drawWidth, drawHeight);
	return true;
}

interface Tile {
	text: string;
	x: number;
	y: number;
	width: number;
	height: number;
	left: number;
	top: number;
	advance: number;
}

interface Face {
	font: string;
	color: string;
	direction: CanvasDirection;
	tiles: Map<string, Tile>;
}

function applyFace(context: CanvasRenderingContext2D, face: Face): void {
	context.font = face.font;
	context.fillStyle = face.color;
	context.direction = face.direction;
	context.textAlign = face.direction === "rtl" ? "right" : "left";
}

/** Cache natural-width glyphs once per face. The instance quad supplies the
 * horizontal compression of fillText(..., maxWidth), even for narrow letters. */
function paintAtlas(context: CanvasRenderingContext2D, glyphs: Glyph[], ratio: number): Face[] {
	const faces = new Map<string, Face>();
	const tiles: Tile[] = [];
	let area = 0;
	let widest = 1;
	function add(face: Face, text: string): void {
		if (face.tiles.has(text)) return;
		const metrics = context.measureText(text);
		// Include overhangs and one transparent texel on every edge for filtering.
		const left = Math.ceil(metrics.actualBoundingBoxLeft * ratio) + 1;
		const top = Math.ceil(metrics.actualBoundingBoxAscent * ratio) + 1;
		const width = left + Math.ceil(metrics.actualBoundingBoxRight * ratio) + 1;
		const height = top + Math.ceil(metrics.actualBoundingBoxDescent * ratio) + 1;
		const tile = { text, x: 0, y: 0, left, top, width, height, advance: metrics.width };
		area += width * height;
		widest = Math.max(widest, width);
		tiles.push(tile);
		face.tiles.set(text, tile);
	}
	let current: Face | undefined;
	const runs = glyphs.map(({ font, color, direction, text }) => {
		if (current && current.font === font && current.color === color && current.direction === direction) {
			add(current, text);
			return current;
		}
		const key = `${direction}:${color}:${font}`;
		let face = faces.get(key);
		if (!face) {
			face = { font, color, direction, tiles: new Map() };
			faces.set(key, face);
			applyFace(context, face);
			for (const replacement of GLYPHS) add(face, replacement);
		} else {
			applyFace(context, face);
		}
		add(face, text);
		current = face;
		return face;
	});

	tiles.sort((a, b) => b.height - a.height);
	const width = Math.max(widest, Math.ceil(Math.sqrt(area)));
	let x = 0;
	let y = 0;
	let bottom = 0;
	for (const tile of tiles) {
		if (x + tile.width > width) {
			x = 0;
			y = bottom;
		}
		tile.x = x;
		tile.y = y;
		x += tile.width;
		bottom = Math.max(bottom, y + tile.height);
	}
	context.canvas.width = width;
	context.canvas.height = bottom;
	context.scale(ratio, ratio);
	for (const face of faces.values()) {
		applyFace(context, face);
		for (const tile of face.tiles.values()) {
			context.fillText(tile.text, (tile.x + tile.left) / ratio, (tile.y + tile.top) / ratio);
		}
	}
	return runs;
}

export function createInkRenderer(gl: WebGL2RenderingContext): InkRenderer {
	const canvas = document.createElement("canvas");
	const context = canvas.getContext("2d");
	if (!context) throw new Error("无法创建 DOM 污染绘制表面");
	const compositor = createGlyphCompositor(gl);
	const maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
	const rasters = new Set<DomRaster>();

	function allocate(width: number, height: number): WebGLTexture {
		const texture = gl.createTexture();
		if (!texture) throw new Error("Cannot allocate ink texture.");
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
		return texture;
	}

	function upload(texture: WebGLTexture): number {
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
		gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
		return canvas.width * canvas.height;
	}

	return {
		create(element, kind, width, height): DomRaster {
			const ratio = Math.min(devicePixelRatio || 1, 2, maxSize / width, maxSize / height);
			const w = Math.max(1, Math.ceil(width * ratio));
			const h = Math.max(1, Math.ceil(height * ratio));
			const texture = allocate(w, h);
			let atlas: WebGLTexture | null = null;
			let atlasWidth = 0;
			let atlasHeight = 0;
			let glyphs: Glyph[];
			let faces: Face[];
			let instances: Float32Array;
			let lastSource = "";
			let lastTick = Number.NaN;
			let lastSeed = Number.NaN;

			const raster: DomRaster = {
				texture,
				update(amount, heal, glyphTick, seed): number {
					if (kind === "image") {
						const image = element as HTMLImageElement;
						const source = image.currentSrc || image.src;
						if (source === lastSource || !image.complete) return 0;
						canvas.width = w;
						canvas.height = h;
						context.scale(ratio, ratio);
						if (!paintImage(context, image, width, height)) return 0;
						try {
							const pixels = upload(texture);
							lastSource = source;
							return pixels;
						} catch (error) {
							// A cross-origin blog image can display in HTML but cannot be
							// copied into WebGL. Do not retry it on every song frame.
							if (!(error instanceof DOMException && error.name === "SecurityError")) throw error;
							lastSource = source;
							return 0;
						}
					}
					const fraction = glyphAmount(amount, heal);
					const tick = fraction > 0.01 ? glyphTick : -1;
					if (tick === lastTick && seed === lastSeed) return 0;
					let pixels = 0;
					if (!atlas) {
						canvas.width = canvas.height = 1;
						glyphs = measureGlyphs(element, context);
						if (!glyphs.length) {
							raster.update = () => 0;
							return 0;
						}
						faces = paintAtlas(context, glyphs, ratio);
						atlasWidth = canvas.width;
						atlasHeight = canvas.height;
						atlas = allocate(atlasWidth, atlasHeight);
						pixels = upload(atlas);
						instances = new Float32Array(glyphs.length * 8);
					}
					let changed = pixels > 0;
					for (const glyph of glyphs) {
						const i = glyph.index;
						const text = corruptGlyph(glyph.text, fraction, glyphTick, seed, i);
						const tile = faces[i].tiles.get(text)!;
						const offset = i * 8;
						const u = tile.x / atlasWidth;
						const v = tile.y / atlasHeight;
						if (!pixels && instances[offset + 4] === Math.fround(u) && instances[offset + 5] === Math.fround(v)) continue;
						changed = true;
						const scale = Math.min(1, glyph.width / tile.advance);
						const anchor = glyph.x + (glyph.direction === "rtl" ? glyph.width : 0);
						instances[offset] = (anchor * ratio - tile.left * scale) / w;
						instances[offset + 1] = (glyph.y * ratio - tile.top) / h;
						instances[offset + 2] = tile.width * scale / w;
						instances[offset + 3] = tile.height / h;
						instances[offset + 4] = u;
						instances[offset + 5] = v;
						instances[offset + 6] = tile.width / atlasWidth;
						instances[offset + 7] = tile.height / atlasHeight;
					}
					if (changed) compositor.draw(texture, w, h, atlas, instances);
					lastTick = tick;
					lastSeed = seed;
					return pixels;
				},
				dispose(): void {
					rasters.delete(raster);
					gl.deleteTexture(atlas);
					gl.deleteTexture(texture);
				},
			};
			rasters.add(raster);
			return raster;
		},
		dispose(): void {
			for (const raster of rasters) raster.dispose();
			compositor.dispose();
			canvas.width = canvas.height = 1;
		},
	};
}
