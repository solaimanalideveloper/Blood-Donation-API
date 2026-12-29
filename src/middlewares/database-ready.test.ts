import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import express from "express";
import { mock, test } from "node:test";

let initialize: () => Promise<void> = async () => {};
mock.module(new URL("../config/database.ts", import.meta.url).href, {
  exports: {
    initializeDatabase: () => initialize(),
  },
});

const { default: databaseReady } = await import("./database-ready.ts");

test("waits for database initialization before serving a route and forwards failures", async (t) => {
  const app = express();
  let routeReached = false;
  app.use(databaseReady);
  app.get("/health", (_req, res) => {
    routeReached = true;
    res.status(200).send("ok");
  });
  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    res.status(500).send(error instanceof Error ? error.message : "unknown error");
  });

  const server = createServer(app);
  server.listen(0);
  await once(server, "listening");
  t.after(async () => {
    server.close();
    await once(server, "close");
  });

  const address = server.address();
  assert.ok(address && typeof address === "object");
  const origin = `http://127.0.0.1:${address.port}`;

  let markInitializationStarted!: () => void;
  const initializationStarted = new Promise<void>((resolve) => {
    markInitializationStarted = resolve;
  });
  let finishInitialization!: () => void;
  const pendingInitialization = new Promise<void>((resolve) => {
    finishInitialization = resolve;
  });
  initialize = async () => {
    markInitializationStarted();
    await pendingInitialization;
  };

  const pendingResponse = fetch(`${origin}/health`);
  await initializationStarted;
  assert.equal(routeReached, false);
  finishInitialization();
  const response = await pendingResponse;
  assert.equal(response.status, 200);
  assert.equal(await response.text(), "ok");
  assert.equal(routeReached, true);

  initialize = async () => {
    throw new Error("MongoDB unavailable");
  };
  const failedResponse = await fetch(`${origin}/health`);
  assert.equal(failedResponse.status, 500);
  assert.equal(await failedResponse.text(), "MongoDB unavailable");
});
