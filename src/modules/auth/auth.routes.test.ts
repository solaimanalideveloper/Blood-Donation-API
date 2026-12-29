import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { once } from "node:events";
import express from "express";
import { ObjectId } from "mongodb";
import { mock, test } from "node:test";
import errorHandler from "../../middlewares/error.ts";

const userId = new ObjectId("000000000000000000000001");
let authenticatedRole: "admin" | "donor" = "donor";
const cookieFixture = randomBytes(32).toString("base64url");
const validBearerFixture = randomBytes(32).toString("base64url");
const invalidBearerFixture = randomBytes(32).toString("base64url");
const accessTokenFixture = randomBytes(32).toString("base64url");
const accessTokenSecretFixture = randomBytes(32);
const sessionCookie = `blood-donation.session_token=${cookieFixture}`;
const sessionAuthorizationHeaders: Array<string | null> = [];
let signOutCookie: string | undefined;
let signOutAuthorization: string | undefined;

const authConfigUrl = new URL("../../config/auth.ts", import.meta.url).href;
const authModelUrl = new URL("./auth.model.ts", import.meta.url).href;
const accessTokenConfigUrl = new URL("../../config/access-token.ts", import.meta.url).href;
const envConfigUrl = new URL("../../config/env.ts", import.meta.url).href;
const accessTokenUtilUrl = new URL("../../utils/access-token.ts", import.meta.url).href;
const authServiceUrl = new URL("./auth.service.ts", import.meta.url).href;

mock.module(authConfigUrl, {
  exports: {
    auth: {
      api: {
        getSession: async ({ headers }: { headers: Headers }) => {
          sessionAuthorizationHeaders.push(headers.get("authorization"));
          return headers.get("cookie")
            ? { user: { id: userId.toString() } }
            : null;
        },
      },
    },
  },
});
mock.module(authModelUrl, {
  exports: {
    usersCollection: {
      findOne: async () => ({
        _id: userId,
        email: "donor@example.test",
        name: "Test Donor",
        role: authenticatedRole,
        status: "active",
      }),
    },
  },
});
mock.module(accessTokenConfigUrl, {
  exports: { accessTokenSecret: accessTokenSecretFixture },
});
mock.module(envConfigUrl, {
  exports: { frontendOrigin: "http://localhost:3000" },
});
mock.module(accessTokenUtilUrl, {
  exports: {
    createAccessToken: async () => accessTokenFixture,
    verifyAccessToken: async (token: string) =>
      token === validBearerFixture ? userId.toString() : null,
  },
});
mock.module(authServiceUrl, {
  exports: {
    signUp: async () => {
      throw new Error("Not used by this test");
    },
    signIn: async () => {
      throw new Error("Not used by this test");
    },
    signOut: async (headers: Record<string, string | string[] | undefined>) => {
      signOutCookie = headers.cookie?.toString();
      signOutAuthorization = headers.authorization?.toString();
      return { headers: new Headers() };
    },
    requestPasswordReset: async () => {},
  },
});

const { authRouter } = await import("./auth.routes.ts");
const { default: authenticate } = await import("../../middlewares/auth.ts");
const { default: optionalAuth } = await import("../../middlewares/optional-auth.ts");
const { default: rbac } = await import("../../middlewares/rbac.ts");

test("required auth is Bearer-only while refresh, sign-out, and optional auth accept cookies", async (t) => {
  sessionAuthorizationHeaders.length = 0;
  authenticatedRole = "donor";
  signOutCookie = undefined;
  signOutAuthorization = undefined;

  const app = express();
  app.use(express.json());
  app.use("/api/v1/auth", authRouter);
  app.get("/api/v1/admin-only", authenticate, rbac(["admin"]), (_req, res) => {
    res.status(200).json({ data: "admin" });
  });
  app.get("/api/v1/optional", optionalAuth, (req, res) => {
    res.status(200).json({ data: { authenticated: Boolean(req.user) } });
  });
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
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const send = (path: string, init: RequestInit = {}, headers: Record<string, string> = {}) =>
    fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        origin: "http://localhost:3000",
        ...headers,
        ...init.headers,
      },
    });

  const refreshResponse = await send(
    "/api/v1/auth/refresh",
    { method: "POST" },
    { cookie: sessionCookie, authorization: `Bearer ${invalidBearerFixture}` },
  );
  assert.equal(refreshResponse.status, 200);
  assert.deepEqual(await refreshResponse.json(), {
    data: { accessToken: accessTokenFixture },
  });
  assert.equal(sessionAuthorizationHeaders.at(-1), null);

  const wrongOriginResponse = await send("/api/v1/auth/refresh", {
    method: "POST",
  }, {
    origin: "https://untrusted.example",
    cookie: sessionCookie,
  });
  assert.equal(wrongOriginResponse.status, 403);

  const getResponse = await send("/api/v1/auth/refresh", { method: "GET" });
  assert.equal(getResponse.status, 404);

  const cookieOnlyMeResponse = await send(
    "/api/v1/auth/me",
    { method: "GET" },
    { cookie: sessionCookie },
  );
  assert.equal(cookieOnlyMeResponse.status, 401);

  const validMeResponse = await send(
    "/api/v1/auth/me",
    { method: "GET" },
    { cookie: sessionCookie, authorization: `Bearer ${validBearerFixture}` },
  );
  assert.equal(validMeResponse.status, 200);

  const tamperedMeResponse = await send(
    "/api/v1/auth/me",
    { method: "GET" },
    { cookie: sessionCookie, authorization: `Bearer ${invalidBearerFixture}` },
  );
  assert.equal(tamperedMeResponse.status, 401);

  const donorAdminResponse = await send(
    "/api/v1/admin-only",
    { method: "GET" },
    { cookie: sessionCookie, authorization: `Bearer ${validBearerFixture}` },
  );
  assert.equal(donorAdminResponse.status, 403);

  authenticatedRole = "admin";
  const adminResponse = await send(
    "/api/v1/admin-only",
    { method: "GET" },
    { authorization: `Bearer ${validBearerFixture}` },
  );
  assert.equal(adminResponse.status, 200);

  const optionalCookieResponse = await send(
    "/api/v1/optional",
    { method: "GET" },
    { cookie: sessionCookie },
  );
  assert.equal(optionalCookieResponse.status, 200);
  assert.deepEqual(await optionalCookieResponse.json(), {
    data: { authenticated: true },
  });

  const signOutResponse = await send(
    "/api/v1/auth/sign-out",
    { method: "POST" },
    { cookie: sessionCookie, authorization: `Bearer ${invalidBearerFixture}` },
  );
  assert.equal(signOutResponse.status, 200);
  assert.equal(signOutCookie, sessionCookie);
  assert.equal(signOutAuthorization, undefined);
});
