import assert from "node:assert/strict";
import test from "node:test";
import {
  createRequestSchema,
  updateRequestSchema,
} from "./donation.validation.ts";

test("donation request accepts recipient and scheduling details", () => {
  const result = createRequestSchema.safeParse({
    bloodGroup: "O+",
    division: "Dhaka",
    district: "Dhaka",
    upazila: "Savar",
    units: 2,
    contactNumber: "০১৭১২৩৪৫৬৭৮",
    recipientName: "A donor recipient",
    hospitalName: "Central Hospital",
    address: "12 Main Road, Savar",
    donationDate: "2027-01-15",
    donationTime: "09:30",
    requestMessage: "Please contact the family before arriving.",
  });

  assert.equal(result.success, true);
  if (result.success) assert.equal(result.data.contactNumber, "01712345678");
});

test("contact number accepts international format and rejects too-short input", () => {
  const valid = createRequestSchema.safeParse({
    bloodGroup: "O+",
    division: "Dhaka",
    district: "Dhaka",
    upazila: "Savar",
    units: 1,
    contactNumber: "+880 1712-345678",
  });
  assert.equal(valid.success, true);

  const invalid = createRequestSchema.safeParse({
    bloodGroup: "O+",
    division: "Dhaka",
    district: "Dhaka",
    upazila: "Savar",
    units: 1,
    contactNumber: "123",
  });
  assert.equal(invalid.success, false);
});

test("donation request rejects invalid time and status in edit payload", () => {
  assert.equal(
    updateRequestSchema.safeParse({ donationTime: "25:90" }).success,
    false,
  );
  assert.equal(
    updateRequestSchema.safeParse({ status: "done" }).success,
    false,
  );
  assert.equal(updateRequestSchema.safeParse({}).success, false);
});
