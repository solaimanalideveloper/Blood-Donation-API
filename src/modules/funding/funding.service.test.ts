import assert from "node:assert/strict";
import { ObjectId } from "mongodb";
import { mock, test } from "node:test";

const fundingId = new ObjectId("000000000000000000000001");
const payerId = new ObjectId("000000000000000000000002");
const requestId = new ObjectId("000000000000000000000003");
const paymentId = new ObjectId("000000000000000000000004");
const recipientId = new ObjectId("000000000000000000000005");
const hospitalId = new ObjectId("000000000000000000000006");
const verifiedAt = new Date("2026-12-29T00:00:00.000Z");
const fundingRecord = {
  _id: fundingId,
  requestId,
  payerId,
  amount: 500,
  currency: "BDT",
  purpose: null,
  status: "paid" as const,
  relatedPaymentId: paymentId,
  createdAt: new Date("2026-12-28T00:00:00.000Z"),
  updatedAt: verifiedAt,
};

const databaseRecords: Record<string, Array<Record<string, unknown>>> = {
  users: [{
    _id: payerId,
    name: "Test Donor",
    email: "donor@example.test",
  }, {
    _id: recipientId,
    name: "Recipient Account",
    email: "recipient@example.test",
  }, {
    _id: hospitalId,
    name: "Test Hospital Account",
    email: "hospital-account@example.test",
  }],
  donationRequests: [{
    _id: requestId,
    bloodGroup: "O+",
    district: "Dhaka",
    upazila: "Savar",
    units: 2,
    status: "pending",
    recipientId,
    recipientName: "Request Beneficiary",
    contactNumber: "+8801712345678",
    hospitalId,
    hospitalName: "Test Hospital",
    address: "Savar, Dhaka",
  }],
  hospitals: [{
    _id: hospitalId,
    name: "Hospital Directory Name",
    email: "hospital@example.test",
    phone: "0123456789",
    address: "Hospital address",
  }],
  hospitalProfiles: [],
  payments: [{
    _id: paymentId,
    fundingId,
    status: "paid",
    verifiedAt,
    stripeSessionId: "cs_test_private",
  }],
};

const databaseUrl = new URL("../../config/db.ts", import.meta.url).href;
const fundingModelUrl = new URL("./funding.model.ts", import.meta.url).href;
const donationModelUrl = new URL("../donation/donation.model.ts", import.meta.url).href;

mock.module(databaseUrl, {
  exports: {
    db: {
      collection(name: string) {
        return {
          find: () => ({ toArray: async () => databaseRecords[name] ?? [] }),
        };
      },
    },
  },
});
mock.module(fundingModelUrl, {
  exports: {
    listFunding: async () => ({ data: [fundingRecord], total: 1 }),
  },
});
mock.module(donationModelUrl, {
  exports: { donationRequestsCollection: {} },
});

const { getFundingList } = await import("./funding.service.ts");

const filters = {
  page: 1,
  limit: 10,
  sortBy: "createdAt" as const,
  sortOrder: "desc" as const,
};

test("admin funding list includes payer, request, and verified payment details only", async () => {
  const result = await getFundingList(filters, {
    id: new ObjectId().toString(),
    role: "admin",
  });

  assert.deepEqual(result.data[0].payer, {
    name: "Test Donor",
    email: "donor@example.test",
  });
  assert.deepEqual(result.data[0].request, {
    bloodGroup: "O+",
    district: "Dhaka",
    upazila: "Savar",
    units: 2,
    status: "pending",
  });
  assert.deepEqual(result.data[0].recipient, {
    name: "Request Beneficiary",
    email: "recipient@example.test",
    phone: "+8801712345678",
  });
  assert.deepEqual(result.data[0].hospital, {
    name: "Test Hospital",
    email: "hospital@example.test",
    phone: "0123456789",
    address: "Savar, Dhaka",
  });
  assert.deepEqual(result.data[0].payment, {
    status: "paid",
    verifiedAt,
  });
  assert.equal("stripeSessionId" in result.data[0].payment!, false);
});

test("non-admin funding responses do not include payer or payment details", async () => {
  const result = await getFundingList(filters, {
    id: payerId.toString(),
    role: "donor",
  });

  assert.equal("payer" in result.data[0], false);
  assert.equal("request" in result.data[0], false);
  assert.equal("recipient" in result.data[0], false);
  assert.equal("hospital" in result.data[0], false);
  assert.equal("payment" in result.data[0], false);
});
