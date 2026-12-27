import assert from "node:assert/strict";
import test from "node:test";
import { profileUpdateSchema } from "./user.validation.ts";

test("profile update accepts a date-input value for last donation date", () => {
  assert.equal(
    profileUpdateSchema.safeParse({ lastDonationDate: "2025-02-02" }).success,
    true,
  );
  assert.equal(
    profileUpdateSchema.safeParse({ lastDonationDate: "2025-02-02T00:00:00.000Z" }).success,
    false,
  );
});
