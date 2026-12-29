import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import express from "express";
import { ObjectId } from "mongodb";
import { mock, test } from "node:test";
import errorHandler from "../../middlewares/error.ts";

const volunteerId = new ObjectId("000000000000000000000001");
const completionDonorId = new ObjectId("000000000000000000000021");
const completionHospitalId = new ObjectId("000000000000000000000022");
const firstRequestId = new ObjectId("000000000000000000000011");
const secondRequestId = new ObjectId("000000000000000000000012");

type TestRequest = {
  _id: ObjectId;
  donorId: ObjectId | null;
  recipientId: ObjectId | null;
  hospitalId: ObjectId | null;
  bloodGroup: "O+";
  district: string;
  upazila: string;
  units: number;
  recipientName: string;
  status: "pending" | "inprogress" | "done" | "canceled";
  createdAt: Date;
  updatedAt: Date;
  appointmentId: ObjectId | null;
  donorSnapshot: null;
};

let requests: TestRequest[] = [];
let completionUserExists = false;
let completionProfile: {
  bloodGroup?: string;
  district?: string;
  upazila?: string;
  phone?: string;
} | null = null;
let inventoryHospital: ObjectId | null = null;
let inventoryBloodGroup = "O+";
let inventoryUnits = 0;

function createRequest(id: ObjectId, status: TestRequest["status"]): TestRequest {
  const now = new Date("2026-12-01T10:00:00.000Z");
  return {
    _id: id,
    donorId: null,
    recipientId: null,
    hospitalId: null,
    bloodGroup: "O+",
    district: "Dhaka",
    upazila: "Savar",
    units: 1,
    recipientName: `Recipient ${id.toString().slice(-2)}`,
    status,
    createdAt: now,
    updatedAt: now,
    appointmentId: null,
    donorSnapshot: null,
  };
}

function createCompletionReadyRequest(id: ObjectId): TestRequest {
  return {
    ...createRequest(id, "inprogress"),
    donorId: completionDonorId,
    hospitalId: completionHospitalId,
  };
}

function resetCompletionData() {
  completionUserExists = false;
  completionProfile = null;
  inventoryHospital = null;
  inventoryBloodGroup = "O+";
  inventoryUnits = 0;
}

function matches(request: TestRequest, filter: Record<string, unknown>) {
  return Object.entries(filter).every(([key, value]) => {
    if (key === "_id" && value instanceof ObjectId) return request._id.equals(value);
    if (key === "status") {
      if (value && typeof value === "object" && "$in" in value) {
        return (value.$in as TestRequest["status"][]).includes(request.status);
      }
      return request.status === value;
    }
    return true;
  });
}

const donationRequestsCollection = {
  find(filter: Record<string, unknown>) {
    let rows = requests.filter((request) => matches(request, filter));
    let offset = 0;
    let limit = rows.length;
    return {
      sort() {
        return this;
      },
      skip(value: number) {
        offset = value;
        return this;
      },
      limit(value: number) {
        limit = value;
        return this;
      },
      async toArray() {
        return rows.slice(offset, offset + limit);
      },
    };
  },
  async countDocuments(filter: Record<string, unknown>) {
    return requests.filter((request) => matches(request, filter)).length;
  },
  async findOne(filter: Record<string, unknown>) {
    return requests.find((request) => matches(request, filter)) ?? null;
  },
  async findOneAndUpdate(
    filter: Record<string, unknown>,
    update: { $set: Partial<TestRequest> },
  ) {
    const request = requests.find((candidate) => matches(candidate, filter));
    if (!request) return null;
    Object.assign(request, update.$set);
    return request;
  },
};

const inventoryCollection = {
  find(filter: {
    $or: Array<{
      hospitalId: ObjectId;
      bloodGroup: string;
      units: { $gte: number };
    }>;
  }) {
    return {
      toArray: async () => {
        const isAvailable = inventoryHospital && filter.$or.some((candidate) =>
          inventoryHospital?.equals(candidate.hospitalId) &&
          inventoryBloodGroup === candidate.bloodGroup &&
          inventoryUnits >= candidate.units.$gte,
        );
        return isAvailable
          ? [{ hospitalId: inventoryHospital, bloodGroup: inventoryBloodGroup, units: inventoryUnits }]
          : [];
      },
    };
  },
  async findOne(filter: {
    hospitalId: ObjectId;
    bloodGroup: string;
    units: { $gte: number };
  }) {
    return inventoryHospital?.equals(filter.hospitalId) &&
      inventoryBloodGroup === filter.bloodGroup &&
      inventoryUnits >= filter.units.$gte
      ? { _id: new ObjectId() }
      : null;
  },
  async updateOne(filter: {
    hospitalId: ObjectId;
    bloodGroup: string;
    units: { $gte: number };
  }) {
    if (
      inventoryHospital?.equals(filter.hospitalId) &&
      inventoryBloodGroup === filter.bloodGroup &&
      inventoryUnits >= filter.units.$gte
    ) {
      inventoryUnits -= filter.units.$gte;
      return { matchedCount: 1 };
    }
    return { matchedCount: 0 };
  },
};

