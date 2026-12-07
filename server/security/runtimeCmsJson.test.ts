import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { build } from "esbuild";
import { runtimeCmsDefaultsPlugin } from "../../script/build";

const defaults = { home: { es: { title: "synthetic-runtime-copy-marker" }, en: { title: "Synthetic title" } } };
const manifest = [{ url: "/qa-photo.webp", source: "qa-photo.webp", mime: "image/webp" }];

async function fixture(run: (root: string, executable: string) => Promise<void>) {
  const root = await mkdtemp(path.join(os.tmpdir(), "santos-runtime-json-"));
  try {
    await mkdir(path.join(root, "shared"));
    await writeFile(path.join(root, "shared/cms-defaults.json"), JSON.stringify(defaults));
    await writeFile(path.join(root, "shared/cms-media-manifest.json"), JSON.stringify(manifest));
    const entry = path.join(root, "entry.js");
    const executable = path.join(root, "dist/index.cjs");
    await writeFile(entry, 'import defaults from "./shared/cms-defaults.json"; import manifest from "./shared/cms-media-manifest.json"; console.log(JSON.stringify({ defaults, manifest }));');
    await build({ entryPoints: [entry], outfile: executable, bundle: true, platform: "node", format: "cjs", minify: true, plugins: [runtimeCmsDefaultsPlugin], logLevel: "silent" });
    await run(root, executable);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

function execute(root: string, executable: string) {
  return spawnSync(process.execPath, [executable], { cwd: root, encoding: "utf8", env: { PATH: process.env.PATH } });
}

function loaded(root: string, executable: string) {
  const result = execute(root, executable);
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test("build copies runtime JSON and the isolated artifact loads exact values without embedding them", async () => {
  await fixture(async (root, executable) => {
    for (const name of ["cms-defaults.json", "cms-media-manifest.json"]) {
      assert.deepEqual(await readFile(path.join(root, "dist/runtime", name)), await readFile(path.join(root, "shared", name)));
    }
    assert.equal((await readFile(executable, "utf8")).includes("synthetic-runtime-copy-marker"), false);
    await rm(path.join(root, "shared"), { recursive: true });
    assert.deepEqual(loaded(root, executable), { defaults, manifest });
  });
});

test("runtime JSON can fall back to the shared source files", async () => {
  await fixture(async (root, executable) => {
    await rm(path.join(root, "dist/runtime"), { recursive: true });
    assert.deepEqual(loaded(root, executable), { defaults, manifest });
  });
});

test("CMS defaults retain static snapshot, executable-relative and empty fallback behavior", async () => {
  await fixture(async (root, executable) => {
    await rm(path.join(root, "dist/runtime/cms-defaults.json"));
    await rm(path.join(root, "shared/cms-defaults.json"));
    const snapshot = path.join(root, "dist/public/static-api/site-config.json");
    await mkdir(path.dirname(snapshot), { recursive: true });
    await writeFile(snapshot, JSON.stringify({ content: defaults }));
    assert.deepEqual(loaded(root, executable), { defaults, manifest });
    const elsewhere = path.join(root, "elsewhere");
    await mkdir(elsewhere);
    assert.deepEqual(loaded(elsewhere, executable), { defaults, manifest });
    await rm(snapshot);
    assert.deepEqual(loaded(root, executable), { defaults: {}, manifest });
  });
});

test("media manifest keeps its array shape and has a fixed error when no valid copy exists", async () => {
  await fixture(async (root, executable) => {
    const copy = path.join(root, "dist/runtime/cms-media-manifest.json");
    const source = path.join(root, "shared/cms-media-manifest.json");
    await writeFile(copy, "[]");
    assert.deepEqual(loaded(root, executable).manifest, []);
    await writeFile(copy, "invalid JSON");
    assert.deepEqual(loaded(root, executable).manifest, manifest);
    await writeFile(source, '{"wrongShape":"private-fixture-marker"}');
    const result = execute(root, executable);
    assert.notEqual(result.status, 0);
    assert(result.stderr.includes("Runtime CMS media manifest is unavailable."));
    assert.equal(result.stderr.includes("private-fixture-marker"), false);
  });
});
