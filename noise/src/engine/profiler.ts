// SPDX-License-Identifier: GPL-3.0-only
import { GpuTimer, type GpuTimes, stages } from "./gpu-timer";
import { postFxOrder, type PostFxState } from "./postfx-settings";
import { applyBackdrop, performanceBackdrop, type Backdrop } from "./backdrop";

const cpuKeys = ["chart", "layout", "pointer", "paint", "notes", "mask", "upload", "overlay"] as const;
type CpuStage = (typeof cpuKeys)[number];
type ForcedPaint = "resize" | "scroll" | "present" | "unfreeze";
type Change = "missing" | "empty" | "viewport" | "other";

function paintCounts() {
	return { missing: 0, empty: 0, viewport: 0, other: 0, forced: 0, uploads: 0, inkUploads: 0, inkPixels: 0,
		resize: 0, scroll: 0, present: 0, unfreeze: 0 };
}

interface Sample {
	song: number;
	interval: number;
	cpu: Record<CpuStage, number>;
	gpu: GpuTimes;
	uploaded: boolean;
	inkUploads: number;
	inkPixels: number;
	change: Change;
	forced?: ForcedPaint;
}
interface Segment {
	backdrop: Backdrop;
	start: number;
	width: number;
	height: number;
	dpr: number;
	viewportWidth: number;
	viewportHeight: number;
	postfxEnabled: boolean;
	dom: boolean;
	material: boolean;
	notes: boolean;
	postfx: string[];
	automatic: boolean;
	grid: boolean;
	samples: Sample[];
}

const round = (n: number) => Math.round(n * 1000) / 1000;
function summarize(samples: Sample[]) {
	const intervals = samples.map(s => s.interval).sort((a, b) => b - a);
	const count = intervals.length;
	const elapsed = intervals.reduce((a, b) => a + b, 0);
	const slowCount = Math.ceil(count / 100);
	const slow = intervals.slice(0, slowCount).reduce((a, b) => a + b, 0);
	const cpuMs = {} as Record<CpuStage, number>;
	for (const key of cpuKeys) cpuMs[key] = round(samples.reduce((sum, s) => sum + s.cpu[key], 0) / count);
	const gpuMs: GpuTimes = {};
	const gpuSamples: GpuTimes = {};
	for (const key of stages) {
		let sum = 0;
		let n = 0;
		for (const sample of samples) {
			const value = sample.gpu[key];
			if (value !== undefined) { sum += value; n++; }
		}
		if (n) { gpuMs[key] = round(sum / n); gpuSamples[key] = n; }
	}
	const paints = paintCounts();
	for (const sample of samples) {
		paints[sample.change]++;
		if (sample.forced) { paints.forced++; paints[sample.forced]++; }
		if (sample.uploaded) paints.uploads++;
		paints.inkUploads += sample.inkUploads;
		paints.inkPixels += sample.inkPixels;
	}
	return {
		frames: count, elapsedMs: round(elapsed), fps: round(1000 * count / elapsed),
		frameMs: round(elapsed / count), worstMs: round(intervals[0]),
		low1Fps: count >= 100 ? round(1000 * slowCount / slow) : null,
		uploadsPerSecond: round(paints.uploads * 1000 / elapsed), paints,
		cpuMs, gpuMs, gpuSamples,
	};
}

/** Dev only. Samples are attached to the song frame that issued the work, not the GPU readback frame. */
export class Profiler {
	private readonly panel: HTMLDetailsElement;
	private readonly output: HTMLElement;
	private readonly device: HTMLElement;
	private readonly save: HTMLButtonElement;
	private readonly segments: Segment[] = [];
	private readonly recent: Sample[] = [];
	private current?: Segment;
	private sample?: Sample;
	private previous = 0;
	private lastUpdate = 0;
	private start = 0;
	private renderer = "";
	private supported = false;
	private recording = false;
	private changes = true;
	private total = 0;
	gpu?: GpuTimer;
	dom = true;
	material = true;
	readonly backdrop: Backdrop = { ...performanceBackdrop };
	private allPaints = paintCounts();

	get hasReport(): boolean { return this.total > 0; }

