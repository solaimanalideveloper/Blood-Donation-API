import assert from "node:assert/strict";
import { test } from "node:test";
import { canTransition } from "./donation.rules.ts";

test("donation request lifecycle allows only planned forward transitions", () => {
  assert.equal(canTransition("pending", "inprogress"), true);
  assert.equal(canTransition("pending", "canceled"), true);
  assert.equal(canTransition("inprogress", "done"), true);
  assert.equal(canTransition("inprogress", "canceled"), true);
  assert.equal(canTransition("pending", "done"), false);
  assert.equal(canTransition("done", "pending"), false);
  assert.equal(canTransition("canceled", "inprogress"), false);
});
