import { defineConfig } from "astro/config";
import blog from "../astro.config.mjs";

// Keep the repository root for shared content, public assets and path aliases.
export default defineConfig({
	...blog,
	site: process.env.CRYSTARIN_NOISE_SITE,
	srcDir: "./noise/src",
	outDir: process.env.ASTRO_OUT_DIR ?? "./dist-noise",
	cacheDir: "./.astro-noise",
	adapter: undefined,
	integrations: blog.integrations.filter(
		({ name }) => name !== "@swup/astro" && name !== "@astrojs/sitemap",
	),
	vite: {
		...blog.vite,
		define: {
			...blog.vite.define,
			"import.meta.env.STANDALONE_HOME": JSON.stringify("/performance"),
		},
	},
});