	constructor(root: HTMLElement, private readonly postfx: PostFxState, resetDom: () => void, updateMaterial: () => void) {
		this.panel = root.querySelector<HTMLDetailsElement>("#noise-profiler")!;
		this.output = this.panel.querySelector("pre")!;
		this.device = this.panel.querySelector("p")!;
		this.save = this.panel.querySelector<HTMLButtonElement>("[data-export]")!;
		this.panel.addEventListener("toggle", () => {
			this.recording = this.panel.open;
			if (this.recording) this.split();
			else this.release();
		});
		this.panel.querySelector("[data-clear]")!.addEventListener("click", () => {
			this.allPaints = paintCounts();
			this.split();
			this.total = this.segments.length = 0;
			this.save.disabled = true;
			this.output.textContent = "等待演出帧…";
		});
		this.save.addEventListener("click", () => this.download());
		this.panel.querySelector<HTMLInputElement>("[data-dom]")!.onchange = event => {
			this.dom = (event.currentTarget as HTMLInputElement).checked;
			resetDom();
			this.split();
		};
		this.panel.querySelector<HTMLInputElement>("[data-material]")!.onchange = event => {
			this.material = (event.currentTarget as HTMLInputElement).checked;
			this.split();
			updateMaterial();
		};
		for (const key of Object.keys(this.backdrop) as (keyof Backdrop)[]) {
			const input = this.panel.querySelector<HTMLInputElement>(`[name="${key}"]`)!;
			input.checked = this.backdrop[key];
			input.onchange = () => {
				this.backdrop[key] = input.checked;
				const viewport = document.querySelector<HTMLElement>("[data-noise-native-viewport]");
				if (viewport) applyBackdrop(viewport, this.backdrop);
				this.split();
			};
		}
		for (const name of ["noise-postfx-change", "noise-notes-change"]) root.addEventListener(name, () => this.split());
	}

	resetBackdrop(): void {
		Object.assign(this.backdrop, performanceBackdrop);
		for (const input of this.panel.querySelectorAll<HTMLInputElement>("[data-backdrop] input")) {
			input.checked = this.backdrop[input.name as keyof Backdrop];
		}
	}

	split(): void {
		this.previous = this.lastUpdate = 0;
		this.sample = this.current = undefined;
		this.recent.length = 0;
		this.changes = true;
	}

	release(): void {
		this.gpu?.dispose();
		this.gpu = undefined;
		this.split();
	}

	begin(now: number, song: number): Profiler | undefined {
		if (!this.recording || document.hidden) return;
		this.sample = { song, interval: 0, uploaded: false, inkUploads: 0, inkPixels: 0, change: "missing", gpu: {},
			cpu: { chart: 0, layout: 0, pointer: 0, paint: 0, notes: 0, mask: 0, upload: 0, overlay: 0 } };
		this.start = now;
		return this;
	}

	mark(key: CpuStage, from: number = this.start): void {
		const now = performance.now();
		if (this.sample) this.sample.cpu[key] = now - from;
		this.start = now;
	}

	paint(canvas: HTMLCanvasElement, dirty: boolean, changed: readonly Element[] | undefined,
		viewport: HTMLElement, forced?: ForcedPaint): void {
		if (!this.recording || document.hidden) return;
		const change = !changed ? "missing" : !changed.length ? "empty" : changed.includes(viewport) ? "viewport" : "other";
		this.allPaints[change]++;
		if (forced) { this.allPaints.forced++; this.allPaints[forced]++; }
		if (dirty) this.allPaints.uploads++;
		if (!this.sample) return;
		this.sample.change = change;
		this.sample.forced = forced;
		if (!this.gpu) {
			const gl = canvas.getContext("webgl2");
			if (!gl) return;
			this.gpu = new GpuTimer(gl);
			this.renderer = this.gpu.renderer;
			this.supported = this.gpu.supported;
		}
		this.gpu.frame(performance.now(), this.sample.gpu);
		this.sample.uploaded = dirty;
		if (dirty) { this.gpu.stage("upload"); this.start = performance.now(); }
	}

	beginOverlay(): void {
		this.gpu?.stage("overlay");
		this.start = performance.now();
	}