const fakeDb = {
  collection(name: string) {
    const donorIdsInFilter = (filter: {
      _id?: { $in: ObjectId[] };
      userId?: { $in: ObjectId[] };
    }) => filter._id?.$in ?? filter.userId?.$in ?? [];
    const matchingDonorIds = (filter: {
      _id?: { $in: ObjectId[] };
      userId?: { $in: ObjectId[] };
    }) => donorIdsInFilter(filter).filter((id) => id.equals(completionDonorId));

    if (name === "users") {
      return {
        find: (filter: { _id?: { $in: ObjectId[] } }) => ({
          toArray: async () =>
            completionUserExists && matchingDonorIds(filter).length
              ? [{ _id: completionDonorId }]
              : [],
        }),
        findOne: async () => completionUserExists
          ? {
              _id: completionDonorId,
              name: "Test Donor",
              email: "donor@example.test",
            }
          : null,
      };
    }
    if (name === "donorProfiles") {
      return {
        find: (filter: { userId?: { $in: ObjectId[] } }) => ({
          toArray: async () =>
            completionProfile && matchingDonorIds(filter).length
              ? [{ userId: completionDonorId, ...completionProfile }]
              : [],
        }),
        findOne: async () => completionProfile,
      };
    }
    throw new Error(`Unexpected database collection access: ${name}`);
  },
};

const authModelUrl = new URL("../auth/auth.model.ts", import.meta.url).href;
const authConfigUrl = new URL("../../config/auth.ts", import.meta.url).href;
const dbConfigUrl = new URL("../../config/db.ts", import.meta.url).href;
const donationModelUrl = new URL("./donation.model.ts", import.meta.url).href;

mock.module(authConfigUrl, {
  exports: {
    auth: {
      api: {
        getSession: async ({ headers }: { headers: Headers }) =>
          headers.get("cookie")
            ? { user: { id: volunteerId.toString() } }
            : null,
      },
    },
  },
});
mock.module(authModelUrl, {
  exports: {
    usersCollection: {
      findOne: async () => ({
        _id: volunteerId,
        email: "volunteer@example.test",
        name: "Test Volunteer",
        role: "volunteer",
        status: "active",
      }),
    },
  },
});
mock.module(dbConfigUrl, {
  exports: {
    client: {
      startSession: () => ({
        withTransaction: async (operation: () => Promise<void>) => operation(),
        endSession: async () => {},
      }),
    },
    db: fakeDb,
  },
});
mock.module(donationModelUrl, {
  exports: {
    donationRequestsCollection,
    donationsCollection: { insertOne: async () => ({ acknowledged: true }) },
    inventoryCollection,
    appointmentsCollection: { updateOne: async () => ({ matchedCount: 1 }) },
  },
});

const { donationRequestsRouter } = await import("./donation.routes.ts");

