import assert from "node:assert/strict";
import { test } from "node:test";
import { contactListQuerySchema, createContactSchema } from "./contact.validation.ts";

test("contact submission validation accepts clean message fields", () => {
  const result = createContactSchema.safeParse({
    name: "Alex Donor",
    email: "alex@example.test",
    subject: "Question",
    message: "I would like to know more.",
  });
  assert.equal(result.success, true);
});

test("contact submission validation rejects invalid emails and oversized messages", () => {
  assert.equal(createContactSchema.safeParse({
    name: "Alex",
    email: "not-an-email",
    subject: "Question",
    message: "Hello",
  }).success, false);
  assert.equal(createContactSchema.safeParse({
    name: "Alex",
    email: "alex@example.test",
    subject: "Question",
    message: "x".repeat(5001),
  }).success, false);
});

test("contact listing supports the existing statuses and pagination defaults", () => {
  assert.deepEqual(contactListQuerySchema.parse({}), {
    page: 1,
    limit: 10,
    sortBy: "createdAt",
    sortOrder: "desc",
  });
  assert.equal(contactListQuerySchema.safeParse({ status: "archived" }).success, false);
});
