import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { once } from "node:events";
import express from "express";
import { ObjectId } from "mongodb";
import { mock, test } from "node:test";
import type { ContactListFilters, IContactMessage } from "./contact.interface.ts";
import errorHandler from "../../middlewares/error.ts";

const userId = new ObjectId("000000000000000000000001");
const bearerFixture = randomBytes(32).toString("base64url");
const accessTokenSecretFixture = randomBytes(32);
const messageId = new ObjectId("000000000000000000000002");
let authenticatedRole: "admin" | "donor" = "admin";
let messages: IContactMessage[] = [];

function createMessage(): IContactMessage {
  const now = new Date("2026-12-01T10:00:00.000Z");
  return {
    _id: messageId,
    name: "Alex Donor",
    email: "alex@example.test",
    subject: "Donation question",
    message: "I would like to know more about donating.",
    userId: null,
    status: "new",
    repliedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

const authConfigUrl = new URL("../../config/auth.ts", import.meta.url).href;
const authModelUrl = new URL("../auth/auth.model.ts", import.meta.url).href;
const contactModelUrl = new URL("./contact.model.ts", import.meta.url).href;
const accessTokenConfigUrl = new URL("../../config/access-token.ts", import.meta.url).href;
const accessTokenUtilUrl = new URL("../../utils/access-token.ts", import.meta.url).href;

mock.module(authConfigUrl, {
  exports: {
    auth: {
      api: {
        getSession: async ({ headers }: { headers: Headers }) =>
          headers.get("cookie") ? { user: { id: userId.toString() } } : null,
      },
    },
  },
});
mock.module(authModelUrl, {
  exports: {
    usersCollection: {
      findOne: async () => ({
        _id: userId,
        email: "alex@example.test",
        name: "Alex Donor",
        role: authenticatedRole,
        status: "active",
      }),
    },
  },
});
mock.module(accessTokenConfigUrl, {
  exports: { accessTokenSecret: accessTokenSecretFixture },
});
mock.module(accessTokenUtilUrl, {
  exports: {
    verifyAccessToken: async (token: string) =>
      token === bearerFixture ? userId.toString() : null,
  },
});
mock.module(contactModelUrl, {
  exports: {
    insertContact: async (message: IContactMessage) => {
      const saved = { ...message, _id: new ObjectId() };
      messages.push(saved);
      return saved;
    },
    listContacts: async (query: Record<string, unknown>, filters: ContactListFilters) => {
      const filtered = query.status
        ? messages.filter((message) => message.status === query.status)
        : messages;
      const start = (filters.page - 1) * filters.limit;
      return {
        data: filtered.slice(start, start + filters.limit),
        total: filtered.length,
      };
    },
    findContactById: async (id: string) =>
      messages.find((message) => message._id?.toString() === id) ?? null,
    updateContactStatus: async (id: string, status: IContactMessage["status"]) => {
      const message = messages.find((item) => item._id?.toString() === id);
      if (!message) return null;
      message.status = status;
      message.updatedAt = new Date();
      if (status === "resolved") message.repliedAt = new Date();
      return message;
    },
  },
});

const { contactRouter } = await import("./contact.routes.ts");

test("contact API accepts submissions, lists full admin messages, updates status, and rejects non-admin management", async (t) => {
  messages = [createMessage()];
  authenticatedRole = "admin";
  const app = express();
  app.use(express.json());
  app.use("/api/v1/contact", contactRouter);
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
  const baseUrl = `http://127.0.0.1:${address.port}/api/v1/contact`;
  const send = (path: string, init: RequestInit = {}, authenticated = true) =>
    fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        ...(authenticated
          ? {
              cookie: "blood-donation.session_token=test-session",
              authorization: `Bearer ${bearerFixture}`,
            }
          : {}),
        ...(init.body ? { "content-type": "application/json" } : {}),
        ...init.headers,
      },
    });

  const submissionResponse = await send("", {
    method: "POST",
    body: JSON.stringify({
      name: "New Sender",
      email: "sender@example.test",
      subject: "Getting started",
      message: "Please share more information.",
    }),
  }, false);
  assert.equal(submissionResponse.status, 201);

  const listResponse = await send("");
  const listBody = await listResponse.json();
  assert.equal(listResponse.status, 200);
  assert.equal(listBody.data[0].message, "I would like to know more about donating.");
  assert.deepEqual(listBody.meta, { page: 1, limit: 10, total: 2, totalPages: 1 });

  const statusResponse = await send(`/${messageId.toString()}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: "read" }),
  });
  assert.equal(statusResponse.status, 200);
  assert.equal((await statusResponse.json()).data.status, "read");

  authenticatedRole = "donor";
  const forbiddenList = await send("");
  const forbiddenUpdate = await send(`/${messageId.toString()}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: "resolved" }),
  });
  assert.equal(forbiddenList.status, 403);
  assert.equal(forbiddenUpdate.status, 403);

  const unauthenticatedList = await send("", {}, false);
  assert.equal(unauthenticatedList.status, 401);
});
