import assert from "node:assert/strict";
import { ObjectId } from "mongodb";
import { test } from "node:test";
import {
  toFundableDonationRequest,
  toPublicDonationRequest,
  toVolunteerDonationRequest,
} from "./donation.public.ts";

test("fundable request projection exposes active status without private request details", () => {
  const result = toFundableDonationRequest({
    _id: new ObjectId(),
    bloodGroup: "O+",
    district: "Dhaka",
    upazila: "Savar",
    units: 2,
    status: "inprogress",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
  });

  assert.deepEqual(Object.keys(result).sort(), [
    "bloodGroup",
    "createdAt",
    "district",
    "id",
    "status",
    "units",
    "upazila",
  ]);
  assert.equal(result.status, "inprogress");
});

test("public donation request projection excludes donor and hospital identifiers", () => {
  const result = toPublicDonationRequest({
    _id: new ObjectId(),
    bloodGroup: "O+",
    district: "Dhaka",
    upazila: "Savar",
    units: 2,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
  });

  assert.deepEqual(Object.keys(result).sort(), [
    "bloodGroup",
    "createdAt",
    "district",
    "id",
    "status",
    "units",
    "upazila",
  ]);
  assert.equal(result.status, "pending");
});

test("volunteer request projection includes dashboard fields but excludes contact and donor details", () => {
  const result = toVolunteerDonationRequest({
    _id: new ObjectId(),
    recipientName: "Recipient",
    bloodGroup: "O+",
    district: "Dhaka",
    upazila: "Savar",
    units: 2,
    status: "inprogress",
    donationDate: "2026-12-30",
    donationTime: "14:30",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
  }, true);

  assert.deepEqual(Object.keys(result).sort(), [
    "bloodGroup",
    "canBeMarkedDone",
    "createdAt",
    "district",
    "donationDate",
    "donationTime",
    "id",
    "recipientName",
    "status",
    "units",
    "upazila",
  ]);
  assert.equal(result.status, "inprogress");
  assert.equal(result.canBeMarkedDone, true);
});
