import { build as esbuild } from "esbuild";
import { build as viteBuild } from "vite";
import { rm, readFile, copyFile, mkdir } from "fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Keep large CMS data beside the CJS artifact instead of embedding it in the server bundle.
// Versioned copies travel with the build; source/static snapshots remain compatible fallbacks.
export const runtimeCmsDefaultsPlugin = {
  name: "runtime-cms-defaults",
  setup(build: any) {
    build.onLoad({ filter: /[\\/]shared[\\/]cms-(?:defaults|media-manifest)\.json$/ }, async (args: { path: string }) => {
      const filename = path.basename(args.path);
      const manifest = filename === "cms-media-manifest.json";
      const runtimeDir = path.join(path.dirname(path.resolve(build.initialOptions.outfile)), "runtime");
      await mkdir(runtimeDir, { recursive: true });
      await copyFile(args.path, path.join(runtimeDir, filename));
      return {
        loader: "js",
        contents: `
        import { readFileSync } from "node:fs";
        import path from "node:path";
        const files = [
          path.join(__dirname, "runtime", ${JSON.stringify(filename)}),
          path.resolve(process.cwd(), "shared", ${JSON.stringify(filename)}),
          ${manifest ? "" : `path.resolve(process.cwd(), "dist/public/static-api/site-config.json"),
          path.join(__dirname, "public/static-api/site-config.json"),`}
        ];
        let value = {};
        let loaded = false;
        for (const file of files) {
          try {
            const parsed = JSON.parse(readFileSync(file, "utf8"));
            ${manifest ? "if (!Array.isArray(parsed)) continue; value = parsed; loaded = true; break;" : `value = parsed?.content && typeof parsed.content === "object" ? parsed.content : parsed;`}
            if (value && typeof value === "object" && Object.keys(value).length) break;
          } catch {}
        }
        ${manifest ? 'if (!loaded) throw new Error("Runtime CMS media manifest is unavailable.");' : ""}
        export default value;
      `,
      };
    });
  },
};

async function buildAll() {
  await rm("dist", { recursive: true, force: true });

  console.log("building client...");
  await viteBuild();

  console.log("building server...");
  const pkg = JSON.parse(await readFile("package.json", "utf-8"));
  const allDeps = [
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.devDependencies || {}),
  ];
  // Replit installs package.json dependencies for the build and runtime. Keeping them external
  // makes the server artifact small enough to avoid the deployment bundle warning.
  const externals = allDeps;

  await esbuild({
    entryPoints: ["server/index.ts"],
    platform: "node",
    bundle: true,
    format: "cjs",
    outfile: "dist/index.cjs",
    define: {
      "process.env.NODE_ENV": '"production"',
    },
    minify: true,
    external: externals,
    plugins: [runtimeCmsDefaultsPlugin],
    logLevel: "info",
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildAll().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
