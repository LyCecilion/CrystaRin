// SPDX-License-Identifier: GPL-3.0-only
export const patchFragment: string = `#version 300 es
precision highp int;
precision highp float;

in vec2 local;
uniform vec2 size;
uniform int kind;
uniform float amount;
uniform float sceneOpacity;
uniform float heat;
uniform vec2 hotspot;
uniform float heal;
uniform float bar;
uniform vec3 paper;
uniform vec3 colorA;
uniform vec3 colorB;
uniform vec4 radii;
uniform vec4 bands[3];
uniform sampler2D ink;
uniform sampler2D grain;
out vec4 fragColor;

vec4 tint(vec3 rgb, float alpha) {
	return vec4(rgb * alpha, alpha);
}

// All inputs and results are premultiplied, including transparent card interiors.
vec4 over(vec4 dst, vec4 src) {
	return src + dst * (1.0 - src.a);
}

vec4 screen(vec4 dst, vec4 src) {
	return dst + src * (1.0 - dst);
}

vec4 overlay(vec4 dst, vec4 src) {
	vec3 weight = min(dst.rgb, dst.a - dst.rgb);
	vec3 delta = (2.0 * src.rgb - src.a) * weight;
	return dst + src * (1.0 - dst.a) + vec4(delta, 0.0);
}

vec4 inkAt(vec2 uv) {
	if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return vec4(0.0);
	return textureLod(ink, uv, 0.0);
}

vec4 slicedInk() {
	vec4 dst = vec4(0.0);
	float y = local.y / size.y;
	for (int i = 0; i < 3; ++i) {
		// Clip before applying the inverse transform. At a seam both bands paint in order.
		if (abs(y - (float(i) + 0.5) / 3.0) > 0.5 / 3.0 + 0.015) continue;
		vec4 band = bands[i];
		vec2 uv = (local - size * 0.5 - band.xy) / (size * band.zw) + 0.5;
		if (kind == 1) {
			float cyan = inkAt(uv + vec2(7.0 * amount, 0.0) / size).a;
			float pink = inkAt(uv - vec2(5.0 * amount, 0.0) / size).a;
			float gold = inkAt(uv - vec2(2.0 * amount, 2.0) / size).a;
			dst = over(dst, tint(vec3(68, 216, 230) / 255.0, cyan));
			dst = over(dst, tint(vec3(243, 91, 152) / 255.0, pink));
			dst = over(dst, tint(vec3(255, 213, 74) / 255.0, gold));
		}
		dst = over(dst, inkAt(uv));
	}
	if (kind == 1) return over(vec4(paper, 1.0), dst);

	// grayscale(.9) saturate(.2) leaves 2% chroma. Apply contrast and brightness once.
	float luma = dot(dst.rgb, vec3(0.2126, 0.7152, 0.0722));
	vec3 rgb = mix(vec3(luma), dst.rgb, 0.02);
	dst.rgb = clamp((rgb * 1.55 - 0.275 * dst.a) * 1.05, 0.0, dst.a);
	return dst;
}

vec4 surfaceNoise(vec4 dst) {
	vec4 film = textureLod(grain, local / 56.0, 0.0);
	if (kind == 1) return overlay(dst, film * (amount * 0.35));
	float stripe = mod(size.y - local.y, 7.0);
	vec4 scan = stripe < 5.0 ? vec4(159, 233, 243, 170) : vec4(239, 95, 156, 102);
	scan /= 255.0;
	vec4 lines = tint(scan.rgb, stripe < 4.0 ? 0.0 : scan.a);
	return overlay(dst, over(lines, film) * (amount * 0.8));
}

// A blurred horizontal strip is the difference of two softened steps.
float glow(float y, float height, float blur) {
	return smoothstep(-blur, blur, y) - smoothstep(-blur, blur, y - height);
}

vec4 card(vec2 p, vec2 extent, float depth) {
	float wide = 1.0 - smoothstep(-14.0, 14.0, depth);
	float narrow = 1.0 - smoothstep(-3.0, 3.0, depth);
	vec4 dst = tint(colorB, wide + narrow - wide * narrow);
	dst = overlay(dst, textureLod(grain, p / 64.0, 0.0) * (amount * 0.5));
	float y = p.y - bar * extent.y;
	if (amount > 0.3 && y > -18.0 && y < 32.0) {
		vec3 red = vec3(255, 43, 77) / 255.0;
		vec3 stripe = mod(p.x + 4.0, 18.0) < 10.0 ? red : vec3(23, 10, 16) / 255.0;
		vec4 beam = y >= 0.0 && y < 14.0 ? vec4(stripe, 1.0) : tint(red, glow(y, 14.0, 18.0));
		dst = screen(dst, beam * min(1.0, (amount - 0.3) * 1.5));
	}
	return dst;
}

vec4 pointerLight(vec2 p, vec2 extent) {
	float radius = length(max(hotspot, extent - hotspot));
	float t = length(p - hotspot) / radius;
	vec4 center = tint(vec3(130, 240, 255) / 255.0, 0.35);
	vec4 ring = tint(vec3(240, 97, 160) / 255.0, 0.22);
	vec4 light = mix(center, ring, min(t / 0.22, 1.0)) * clamp((0.55 - t) / 0.33, 0.0, 1.0);
	return over(light, textureLod(grain, p / 48.0, 0.0)) * (heat * amount);
}

vec4 repair(float x, float y) {
	vec3 cyan = vec3(143, 243, 255) / 255.0;
	vec3 pink = vec3(255, 127, 176) / 255.0;
	vec4 line = tint(pink, glow(y, 3.0, 28.0));
	line = over(line, tint(cyan, glow(y, 3.0, 14.0)));
	if (y >= 0.0 && y < 3.0) {
		vec3 rgb = mix(cyan, pink, clamp(x * 3.0 - 1.0, 0.0, 1.0));
		line = over(line, tint(rgb, min(1.0, min(x, 1.0 - x) * 3.0)));
	}
	return line * amount;
}

void main() {
	vec2 edge = min(local, size - local);
	bool left = local.x < size.x * 0.5;
	bool top = local.y < size.y * 0.5;
	float r = top ? (left ? radii.x : radii.y) : (left ? radii.w : radii.z);
	float depth = min(edge.x, edge.y);
	if (depth < r) depth = r - length(max(r - edge, 0.0));
	float aa = max(fwidth(depth), 0.001);
	float coverage = clamp(depth / aa + 0.5, 0.0, 1.0);
	if (coverage <= 0.0) discard;

	// Absolutely positioned children use the padding box, inside the card's 2px border.
	float inset = kind == 0 ? 2.0 : 0.0;
	vec2 p = local - inset;
	vec2 extent = size - 2.0 * inset;
	vec4 dst;
	if (kind == 0) dst = card(p, extent, depth - inset);
	else dst = slicedInk();
	if (heat > 0.0) dst = screen(dst, pointerLight(p, extent));
	float y = p.y - heal * size.y;
	if (heal > 0.001 && heal < 0.999 && y < 31.0) {
		dst = over(dst, repair((p.x + 2.0) / (extent.x + 4.0), y));
	}
	if (kind == 0) {
		vec2 corner = edge - 10.0;
		if (min(corner.x, corner.y) >= 0.0 && min(corner.x, corner.y) < 2.0 && max(corner.x, corner.y) < 16.0) {
			dst = over(dst, tint(left == top ? colorA : colorB, amount * 0.9));
		}
		dst = mix(vec4(colorA, 1.0), dst, clamp((depth - inset) / aa + 0.5, 0.0, 1.0));
	} else {
		dst = surfaceNoise(dst);
	}
	float opacity = kind == 0 ? amount * 0.95 : min(1.0, amount * 1.2);
	fragColor = dst * (coverage * opacity);
	fragColor.rgb *= sceneOpacity;
}
`;
