import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import type { AddressInfo } from "node:net";

process.env.NODE_ENV = "production";

async function main(): Promise<void> {
  const distIndex = path.resolve(process.cwd(), "dist/index.html");
  assert.ok(fs.existsSync(distIndex), "dist/index.html must exist before running smoke test");

  const { startServer } = await import("../server");
  const srv = await startServer(0);

  try {
    const addr = srv.httpServer.address() as AddressInfo | null;
    assert.ok(addr && addr.port > 0, "Expected HTTP server to bind an ephemeral port");
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200, "GET / must return 200");
    const html = await htmlRes.text();
    assert.ok(html.includes("<title>GeminIsland</title>"), "Built HTML must include title");
    assert.ok(html.includes("/assets/"), "Built HTML must reference bundled /assets/ chunks");

    const cssRes = await fetch(`${baseUrl}/styles.css`);
    assert.equal(cssRes.status, 200, "GET /styles.css must return 200");

    const worldRes = await fetch(`${baseUrl}/api/world`);
    assert.equal(worldRes.status, 200, "GET /api/world must return 200");
    const worldJson = (await worldRes.json()) as { creations?: unknown[]; visitorToken?: string };
    assert.ok(Array.isArray(worldJson.creations), "/api/world must return creations array");
    assert.ok(worldJson.creations.length > 0, "/api/world must contain seeded creations");

    const auditRes = await fetch(`${baseUrl}/api/audit`);
    assert.equal(auditRes.status, 200, "GET /api/audit must return 200");
    const auditJson = (await auditRes.json()) as { ok?: boolean; creationsChecked?: number };
    assert.equal(auditJson.ok, true, "/api/audit ok must be true");
    assert.ok((auditJson.creationsChecked ?? 0) > 0, "/api/audit must inspect creations");

    const etaRes = await fetch(`${baseUrl}/api/eta`);
    assert.equal(etaRes.status, 200, "GET /api/eta must return 200");
    const etaJson = (await etaRes.json()) as { ok?: boolean };
    assert.equal(etaJson.ok, true, "/api/eta ok must be true");

    console.log(
      `Smoke test passed on ${baseUrl}: ${worldJson.creations.length} creations, ${auditJson.creationsChecked} audited`,
    );
  } finally {
    await srv.close();
  }
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error("Smoke test failed:", err);
    process.exit(1);
  });
