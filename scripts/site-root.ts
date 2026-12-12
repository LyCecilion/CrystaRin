import { existsSync } from "node:fs";

/**
 * 构建产物根目录。
 *
 * Cloudflare adapter 的静态资源位于输出目录的 client 子目录。
 */
export function resolveSiteRoot(): string {
	const outDir = process.env.ASTRO_OUT_DIR || "dist";
	return existsSync(`${outDir}/client`) ? `${outDir}/client` : outDir;
}
