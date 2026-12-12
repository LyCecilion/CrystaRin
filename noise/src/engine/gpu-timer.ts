// SPDX-License-Identifier: GPL-3.0-only
export const stages = ["upload", "overlay", "scene", "mask", "material", "postfx", "output"] as const;
export type GpuStage = (typeof stages)[number];
export type GpuTimes = Partial<Record<GpuStage, number>>;

interface TimerExtension {
	TIME_ELAPSED_EXT: number;
	GPU_DISJOINT_EXT: number;
}

/** One batch in flight. Never wait for a result or reuse a pending query. */
export class GpuTimer {
	private readonly ext: TimerExtension | null;
	private readonly pool = new Map<GpuStage, WebGLQuery>();
	private readonly issued: GpuStage[] = [];
	private target?: GpuTimes;
	private next = 0;
	private sampling = false;
	private active = false;
	readonly renderer: string;

	constructor(private readonly gl: WebGL2RenderingContext) {
		this.ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
		const info = gl.getExtension("WEBGL_debug_renderer_info");
		this.renderer = gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
	}

	get supported(): boolean { return !!this.ext; }

	frame(now: number, times: GpuTimes): void {
		if (!this.ext) return;
		const gl = this.gl;
		const last = this.issued.at(-1);
		if (last && this.target) {
			const ready = gl.getQueryParameter(this.pool.get(last)!, gl.QUERY_RESULT_AVAILABLE);
			if (gl.getParameter(this.ext.GPU_DISJOINT_EXT)) {
				this.dispose();
			} else if (!ready) return;
			else {
				for (const stage of this.issued) {
					this.target[stage] = gl.getQueryParameter(this.pool.get(stage)!, gl.QUERY_RESULT) / 1e6;
				}
				this.issued.length = 0;
				this.target = undefined;
			}
		}
		if (now < this.next) return;
		this.next = now + 150;
		this.target = times;
		this.sampling = true;
	}

	stage(stage?: GpuStage): void {
		if (!this.sampling || !this.ext) return;
		if (this.active) this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
		this.active = false;
		if (!stage) return;
		let query = this.pool.get(stage);
		if (!query) {
			query = this.gl.createQuery() ?? undefined;
			if (!query) return;
			this.pool.set(stage, query);
		}
		this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, query);
		this.issued.push(stage);
		this.active = true;
	}

	finish(): void {
		this.stage();
		this.sampling = false;
	}

	dispose(): void {
		this.finish();
		for (const query of this.pool.values()) this.gl.deleteQuery(query);
		this.pool.clear();
		this.issued.length = 0;
		this.target = undefined;
	}
}