test("volunteer donation-request API permissions are enforced over HTTP", async (t) => {
  resetCompletionData();
  requests = [
    createRequest(firstRequestId, "pending"),
    createRequest(secondRequestId, "inprogress"),
  ];

  const app = express();
  app.use(express.json());
  app.use("/api/v1/donation-requests", donationRequestsRouter);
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
  const baseUrl = `http://127.0.0.1:${address.port}/api/v1/donation-requests`;

  const send = (path: string, init: RequestInit = {}) =>
    fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        cookie: "blood-donation.session_token=test-session",
        ...(init.body ? { "content-type": "application/json" } : {}),
        ...init.headers,
      },
    });

  await t.test("GET list returns volunteer-accessible requests and pagination", async () => {
    resetCompletionData();
    requests = [
      createRequest(firstRequestId, "pending"),
      createRequest(secondRequestId, "inprogress"),
    ];

    const response = await send("");
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body.data.map((request: { id: string }) => request.id), [
      firstRequestId.toString(),
      secondRequestId.toString(),
    ]);
    assert.deepEqual(body.meta, { page: 1, limit: 10, total: 2, totalPages: 1 });
    assert.equal("contactNumber" in body.data[0], false);
    assert.equal(body.data[1].canBeMarkedDone, false);
  });

  await t.test("GET list reports eligibility without exposing donor or hospital IDs", async () => {
    resetCompletionData();
    completionUserExists = true;
    completionProfile = { bloodGroup: "O+", district: "Dhaka", upazila: "Savar" };
    inventoryHospital = completionHospitalId;
    inventoryUnits = 2;
    requests = [
      createCompletionReadyRequest(firstRequestId),
      createRequest(secondRequestId, "inprogress"),
    ];

    const response = await send("");
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data[0].canBeMarkedDone, true);
    assert.equal(body.data[1].canBeMarkedDone, false);
    assert.equal("donorId" in body.data[0], false);
    assert.equal("hospitalId" in body.data[0], false);
  });

  await t.test("GET fundable requests returns only active public request fields", async () => {
    requests = [
      createRequest(firstRequestId, "pending"),
      createRequest(secondRequestId, "inprogress"),
      createRequest(new ObjectId("000000000000000000000013"), "done"),
    ];

    const response = await send("/fundable");
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body.data.map((request: { status: string }) => request.status), [
      "pending",
      "inprogress",
    ]);
    assert.deepEqual(body.meta, { page: 1, limit: 10, total: 2, totalPages: 1 });
    assert.equal("recipientName" in body.data[0], false);
    assert.equal("donorId" in body.data[0], false);
    assert.equal("contactNumber" in body.data[0], false);
  });

  await t.test("GET list marks completion ineligible when inventory is insufficient", async () => {
    resetCompletionData();
    completionUserExists = true;
    completionProfile = { bloodGroup: "O+", district: "Dhaka", upazila: "Savar" };
    inventoryHospital = completionHospitalId;
    inventoryUnits = 0;
    requests = [createCompletionReadyRequest(firstRequestId)];

    const response = await send("");
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data[0].canBeMarkedDone, false);
  });

  await t.test("GET list marks completion ineligible when donor profile is incomplete", async () => {
    resetCompletionData();
    completionUserExists = true;
    completionProfile = { bloodGroup: "O+", district: "Dhaka" };
    inventoryHospital = completionHospitalId;
    inventoryUnits = 2;
    requests = [createCompletionReadyRequest(firstRequestId)];

    const response = await send("");
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data[0].canBeMarkedDone, false);
  });

  await t.test("GET by ID returns volunteer-visible request details", async () => {
    resetCompletionData();
    requests = [createRequest(firstRequestId, "pending")];

    const response = await send(`/${firstRequestId.toString()}`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.id, firstRequestId.toString());
    assert.equal(body.data.recipientName, "Recipient 11");
    assert.equal(body.data.status, "pending");
  });

  await t.test("PATCH status accepts a valid volunteer transition", async () => {
    resetCompletionData();
    requests = [createRequest(firstRequestId, "pending")];

    const response = await send(`/${firstRequestId.toString()}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: "inprogress" }),
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.id, firstRequestId.toString());
    assert.equal(body.data.status, "inprogress");
    assert.equal(requests[0].status, "inprogress");
  });

  await t.test("PATCH status rejects an invalid transition", async () => {
    resetCompletionData();
    requests = [createRequest(firstRequestId, "pending")];

    const response = await send(`/${firstRequestId.toString()}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: "done" }),
    });
    const body = await response.json();

    assert.equal(response.status, 409);
    assert.equal(body.error.code, "CONFLICT");
    assert.equal(requests[0].status, "pending");
  });

  await t.test("PATCH status completes an eligible request", async () => {
    resetCompletionData();
    completionUserExists = true;
    completionProfile = { bloodGroup: "O+", district: "Dhaka", upazila: "Savar" };
    inventoryHospital = completionHospitalId;
    inventoryUnits = 1;
    requests = [createCompletionReadyRequest(firstRequestId)];

    const response = await send(`/${firstRequestId.toString()}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: "done" }),
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.status, "done");
    assert.equal(inventoryUnits, 0);
  });

  await t.test("PATCH status rejects an ineligible completion", async () => {
    resetCompletionData();
    requests = [createRequest(firstRequestId, "inprogress")];

    const response = await send(`/${firstRequestId.toString()}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: "done" }),
    });
    const body = await response.json();

    assert.equal(response.status, 409);
    assert.equal(body.error.code, "CONFLICT");
    assert.equal(requests[0].status, "inprogress");
  });

  await t.test("POST create is forbidden", async () => {
    resetCompletionData();
    const response = await send("", {
      method: "POST",
      body: JSON.stringify({
        bloodGroup: "O+",
        division: "Dhaka",
        district: "Dhaka",
        upazila: "Savar",
        units: 1,
        contactNumber: "01712345678",
      }),
    });
    const body = await response.json();

    assert.equal(response.status, 403);
    assert.equal(body.error.code, "FORBIDDEN");
  });

  await t.test("PATCH request edit is forbidden", async () => {
    resetCompletionData();
    const response = await send(`/${firstRequestId.toString()}`, {
      method: "PATCH",
      body: JSON.stringify({ recipientName: "Changed name" }),
    });
    const body = await response.json();

    assert.equal(response.status, 403);
    assert.equal(body.error.code, "FORBIDDEN");
  });

  await t.test("DELETE request is forbidden", async () => {
    resetCompletionData();
    const response = await send(`/${firstRequestId.toString()}`, { method: "DELETE" });
    const body = await response.json();

    assert.equal(response.status, 403);
    assert.equal(body.error.code, "FORBIDDEN");
  });
});
