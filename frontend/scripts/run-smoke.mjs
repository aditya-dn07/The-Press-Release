import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import fixtures from "../../backend/test/public-fixture.cjs";

const cwd = fileURLToPath(new URL("../", import.meta.url));
const origin = "http://127.0.0.1:32179";
const requested = process.argv.slice(2);
const cli = createRequire(import.meta.url).resolve("@playwright/test/cli");
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function discoverBatches() {
  const report = JSON.parse(
    execFileSync(process.execPath, [cli, "test", "--list", "--reporter=json"], {
      cwd,
      encoding: "utf8",
      env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
      windowsHide: true,
    }),
  );
  const publicFiles = new Set([
      "public-pages.spec.ts",
      "public-discovery.spec.ts",
    ]),
    privateCases = [];
  const publicProjects = new Set();
  let total = 0;
  function walk(node, parents = []) {
    const names =
      node.title && node.title !== node.file
        ? [...parents, node.title]
        : parents;
    for (const spec of node.specs ?? [])
      for (const project of spec.tests) {
        total++;
        if (publicFiles.has(spec.file)) publicProjects.add(project.projectName);
        else
          privateCases.push([
            spec.file,
            "--project=" + project.projectName,
            "--grep",
            escapeRegex([...names, spec.title].join(" ")) + "$",
          ]);
      }
    for (const suite of node.suites ?? []) walk(suite, names);
  }
  walk(report);
  if (!total) throw Error("Browser test discovery returned no tests");
  console.info(
    "Complete browser run: " +
      total +
      " discovered checks; independent private-journey fixtures; retries disabled.",
  );
  return [
    // Each viewport runs the full public archive walk against its own API.
    // A shared SSR socket would otherwise exhaust the real per-peer budget.
    ...[...publicProjects].map(project=>[...publicFiles, "--project="+project]),
    ...privateCases,
  ];
}
const batches = requested.length ? [requested] : discoverBatches();
const template = batches.length > 1 ? await fixtures.browserTemplate(origin) : null;
try {
  for (const args of batches) await runBatch(args);
} finally {
  await template?.close();
}

async function runBatch(args) {
  const suite = template ? await template.create() : await fixtures.fixture(origin);
  try {
    await fixtures.seedVisibilityEdges(suite.db);
    const owner = args.some(arg=>['owner-login.spec.ts','publisher-admin.spec.ts'].includes(arg)) ? await suite.passwordOnlyOwner() : null;
    const db = suite.db.connectionParameters;
    const databaseUrl = new URL(
      "postgresql://127.0.0.1:" + db.port + "/" + db.database,
    );
    databaseUrl.username = db.user;
    databaseUrl.password = db.password;
    const child = spawn(
      process.execPath,
      [cli, "test", ...args, "--retries=0"],
      {
        cwd,
        stdio: "inherit",
        windowsHide: true,
        env: {
          ...process.env,
          PUBLIC_API_BASE_URL: owner?.base ?? suite.base,
          OWNER_TEST_EMAIL: owner?.email ?? '',
          OWNER_TEST_PASSWORD: owner?.password ?? '',
          SITE_URL: origin,
          READER_TEST_OUTBOX: suite.dir,
          CLIENT_TEST_DATABASE_URL: databaseUrl.href,
          NEXT_TELEMETRY_DISABLED: "1",
        },
      },
    );
    const [code] = await once(child, "close");
    suite.check();
    if (code !== 0) {
      process.exitCode = code ?? 1;
      // Collect all independent failures without retrying or clearing the exit code.
    }
  } finally {
    await suite.close();
  }
}
