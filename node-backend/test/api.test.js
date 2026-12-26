import test from "node:test";
import assert from "node:assert";
import { createApp } from "../src/app.js";

let server;

test.before(async () => {
    const app = createApp();
    await new Promise((resolve) => {
        server = app.listen(0, "127.0.0.1", resolve);
    });
});

test.after(() => new Promise((resolve) => server.close(resolve)));

const base = () => `http://127.0.0.1:${server.address().port}`;

test("GET /health returns 200", async () => {
    const res = await fetch(`${base()}/health`);
    assert.strictEqual(res.status, 200);
    assert.strictEqual((await res.json()).status, "ok");
});

test("unknown route returns 404 JSON", async () => {
    const res = await fetch(`${base()}/nope`);
    assert.strictEqual(res.status, 404);
    assert.strictEqual((await res.json()).error, "Not found");
});

test("invalid body is rejected with 400", async () => {
    const res = await fetch(`${base()}/hello`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "x".repeat(200) }), // too long
    });
    assert.strictEqual(res.status, 400);
});
