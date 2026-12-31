import assert from "node:assert/strict";
import test from "node:test";
import { signUpSchema } from "../auth/auth.validation.ts";
import {
  adminUserUpdateSchema,
  adminDonorProfileSchema,
  profileUpdateSchema,
  userListQuerySchema,
} from "./user.validation.ts";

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

test("sign-up accepts an optional secure avatar URL", () => {
  const account = {
    email: "member@example.test",
    password: "secure-password",
    name: "Member",
    role: "donor",
  };
  assert.equal(signUpSchema.safeParse(account).success, true);
  assert.equal(
    signUpSchema.safeParse({ ...account, avatarUrl: "https://images.example.test/avatar.png" }).success,
    true,
  );
  assert.equal(
    signUpSchema.safeParse({ ...account, avatarUrl: "javascript:alert(1)" }).success,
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

test("admin profile fields and bounded user search are validated", () => {
  assert.equal(
    profileUpdateSchema.safeParse({
      name: "Blood Donation Application Admin",
      avatarUrl: "https://example.test/avatar.png",
      bloodGroup: "AB+",
      district: "Dhaka",
      upazila: "Dhanmondi",
    }).success,
    true,
  );
  assert.equal(profileUpdateSchema.safeParse({ avatarUrl: "javascript:alert(1)" }).success, false);
  assert.equal(
    userListQuerySchema.safeParse({ search: "admin@example.test", page: "2" }).success,
    true,
  );
  assert.equal(userListQuerySchema.safeParse({ search: "x".repeat(101) }).success, false);
});

test("admin donor opt-in requires a valid profile and eligibility confirmation", () => {
  const profile = {
    optedIn: true,
    bloodGroup: "O+",
    district: "Dhaka",
    upazila: "Savar",
    eligibility: true,
    lastDonationDate: null,
  };
  assert.equal(adminDonorProfileSchema.safeParse(profile).success, true);
  assert.equal(
    adminDonorProfileSchema.safeParse({ ...profile, eligibility: false }).success,
    false,
  );
  assert.equal(
    adminDonorProfileSchema.safeParse({ ...profile, optedIn: false, eligibility: false }).success,
    true,
  );
});