	endOverlay(uploads: number, pixels: number): void {
		this.mark("overlay");
		this.allPaints.inkUploads += uploads;
		this.allPaints.inkPixels += pixels;
		if (!this.sample) return;
		this.sample.inkUploads = uploads;
		this.sample.inkPixels = pixels;
	}

	finish(canvas: HTMLCanvasElement, material: boolean, notes: boolean): void {
		this.gpu?.finish();
		const sample = this.sample;
		this.sample = undefined;
		if (!sample) return;
		const now = performance.now();
		sample.interval = now - this.previous;
		const first = !this.previous;
		this.previous = now;
		if (first || sample.interval <= 0) return;
		const fx = this.postfx;
		const start = Math.floor(sample.song / 5) * 5;
		if (!this.current || this.current.start !== start || this.current.material !== material ||
			this.current.notes !== notes || this.current.width !== canvas.width || this.current.height !== canvas.height ||
			this.current.postfxEnabled !== fx.enabled) {
			this.current = { start, width: canvas.width, height: canvas.height, dpr: devicePixelRatio,
				backdrop: { ...this.backdrop },
				viewportWidth: innerWidth, viewportHeight: innerHeight, postfxEnabled: fx.enabled,
				dom: this.dom, material, notes, automatic: fx.followTimeline, grid: fx.grid,
				postfx: fx.enabled ? postFxOrder.filter(key => fx.settings[key].enabled) : [], samples: [] };
			this.segments.push(this.current);
			if (this.segments.length > 256) this.total -= this.segments.shift()!.samples.length;
		}
		this.current.samples.push(sample);
		this.total++;
		this.recent.push(sample);
		if (this.recent.length > 240) this.recent.shift();
		if (now - this.lastUpdate < 500) return;
		this.lastUpdate = now;
		this.save.disabled = false;
		if (this.changes) {
			this.device.textContent = `${canvas.width} × ${canvas.height} · DPR ${devicePixelRatio} · ${this.renderer}`;
			this.changes = false;
		}
		const s = summarize(this.recent);
		const n = (value?: number | null) => value == null ? "—" : value.toFixed(2);
		const c = s.cpuMs;
		const g = s.gpuMs;
		this.output.textContent = [
			`${s.fps.toFixed(1)} FPS   ${n(s.frameMs)} ms   1% Low ${s.low1Fps?.toFixed(1) ?? "—"}`,
			`最近 ${s.frames} 帧 · 最慢 ${n(s.worstMs)} ms · 共 ${this.total} 帧`,
			`底图 ${s.uploadsPerSecond.toFixed(1)} 次/s · 上传 ${s.paints.uploads}/${s.frames} · 主动 ${s.paints.forced}`,
			`视口 ${s.paints.viewport} · 空 ${s.paints.empty} · 缺失 ${s.paints.missing} · 其他 ${s.paints.other}`,
			"CPU · ms/帧",
			`谱面 ${n(c.chart)}   音符 ${n(c.notes)}   遮罩 ${n(c.mask)}`,
			`布局 ${n(c.layout)}   污染 ${n(c.paint)}   指针 ${n(c.pointer)}`,
			`底图提交 ${n(c.upload)}   污染绘制 ${n(c.overlay)}`,
			`静态栅格上传 ${s.paints.inkUploads} 次 · ${(s.paints.inkPixels / 1e6).toFixed(2)} MP`,
			...(this.supported ? ["GPU · ms/次（异步抽样）",
				`上传 ${n(g.upload)}   污染层 ${n(g.overlay)}   底图 ${n(g.scene)}`,
				`遮罩 ${n(g.mask)}   舞台 ${n(g.material)}`,
				`后处理 ${n(g.postfx)}   输出 ${n(g.output)}`] : ["GPU 计时不可用 · 仅记录 CPU"]),
		].join("\n");
	}

	private download(): void {
		const report = { version: 4, renderer: this.renderer, gpuTimer: this.supported, allPaints: this.allPaints,
			segments: this.segments.map(({ samples, ...config }) => ({ ...config,
				fromSongSec: samples[0].song, toSongSec: samples[samples.length - 1].song, ...summarize(samples) })) };
		const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }));
		const link = document.createElement("a");
		link.href = url;
		link.download = `noise-profile-${Date.now()}.json`;
		link.click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}
}
