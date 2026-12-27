import assert from "node:assert/strict";
import type { Request, Response } from "express";
import { test } from "node:test";
import rbac from "./rbac.ts";
import type { UserRole } from "../modules/auth/auth.interface.ts";

function checkAccess(allowedRoles: UserRole[], role: UserRole) {
  let error: unknown;
  let nextCalled = false;
  rbac(allowedRoles)(
    {
      user: {
        id: "000000000000000000000001",
        email: "user@example.test",
        name: "Test User",
        role,
        status: "active",
      },
    } as Request,
    {} as Response,
    (nextError) => {
      error = nextError;
      nextCalled = true;
    },
  );
  return { error, nextCalled };
}

test("Admin, Donor, and Volunteer roles are independently enforced by RBAC", () => {
  assert.equal(checkAccess(["admin"], "admin").nextCalled, true);
  assert.equal(checkAccess(["admin"], "donor").error instanceof Error, true);
  assert.equal(checkAccess(["admin"], "volunteer").error instanceof Error, true);

  assert.equal(checkAccess(["donor"], "donor").nextCalled, true);
  assert.equal(checkAccess(["donor"], "admin").error instanceof Error, true);
  assert.equal(checkAccess(["donor"], "volunteer").error instanceof Error, true);

  assert.equal(checkAccess(["volunteer"], "volunteer").nextCalled, true);
  assert.equal(checkAccess(["volunteer"], "admin").error instanceof Error, true);
  assert.equal(checkAccess(["volunteer"], "donor").error instanceof Error, true);
});
