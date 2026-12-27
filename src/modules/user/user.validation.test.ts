import assert from "node:assert/strict";
import test from "node:test";
import { signUpSchema } from "../auth/auth.validation.ts";
import { adminUserUpdateSchema, profileUpdateSchema } from "./user.validation.ts";

test("volunteer accounts can be assigned by admins but not selected at public sign-up", () => {
  assert.equal(adminUserUpdateSchema.safeParse({ role: "volunteer" }).success, true);
  assert.equal(
    signUpSchema.safeParse({
      email: "volunteer@example.test",
      password: "secure-password",
      name: "Volunteer",
      role: "volunteer",
    }).success,
    false,
  );
});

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
