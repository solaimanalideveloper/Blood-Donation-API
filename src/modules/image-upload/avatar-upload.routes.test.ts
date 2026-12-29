import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import express from "express";
import { test } from "node:test";
import errorHandler from "../../middlewares/error.ts";

process.env.IMAGEBB_API_KEY = "test-imagebb-key";
const { avatarUploadRouter } = await import("./avatar-upload.routes.ts");

test("avatar upload validates image type and size, then proxies without exposing provider credentials", async (t) => {
  const originalFetch = globalThis.fetch;
  const outgoingRequests: Array<{ url: URL; init?: RequestInit }> = [];
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    outgoingRequests.push({ url, init });
    return Response.json({
      success: true,
      data: { display_url: "https://i.ibb.co/example/avatar.png" },
    });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const app = express();
  app.use("/api/v1/uploads/avatar", avatarUploadRouter);
  app.use(errorHandler);
  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    server.close();
    await once(server, "close");
  });

  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const endpoint = `http://127.0.0.1:${address.port}/api/v1/uploads/avatar`;
  const send = (body: BodyInit, contentType: string) =>
    originalFetch(endpoint, {
      method: "POST",
      headers: { "content-type": contentType },
      body,
    });

  const uploadResponse = await send(new Uint8Array([137, 80, 78, 71]), "image/png");
  assert.equal(uploadResponse.status, 201);
  assert.deepEqual(await uploadResponse.json(), {
    data: { url: "https://i.ibb.co/example/avatar.png" },
    message: "Avatar uploaded",
  });
  assert.equal(outgoingRequests.length, 1);
  assert.equal(outgoingRequests[0].url.hostname, "api.imgbb.com");
  assert.equal(outgoingRequests[0].url.searchParams.get("key"), "test-imagebb-key");
  assert.equal(outgoingRequests[0].init?.body instanceof FormData, true);

  const unsupportedResponse = await send(new Uint8Array([1]), "text/plain");
  assert.equal(unsupportedResponse.status, 400);
  assert.equal(outgoingRequests.length, 1);

  const oversizedResponse = await send(new Uint8Array(5 * 1024 * 1024 + 1), "image/png");
  assert.equal(oversizedResponse.status, 413);
  assert.equal(outgoingRequests.length, 1);
});
