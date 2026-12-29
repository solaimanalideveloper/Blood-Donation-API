import assert from "node:assert/strict";
import { test } from "node:test";
import { createAccessToken, verifyAccessToken } from "./access-token.ts";

const secret = new TextEncoder().encode("a-test-secret-long-enough-for-hs256");

test("access tokens verify only with their signing secret and expected claims", async () => {
  const token = await createAccessToken("000000000000000000000001", secret);

  assert.equal(await verifyAccessToken(token, secret), "000000000000000000000001");
  assert.equal(
    await verifyAccessToken(token, new TextEncoder().encode("a-different-secret-long-enough")),
    null,
  );
  assert.equal(await verifyAccessToken("not-a-jwt", secret), null);
});
