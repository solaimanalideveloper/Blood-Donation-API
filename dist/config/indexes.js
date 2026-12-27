import { db } from "./db.js";
export async function ensureDatabaseIndexes() {
    await Promise.all([
        db.collection("users").createIndex({ email: 1 }, { unique: true }),
        db.collection("donorProfiles").createIndex({ userId: 1 }, { unique: true }),
        db.collection("donorProfiles").createIndex({ bloodGroup: 1 }),
        db.collection("donorProfiles").createIndex({ district: 1, upazila: 1 }),
        db.collection("recipientProfiles").createIndex({ userId: 1 }, { unique: true }),
        db.collection("hospitalProfiles").createIndex({ userId: 1 }, { unique: true }),
        db.collection("donationRequests").createIndex({ status: 1, createdAt: -1 }),
        db.collection("donationRequests").createIndex({ donorId: 1 }),
        db.collection("donationRequests").createIndex({ recipientId: 1 }),
        db.collection("donationRequests").createIndex({ hospitalId: 1 }),
        db
            .collection("donations")
            .createIndex({ requestId: 1 }, { unique: true, sparse: true }),
        db
            .collection("bloodInventory")
            .createIndex({ hospitalId: 1, bloodGroup: 1 }, { unique: true }),
        db
            .collection("funding")
            .createIndex({ requestId: 1, payerId: 1 }, { unique: true }),
        db
            .collection("payments")
            .createIndex({ stripeSessionId: 1 }, { unique: true, sparse: true }),
        db.collection("payments").createIndex({ fundingId: 1 }, { unique: true }),
        db
            .collection("payments")
            .createIndex({ webhookEventId: 1 }, { unique: true, sparse: true }),
        db.collection("webhookEvents").createIndex({ eventId: 1 }, { unique: true }),
        db.collection("hospitals").createIndex({ upazilaId: 1, nameNormalized: 1 }, { unique: true, sparse: true }),
        db.collection("hospitals").createIndex({ sourceRecordId: 1 }, { unique: true, sparse: true }),
        db.collection("hospitals").createIndex({ verificationStatus: 1, createdAt: -1 }),
        db.collection("hospitalReports").createIndex({ status: 1, createdAt: -1 }),
        db.collection("hospitals").createIndex({ status: 1 }),
        db.collection("auditLogs").createIndex({ actorId: 1, createdAt: -1 }),
        db
            .collection("appointments")
            .createIndex({ donorId: 1, hospitalId: 1, slotTime: 1 }, { unique: true }),
    ]);
}
